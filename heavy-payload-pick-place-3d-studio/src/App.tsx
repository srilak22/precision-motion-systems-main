import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  DEFAULT_KINEMATIC_SPECS,
  FKResult,
  JointAnglesDeg,
  KinematicSpecs,
  ROBOT_SPECS,
  Vec3,
  clampJoints,
  computeFK,
  solveIK,
} from './engine/kinematics';
import {
  DynamicsTelemetry,
  checkSafetyGuard,
  computeDynamics,
} from './engine/dynamics';
import {
  CycleSegmentContext,
  DEFAULT_STATION_A,
  DEFAULT_STATION_B,
  EOAT_LABELS,
  EoatType,
  HOME_JOINTS,
  MassUnit,
  PAYLOAD_PRESETS,
  PayloadPresetId,
  createInitialCycleContext,
  estimateCycleMetrics,
  formatMassDisplay,
  setupStateTransition,
  stepPickPlaceCycle,
} from './engine/workcellConfig';
import { RobotScene, TrailPoint } from './components/RobotScene';
import {
  ActiveJogCommand,
  CameraPreset,
  ClientStudioHUD,
  JogPrecision,
  OscilloscopeSample,
} from './components/ClientStudioHUD';

interface SceneControllerProps {
  mode: 'AUTO' | 'TEACH';
  isPlaying: boolean;
  eStopActive: boolean;
  speedOverridePct: number;
  manualJogSpeedPct: number;
  activeJogRef: React.MutableRefObject<ActiveJogCommand>;
  kinematicSpecs: KinematicSpecs;
  customPayloadKg: number;
  cogOffsetMm: number;
  axialCogOffsetMm: number;
  gravityG: number;
  maxJ2TorqueKnm: number;
  stationA: Vec3;
  stationB: Vec3;
  deflectionCompEnabled: boolean;
  counterbalanceActive: boolean;
  cameraPreset: CameraPreset;
  gizmoDragging: boolean;
  jointsRef: React.MutableRefObject<JointAnglesDeg>;
  cycleCtxRef: React.MutableRefObject<CycleSegmentContext>;
  onReachLimitToast: (msg: string) => void;
  onFrameSync: (
    joints: JointAnglesDeg,
    fk: FKResult,
    dyn: DynamicsTelemetry,
    tcpSpeedMps: number,
    cycleCtx: CycleSegmentContext,
    trailPt: TrailPoint | null,
    oscSample: OscilloscopeSample | null,
    eStopDriftMm: number,
    collisionDetected: boolean,
    collisionReason: string | null
  ) => void;
}

const SceneController: React.FC<SceneControllerProps> = ({
  mode,
  isPlaying,
  eStopActive,
  speedOverridePct,
  manualJogSpeedPct,
  activeJogRef,
  kinematicSpecs,
  customPayloadKg,
  cogOffsetMm,
  axialCogOffsetMm,
  gravityG,
  maxJ2TorqueKnm,
  stationA,
  stationB,
  deflectionCompEnabled,
  counterbalanceActive,
  cameraPreset,
  gizmoDragging,
  jointsRef,
  cycleCtxRef,
  onReachLimitToast,
  onFrameSync,
}) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const prevJointsRef = useRef<JointAnglesDeg>([...jointsRef.current]);
  const prevVelRef = useRef<JointAnglesDeg>([0, 0, 0, 0, 0, 0]);
  const prevTcpRef = useRef<Vec3>(computeFK(jointsRef.current, kinematicSpecs).tcp);
  const eStopScaleRef = useRef<number>(1.0);
  const eStopDriftMmRef = useRef<number>(0);
  const prevEStopRef = useRef<boolean>(false);
  const simTimeRef = useRef<number>(0);
  const lastSampleTimeRef = useRef<number>(0);
  const lastTrailTcpRef = useRef<Vec3>(prevTcpRef.current);

  useEffect(() => {
    if (cameraPreset === 'FREE') return;
    if (cameraPreset === 'ISO') {
      camera.position.set(8.2, 5.6, 6.8);
      controlsRef.current?.target.set(1.6, 1.3, 0);
      controlsRef.current?.update();
    } else if (cameraPreset === 'SIDE') {
      camera.position.set(2.2, 2.0, 9.6);
      controlsRef.current?.target.set(2.2, 1.5, 0);
      controlsRef.current?.update();
    } else if (cameraPreset === 'TOP') {
      camera.position.set(1.8, 12.8, 0.01);
      controlsRef.current?.target.set(1.8, 0, 0);
      controlsRef.current?.update();
    } else if (cameraPreset === 'WRIST') {
      const fk = computeFK(jointsRef.current, kinematicSpecs);
      camera.position.set(fk.tcp.x + 1.3, fk.tcp.z + 0.9, -fk.tcp.y + 1.4);
      controlsRef.current?.target.set(fk.tcp.x, fk.tcp.z, -fk.tcp.y);
      controlsRef.current?.update();
    }
  }, [cameraPreset, camera, jointsRef, kinematicSpecs]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    simTimeRef.current += dt;

    if (eStopActive && !prevEStopRef.current) {
      eStopDriftMmRef.current = 0;
    }
    prevEStopRef.current = eStopActive;

    if (eStopActive) {
      eStopScaleRef.current = Math.max(0, eStopScaleRef.current - dt / 0.35);
    } else {
      eStopScaleRef.current = Math.min(1, eStopScaleRef.current + dt * 3.5);
    }

    const effectiveDt = dt * eStopScaleRef.current;

    // 1. 60 FPS Manual Press-and-Hold Jogging Loop
    const activeJog = activeJogRef.current;
    if (mode === 'TEACH' && activeJog && effectiveDt > 1e-5) {
      const feedScale = Math.max(0.05, manualJogSpeedPct / 100);
      if (activeJog.type === 'JOINT') {
        const next: JointAnglesDeg = [...jointsRef.current];
        const maxSpd = ROBOT_SPECS.joints[activeJog.index].maxSpeedDegPerSec;
        next[activeJog.index] += activeJog.dir * maxSpd * feedScale * effectiveDt;
        const clamped = clampJoints(next);
        jointsRef.current = clamped.joints;
        if (clamped.limitHit) {
          onReachLimitToast(`J${activeJog.index + 1} Mechanical Limit Reached`);
        }
      } else if (activeJog.type === 'HOME') {
        const next: JointAnglesDeg = [...jointsRef.current];
        for (let i = 0; i < 6; i++) {
          const diff = HOME_JOINTS[i] - next[i];
          const maxStep = ROBOT_SPECS.joints[i].maxSpeedDegPerSec * feedScale * effectiveDt;
          if (Math.abs(diff) <= maxStep) {
            next[i] = HOME_JOINTS[i];
          } else {
            next[i] += Math.sign(diff) * maxStep;
          }
        }
        jointsRef.current = next;
      } else if (activeJog.type === 'CARTESIAN') {
        const curFk = computeFK(jointsRef.current, kinematicSpecs);
        const targetPos = { ...curFk.tcp };
        const targetRpy = { ...curFk.rpyDeg };
        const linSpeed = kinematicSpecs.maxTcpSpeedMps * feedScale;
        const rotSpeedDeg = 45 * feedScale;
        if (activeJog.axis === 'x' || activeJog.axis === 'y' || activeJog.axis === 'z') {
          targetPos[activeJog.axis] += activeJog.dir * linSpeed * effectiveDt;
        } else {
          targetRpy[activeJog.axis] += activeJog.dir * rotSpeedDeg * effectiveDt;
        }
        const ik = solveIK(targetPos, targetRpy, jointsRef.current, 30, kinematicSpecs);
        if (!ik.converged || ik.positionErrorMm > 20 || ik.nearSingularity) {
          onReachLimitToast('Reach Boundary / Singularity Limit');
        } else {
          jointsRef.current = ik.joints;
        }
      }
    }

    // 2. Automated Pick-and-Place Cycle
    const currentFkPre = computeFK(jointsRef.current, kinematicSpecs);
    const guardPre = checkSafetyGuard(currentFkPre, cycleCtxRef.current.ikErrorMm);

    if (mode === 'AUTO' && isPlaying && effectiveDt > 1e-5 && !guardPre.collisionDetected) {
      if (cycleCtxRef.current.state === 'HOME' && cycleCtxRef.current.elapsedInState === 0) {
        cycleCtxRef.current = setupStateTransition(
          cycleCtxRef.current,
          'APPROACH_PICK',
          jointsRef.current,
          speedOverridePct,
          stationA,
          stationB,
          kinematicSpecs
        );
      }
      const res = stepPickPlaceCycle(
        cycleCtxRef.current,
        effectiveDt,
        jointsRef.current,
        speedOverridePct,
        stationA,
        stationB,
        kinematicSpecs
      );
      cycleCtxRef.current = res.ctx;
      jointsRef.current = res.joints;
    }

    const currentJoints = jointsRef.current;
    const fk = computeFK(currentJoints, kinematicSpecs);
    const guard = mode === 'AUTO' ? checkSafetyGuard(fk, cycleCtxRef.current.ikErrorMm) : { collisionDetected: false, reason: null };

    const vel: JointAnglesDeg = [0, 0, 0, 0, 0, 0];
    const accel: JointAnglesDeg = [0, 0, 0, 0, 0, 0];
    if (dt > 1e-4) {
      for (let i = 0; i < 6; i++) {
        vel[i] = (currentJoints[i] - prevJointsRef.current[i]) / dt;
        accel[i] = (vel[i] - prevVelRef.current[i]) / dt;
      }
    }

    const tcpStepDistM = Math.hypot(
      fk.tcp.x - prevTcpRef.current.x,
      fk.tcp.y - prevTcpRef.current.y,
      fk.tcp.z - prevTcpRef.current.z
    );
    if (eStopActive && eStopScaleRef.current > 0) {
      eStopDriftMmRef.current += tcpStepDistM * 1000;
    }

    const tcpSpeedMps = dt > 1e-4 ? tcpStepDistM / dt : 0;

    prevJointsRef.current = [...currentJoints];
    prevVelRef.current = [...vel];
    prevTcpRef.current = { ...fk.tcp };

    const dyn = computeDynamics(
      fk,
      currentJoints,
      vel,
      accel,
      cycleCtxRef.current.payloadAttached,
      customPayloadKg,
      cogOffsetMm,
      deflectionCompEnabled,
      counterbalanceActive,
      gravityG,
      axialCogOffsetMm,
      maxJ2TorqueKnm,
      kinematicSpecs
    );

    let trailPt: TrailPoint | null = null;
    const distFromLastTrail = Math.hypot(
      fk.tcp.x - lastTrailTcpRef.current.x,
      fk.tcp.y - lastTrailTcpRef.current.y,
      fk.tcp.z - lastTrailTcpRef.current.z
    );
    if (distFromLastTrail > 0.055) {
      lastTrailTcpRef.current = { ...fk.tcp };
      trailPt = { pos: { ...fk.tcp }, speedMps: tcpSpeedMps };
    }

    let oscSample: OscilloscopeSample | null = null;
    if (simTimeRef.current - lastSampleTimeRef.current >= 0.066) {
      lastSampleTimeRef.current = simTimeRef.current;
      oscSample = {
        t: simTimeRef.current,
        torqueKnm: dyn.j2NetServoTorqueNm / 1000,
        speedMps: tcpSpeedMps,
      };
    }

    if (cameraPreset === 'WRIST' && controlsRef.current) {
      controlsRef.current.target.lerp(
        new THREE.Vector3(fk.tcp.x, fk.tcp.z, -fk.tcp.y),
        0.12
      );
      controlsRef.current.update();
    }

    onFrameSync(
      currentJoints,
      fk,
      dyn,
      tcpSpeedMps,
      cycleCtxRef.current,
      trailPt,
      oscSample,
      eStopDriftMmRef.current,
      guard.collisionDetected,
      guard.reason
    );
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={!gizmoDragging}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.5}
      maxDistance={22}
      maxPolarAngle={Math.PI / 2 - 0.02}
      target={[1.6, 1.3, 0]}
    />
  );
};

export function App() {
  const [mode, setMode] = useState<'AUTO' | 'TEACH'>('AUTO');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [eStopActive, setEStopActive] = useState<boolean>(false);
  const [eStopDriftMm, setEStopDriftMm] = useState<number>(0);
  const [speedOverridePct, setSpeedOverridePct] = useState<number>(85);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('ISO');
  const [presentationMode, setPresentationMode] = useState<boolean>(false);

  // Manual Teach Pendant State
  const [jogPrecision, setJogPrecision] = useState<JogPrecision>('CONTINUOUS');
  const [manualJogSpeedPct, setManualJogSpeedPct] = useState<number>(50);
  const activeJogRef = useRef<ActiveJogCommand>(null);
  const [pendantToast, setPendantToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setPendantToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setPendantToast(null), 2200);
  }, []);

  // Custom Robot & Load Spec State
  const [kinematicSpecs, setKinematicSpecs] = useState<KinematicSpecs>(DEFAULT_KINEMATIC_SPECS);
  const [massUnit, setMassUnit] = useState<MassUnit>('ton');
  const [gravityG, setGravityG] = useState<number>(1.0);
  const [maxJ2TorqueKnm, setMaxJ2TorqueKnm] = useState<number>(55);
  const [payloadPresetId, setPayloadPresetId] = useState<PayloadPresetId>('STEEL_BILLET');
  const [customPayloadKg, setCustomPayloadKg] = useState<number>(1000);
  const [cogOffsetMm, setCogOffsetMm] = useState<number>(220);
  const [axialCogOffsetMm, setAxialCogOffsetMm] = useState<number>(140);
  const [eoatType, setEoatType] = useState<EoatType>('PARALLEL_CLAMP');
  const [stationA, setStationA] = useState<Vec3>(DEFAULT_STATION_A);
  const [stationB, setStationB] = useState<Vec3>(DEFAULT_STATION_B);

  // Overlays & EHS Fault Toggles
  const [showEnvelope, setShowEnvelope] = useState<boolean>(true);
  const [showSafetyFence, setShowSafetyFence] = useState<boolean>(true);
  const [showTrail, setShowTrail] = useState<boolean>(true);
  const [showAxes, setShowAxes] = useState<boolean>(true);
  const [deflectionCompEnabled, setDeflectionCompEnabled] = useState<boolean>(true);
  const [counterbalanceActive, setCounterbalanceActive] = useState<boolean>(true);
  const [gizmoDragging, setGizmoDragging] = useState<boolean>(false);

  const jointsRef = useRef<JointAnglesDeg>([...HOME_JOINTS]);
  const cycleCtxRef = useRef<CycleSegmentContext>(createInitialCycleContext());

  const [jointsDeg, setJointsDeg] = useState<JointAnglesDeg>([...HOME_JOINTS]);
  const [fk, setFk] = useState<FKResult>(() => computeFK(HOME_JOINTS, DEFAULT_KINEMATIC_SPECS));
  const [dynamics, setDynamics] = useState<DynamicsTelemetry>(() =>
    computeDynamics(
      computeFK(HOME_JOINTS, DEFAULT_KINEMATIC_SPECS),
      HOME_JOINTS,
      [0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0],
      false,
      1000,
      220,
      true,
      true,
      1.0,
      140,
      55,
      DEFAULT_KINEMATIC_SPECS
    )
  );
  const [tcpSpeedMps, setTcpSpeedMps] = useState<number>(0);
  const [cycleCtx, setCycleCtx] = useState<CycleSegmentContext>(cycleCtxRef.current);
  const [nearSingularity, setNearSingularity] = useState<boolean>(false);
  const [limitHit, setLimitHit] = useState<boolean>(false);
  const [collisionDetected, setCollisionDetected] = useState<boolean>(false);
  const [collisionReason, setCollisionReason] = useState<string | null>(null);
  const [trailPoints, setTrailPoints] = useState<TrailPoint[]>([]);
  const [oscilloscopeData, setOscilloscopeData] = useState<OscilloscopeSample[]>([]);
  const [ikTargetPos, setIkTargetPos] = useState<Vec3>(() => computeFK(HOME_JOINTS, DEFAULT_KINEMATIC_SPECS).tcp);
  const [peakMetrics, setPeakMetrics] = useState({
    peakJ2TorqueKnm: 0,
    peakBaseMomentKnm: 0,
    peakDeflectionMm: 0,
  });

  const { estimatedCycleSec, estimatedJph } = useMemo(
    () => estimateCycleMetrics(stationA, stationB, speedOverridePct, kinematicSpecs),
    [stationA, stationB, speedOverridePct, kinematicSpecs]
  );

  const handleFrameSync = useCallback(
    (
      j: JointAnglesDeg,
      f: FKResult,
      d: DynamicsTelemetry,
      spd: number,
      ctx: CycleSegmentContext,
      trailPt: TrailPoint | null,
      oscSample: OscilloscopeSample | null,
      driftMm: number,
      collided: boolean,
      collReason: string | null
    ) => {
      setJointsDeg([...j]);
      setFk(f);
      setDynamics(d);
      setTcpSpeedMps(spd);
      setCycleCtx({ ...ctx });
      setNearSingularity(Math.abs(j[4]) < 3.5);
      setEStopDriftMm(driftMm);
      setCollisionDetected(collided);
      setCollisionReason(collReason);

      setPeakMetrics((prev) => ({
        peakJ2TorqueKnm: Math.max(prev.peakJ2TorqueKnm, Math.abs(d.j2NetServoTorqueNm) / 1000),
        peakBaseMomentKnm: Math.max(prev.peakBaseMomentKnm, Math.abs(d.baseOverturningMomentNm) / 1000),
        peakDeflectionMm: Math.max(prev.peakDeflectionMm, d.compensatedDeflectionMm),
      }));

      if (!gizmoDragging && mode === 'AUTO') {
        setIkTargetPos(f.tcp);
      }
      if (trailPt) {
        setTrailPoints((prev) => [...prev.slice(-220), trailPt]);
      }
      if (oscSample) {
        setOscilloscopeData((prev) => [...prev.slice(-110), oscSample]);
      }
    },
    [gizmoDragging, mode]
  );

  const handleSelectPreset = (id: PayloadPresetId) => {
    const preset = PAYLOAD_PRESETS[id];
    setPayloadPresetId(id);
    setCustomPayloadKg(preset.massKg);
    setCogOffsetMm(preset.cogOffsetMm);
    setEoatType(preset.recommendedEoat);
  };

  const handleModeChange = (m: 'AUTO' | 'TEACH') => {
    setMode(m);
    activeJogRef.current = null;
    if (m === 'TEACH') {
      setIsPlaying(false);
      setIkTargetPos(computeFK(jointsRef.current, kinematicSpecs).tcp);
    }
  };

  const handleDiscreteJointStep = (idx: number, deltaDeg: number) => {
    if (eStopActive) return;
    if (mode !== 'TEACH') handleModeChange('TEACH');
    const next: JointAnglesDeg = [...jointsRef.current];
    next[idx] += deltaDeg;
    const clamped = clampJoints(next);
    jointsRef.current = clamped.joints;
    setLimitHit(clamped.limitHit);
    if (clamped.limitHit) showToast(`J${idx + 1} Mechanical Limit Reached`);
    setIkTargetPos(computeFK(clamped.joints, kinematicSpecs).tcp);
  };

  const handleDiscreteCartesianStep = (
    axis: 'x' | 'y' | 'z' | 'roll' | 'pitch' | 'yaw',
    delta: number
  ) => {
    if (eStopActive) return;
    if (mode !== 'TEACH') handleModeChange('TEACH');
    const currentFk = computeFK(jointsRef.current, kinematicSpecs);
    const targetPos = { ...currentFk.tcp };
    const targetRpy = { ...currentFk.rpyDeg };

    if (axis === 'x' || axis === 'y' || axis === 'z') {
      targetPos[axis] += delta;
    } else {
      targetRpy[axis] += delta;
    }

    const ik = solveIK(targetPos, targetRpy, jointsRef.current, 50, kinematicSpecs);
    if (!ik.converged || ik.positionErrorMm > 20 || ik.nearSingularity) {
      showToast('Reach Boundary / Singularity Limit');
      return;
    }
    jointsRef.current = ik.joints;
    cycleCtxRef.current.ikErrorMm = ik.positionErrorMm;
    setNearSingularity(ik.nearSingularity);
    setLimitHit(ik.limitHit);
    setIkTargetPos(computeFK(ik.joints, kinematicSpecs).tcp);
  };

  const handleManualGrip = () => {
    if (eStopActive) return;
    if (mode !== 'TEACH') handleModeChange('TEACH');
    const curTcp = computeFK(jointsRef.current, kinematicSpecs).tcp;
    cycleCtxRef.current.gripperOpenRatio = 0.0;

    const distA = Math.hypot(curTcp.x - stationA.x, curTcp.y - stationA.y, curTcp.z - stationA.z);
    const distB = Math.hypot(curTcp.x - stationB.x, curTcp.y - stationB.y, curTcp.z - stationB.z);
    const customPos = cycleCtxRef.current.customDropPos;
    const distCustom = customPos
      ? Math.hypot(curTcp.x - customPos.x, curTcp.y - customPos.y, curTcp.z - customPos.z)
      : 999;

    const loc = cycleCtxRef.current.payloadLocation;
    const canAttach =
      (loc === 'STATION_A' && distA <= 0.25) ||
      (loc === 'STATION_B' && distB <= 0.25) ||
      (loc === 'CUSTOM' && distCustom <= 0.25);

    if (canAttach) {
      cycleCtxRef.current.payloadAttached = true;
      cycleCtxRef.current.payloadLocation = 'TCP';
      showToast('Payload Latched to EOAT');
    } else {
      showToast('Gripper Closed (No Workpiece Within 250mm)');
    }
  };

  const handleManualRelease = () => {
    if (eStopActive) return;
    if (mode !== 'TEACH') handleModeChange('TEACH');
    cycleCtxRef.current.gripperOpenRatio = 1.0;

    if (cycleCtxRef.current.payloadAttached) {
      const curTcp = computeFK(jointsRef.current, kinematicSpecs).tcp;
      const distA = Math.hypot(curTcp.x - stationA.x, curTcp.y - stationA.y, curTcp.z - stationA.z);
      const distB = Math.hypot(curTcp.x - stationB.x, curTcp.y - stationB.y, curTcp.z - stationB.z);
      cycleCtxRef.current.payloadAttached = false;
      if (distB <= 0.3) {
        cycleCtxRef.current.payloadLocation = 'STATION_B';
        showToast('Workpiece Placed on Station B');
      } else if (distA <= 0.3) {
        cycleCtxRef.current.payloadLocation = 'STATION_A';
        showToast('Workpiece Placed on Station A');
      } else {
        cycleCtxRef.current.payloadLocation = 'CUSTOM';
        cycleCtxRef.current.customDropPos = { ...curTcp };
        showToast('Workpiece Released at Custom Position');
      }
    } else {
      showToast('Gripper Opened');
    }
  };

  const handleRecordWaypoint = (target: 'A' | 'B') => {
    const curTcp = computeFK(jointsRef.current, kinematicSpecs).tcp;
    if (target === 'A') {
      setStationA({ ...curTcp });
      showToast(`Recorded Pick (Station A): (${curTcp.x.toFixed(2)}, ${curTcp.y.toFixed(2)}, ${curTcp.z.toFixed(2)})`);
    } else {
      setStationB({ ...curTcp });
      showToast(`Recorded Place (Station B): (${curTcp.x.toFixed(2)}, ${curTcp.y.toFixed(2)}, ${curTcp.z.toFixed(2)})`);
    }
  };

  const handleIkTargetDrag = useCallback(
    (newPos: Vec3) => {
      if (mode !== 'TEACH' || eStopActive) return;
      setIkTargetPos(newPos);
      const currentFk = computeFK(jointsRef.current, kinematicSpecs);
      const ik = solveIK(newPos, currentFk.rpyDeg, jointsRef.current, 35, kinematicSpecs);
      jointsRef.current = ik.joints;
      cycleCtxRef.current.ikErrorMm = ik.positionErrorMm;
      setNearSingularity(ik.nearSingularity);
      setLimitHit(ik.limitHit);
    },
    [mode, eStopActive, kinematicSpecs]
  );

  const handleStep = () => {
    if (mode !== 'AUTO' || eStopActive || collisionDetected) return;
    setIsPlaying(false);
    if (cycleCtxRef.current.state === 'HOME' && cycleCtxRef.current.elapsedInState === 0) {
      cycleCtxRef.current = setupStateTransition(
        cycleCtxRef.current,
        'APPROACH_PICK',
        jointsRef.current,
        speedOverridePct,
        stationA,
        stationB,
        kinematicSpecs
      );
    }
    const res = stepPickPlaceCycle(
      cycleCtxRef.current,
      0.25,
      jointsRef.current,
      speedOverridePct,
      stationA,
      stationB,
      kinematicSpecs
    );
    cycleCtxRef.current = res.ctx;
    jointsRef.current = res.joints;
  };

  const handleReset = () => {
    setEStopActive(false);
    setEStopDriftMm(0);
    setIsPlaying(false);
    activeJogRef.current = null;
    setCollisionDetected(false);
    setCollisionReason(null);
    jointsRef.current = [...HOME_JOINTS];
    cycleCtxRef.current = createInitialCycleContext();
    setTrailPoints([]);
    setLimitHit(false);
    setNearSingularity(false);
    setIkTargetPos(computeFK(HOME_JOINTS, kinematicSpecs).tcp);
    setPeakMetrics({ peakJ2TorqueKnm: 0, peakBaseMomentKnm: 0, peakDeflectionMm: 0 });
  };

  const handleExportReport = () => {
    const passStatus =
      !collisionDetected && !limitHit && !dynamics.torqueOverload && dynamics.j2ServoDutyCyclePct <= 100;
    const report = [
      '# TITAN-1000X Client Pre-Commissioning Validation Report',
      `Generated: ${new Date().toISOString()}`,
      '',
      '## 1. Custom Robot & Environment Specification',
      `- Total Reach: ${(kinematicSpecs.maxReachM * 1000).toFixed(0)} mm (d1=${(kinematicSpecs.d1 * 1000).toFixed(0)}, a1=${(kinematicSpecs.a1 * 1000).toFixed(0)}, a2=${(kinematicSpecs.a2 * 1000).toFixed(0)}, d4=${(kinematicSpecs.d4 * 1000).toFixed(0)}, d6=${(kinematicSpecs.d6 * 1000).toFixed(0)})`,
      `- Payload Mass: ${formatMassDisplay(customPayloadKg, massUnit)} (${customPayloadKg.toFixed(1)} kg)`,
      `- CoG Offset: Radial ${cogOffsetMm} mm / Axial ${axialCogOffsetMm} mm`,
      `- Gravity Field: ${gravityG.toFixed(2)}g (${(gravityG * 9.81).toFixed(2)} m/s²)`,
      `- End-of-Arm Tooling: ${EOAT_LABELS[eoatType]}`,
      `- Station A (Pick): (${stationA.x.toFixed(2)}, ${stationA.y.toFixed(2)}, ${stationA.z.toFixed(2)}) m`,
      `- Station B (Place): (${stationB.x.toFixed(2)}, ${stationB.y.toFixed(2)}, ${stationB.z.toFixed(2)}) m`,
      '',
      '## 2. ROI & Throughput Proof',
      `- Speed Override: ${speedOverridePct}%`,
      `- Estimated Single-Cycle Time: ${estimatedCycleSec.toFixed(2)} s`,
      `- Projected Throughput: ${estimatedJph} JPH`,
      '',
      '## 3. Structural, Dynamics & Civil Sign-Off',
      `- Max J2 Motor Torque Rating: ${maxJ2TorqueKnm} kNm`,
      `- Peak Net J2 Servo Torque: ${peakMetrics.peakJ2TorqueKnm.toFixed(2)} kNm`,
      `- Max Base Overturning Moment (M_tilt): ${peakMetrics.peakBaseMomentKnm.toFixed(2)} kNm`,
      `- Vertical Foundation Force (F_z): ${dynamics.foundationVerticalForceKn.toFixed(2)} kN`,
      `- Hydropneumatic Counterbalance: ${counterbalanceActive ? 'ACTIVE' : 'BYPASSED'}`,
      `- Elastostatic Deflection Comp: ${deflectionCompEnabled ? 'ON' : 'OFF'} (Max Sag: ${peakMetrics.peakDeflectionMm.toFixed(2)} mm)`,
      '',
      '## 4. EHS Safety Sign-Off',
      `- Category-1 E-Stop Stopping Drift: ${eStopDriftMm.toFixed(2)} mm`,
      `- Validation Result: ${passStatus ? 'PASS (NOMINAL)' : `FAIL (${collisionReason || 'TORQUE OVERLOAD / LIMIT'})`}`,
    ].join('\n');

    const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TITAN-1000X-Validation-Report-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#F4F6F9]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [8.2, 5.6, 6.8], fov: 44, near: 0.1, far: 100 }}
      >
        <color attach="background" args={['#F4F6F9']} />
        <fog attach="fog" args={['#F4F6F9', 18, 42]} />

        <ambientLight intensity={0.65} />
        <hemisphereLight args={['#FFFFFF', '#CBD5E1', 0.6]} />
        <directionalLight
          position={[9, 14, 8]}
          intensity={1.35}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={34}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-7, 6, -6]} intensity={0.45} color="#E0F2FE" />

        <group rotation={[-Math.PI / 2, 0, 0]}>
          <RobotScene
            specs={kinematicSpecs}
            jointsDeg={jointsDeg}
            gripperOpenRatio={cycleCtx.gripperOpenRatio}
            payloadAttached={cycleCtx.payloadAttached}
            payloadLocation={cycleCtx.payloadLocation}
            customDropPos={cycleCtx.customDropPos}
            payloadPresetId={payloadPresetId}
            eoatType={eoatType}
            stationA={stationA}
            stationB={stationB}
            eStopActive={eStopActive}
            collisionDetected={collisionDetected}
            torqueOverload={dynamics.torqueOverload}
            showEnvelope={showEnvelope}
            showSafetyFence={showSafetyFence}
            showTrail={showTrail}
            showAxes={showAxes}
            trailPoints={trailPoints}
            deflectionMm={dynamics.compensatedDeflectionMm}
            teachMode={mode === 'TEACH'}
            ikTargetPos={ikTargetPos}
            onIkTargetDrag={handleIkTargetDrag}
            onGizmoDraggingChange={setGizmoDragging}
          />
        </group>

        <SceneController
          mode={mode}
          isPlaying={isPlaying}
          eStopActive={eStopActive}
          speedOverridePct={speedOverridePct}
          manualJogSpeedPct={manualJogSpeedPct}
          activeJogRef={activeJogRef}
          kinematicSpecs={kinematicSpecs}
          customPayloadKg={customPayloadKg}
          cogOffsetMm={cogOffsetMm}
          axialCogOffsetMm={axialCogOffsetMm}
          gravityG={gravityG}
          maxJ2TorqueKnm={maxJ2TorqueKnm}
          stationA={stationA}
          stationB={stationB}
          deflectionCompEnabled={deflectionCompEnabled}
          counterbalanceActive={counterbalanceActive}
          cameraPreset={cameraPreset}
          gizmoDragging={gizmoDragging}
          jointsRef={jointsRef}
          cycleCtxRef={cycleCtxRef}
          onReachLimitToast={showToast}
          onFrameSync={handleFrameSync}
        />
      </Canvas>

      <ClientStudioHUD
        mode={mode}
        onModeChange={handleModeChange}
        isPlaying={isPlaying}
        onPlayPause={() => setIsPlaying((p) => !p)}
        onStep={handleStep}
        onReset={handleReset}
        eStopActive={eStopActive}
        eStopDriftMm={eStopDriftMm}
        onToggleEStop={() => setEStopActive((e) => !e)}
        speedOverridePct={speedOverridePct}
        onSpeedOverrideChange={setSpeedOverridePct}
        jogPrecision={jogPrecision}
        onJogPrecisionChange={setJogPrecision}
        manualJogSpeedPct={manualJogSpeedPct}
        onManualJogSpeedChange={setManualJogSpeedPct}
        onSetActiveJog={(cmd) => {
          activeJogRef.current = cmd;
        }}
        onDiscreteJointStep={handleDiscreteJointStep}
        onDiscreteCartesianStep={handleDiscreteCartesianStep}
        onManualGrip={handleManualGrip}
        onManualRelease={handleManualRelease}
        onRecordWaypoint={handleRecordWaypoint}
        pendantToast={pendantToast}
        jointsDeg={jointsDeg}
        fk={fk}
        dynamics={dynamics}
        tcpSpeedMps={tcpSpeedMps}
        cycleState={cycleCtx.state}
        cycleTimeSec={cycleCtx.cycleTimeSec}
        estimatedCycleSec={estimatedCycleSec}
        estimatedJph={estimatedJph}
        completedCycles={cycleCtx.completedCycles}
        nearSingularity={nearSingularity}
        limitHit={limitHit}
        collisionDetected={collisionDetected}
        collisionReason={collisionReason}
        kinematicSpecs={kinematicSpecs}
        onApplyKinematicSpecs={(newSpecs) => {
          setKinematicSpecs(newSpecs);
          showToast(`Digital Twin Rebuilt: ${(newSpecs.maxReachM * 1000).toFixed(0)} mm Reach`);
        }}
        massUnit={massUnit}
        onMassUnitChange={setMassUnit}
        gravityG={gravityG}
        onGravityGChange={setGravityG}
        maxJ2TorqueKnm={maxJ2TorqueKnm}
        onMaxJ2TorqueChange={setMaxJ2TorqueKnm}
        payloadPresetId={payloadPresetId}
        onSelectPreset={handleSelectPreset}
        customPayloadKg={customPayloadKg}
        onCustomPayloadChange={setCustomPayloadKg}
        cogOffsetMm={cogOffsetMm}
        onCogOffsetChange={setCogOffsetMm}
        axialCogOffsetMm={axialCogOffsetMm}
        onAxialCogOffsetChange={setAxialCogOffsetMm}
        eoatType={eoatType}
        onEoatTypeChange={setEoatType}
        stationA={stationA}
        onStationAChange={setStationA}
        stationB={stationB}
        onStationBChange={setStationB}
        cameraPreset={cameraPreset}
        onCameraPresetChange={setCameraPreset}
        showEnvelope={showEnvelope}
        onToggleEnvelope={() => setShowEnvelope((v) => !v)}
        showSafetyFence={showSafetyFence}
        onToggleSafetyFence={() => setShowSafetyFence((v) => !v)}
        showTrail={showTrail}
        onToggleTrail={() => setShowTrail((v) => !v)}
        showAxes={showAxes}
        onToggleAxes={() => setShowAxes((v) => !v)}
        deflectionCompEnabled={deflectionCompEnabled}
        onToggleDeflectionComp={() => setDeflectionCompEnabled((v) => !v)}
        counterbalanceActive={counterbalanceActive}
        onToggleCounterbalance={() => setCounterbalanceActive((v) => !v)}
        presentationMode={presentationMode}
        onTogglePresentationMode={() => setPresentationMode((v) => !v)}
        onExportReport={handleExportReport}
        peakMetrics={peakMetrics}
        oscilloscopeData={oscilloscopeData}
      />
    </div>
  );
}

export default App;
