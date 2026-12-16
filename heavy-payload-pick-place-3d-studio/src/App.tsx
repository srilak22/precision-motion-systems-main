import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  ExternalAxes,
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
  checkRoomClearance,
  checkSafetyGuard,
  computeDynamics,
} from './engine/dynamics';
import {
  CycleSegmentContext,
  DEFAULT_STATION_A,
  DEFAULT_STATION_B,
  EoatType,
  HOME_JOINTS,
  MassUnit,
  PAYLOAD_PRESETS,
  PayloadPresetId,
  createInitialCycleContext,
  estimateCycleMetrics,
  setupStateTransition,
  stepPickPlaceCycle,
} from './engine/workcellConfig';
import {
  SevenLayerRequirements,
  USE_CASE_PRESETS,
  UseCaseId,
  exportEngineeringPdf,
  generateBOM,
  getRobotBaseOffset,
  requirementsToKinematicSpecs,
} from './engine/systemsEngineering';
import { RobotScene, TrailPoint } from './components/RobotScene';
import {
  ActiveJogCommand,
  CameraPreset,
  ClientStudioHUD,
  JogPrecision,
  OscilloscopeSample,
} from './components/ClientStudioHUD';

interface SceneControllerProps {
  useCaseId: UseCaseId;
  requirements: SevenLayerRequirements;
  mode: 'AUTO' | 'TEACH';
  isPlaying: boolean;
  eStopActive: boolean;
  speedOverridePct: number;
  manualJogSpeedPct: number;
  activeJogRef: React.MutableRefObject<ActiveJogCommand>;
  kinematicSpecs: KinematicSpecs;
  maxJ2TorqueKnm: number;
  stationA: Vec3;
  stationB: Vec3;
  deflectionCompEnabled: boolean;
  counterbalanceActive: boolean;
  cameraPreset: CameraPreset;
  gizmoDragging: boolean;
  jointsRef: React.MutableRefObject<JointAnglesDeg>;
  extAxesRef: React.MutableRefObject<ExternalAxes>;
  cycleCtxRef: React.MutableRefObject<CycleSegmentContext>;
  paintCanvasRef: React.MutableRefObject<HTMLCanvasElement | null>;
  paintedCellsRef: React.MutableRefObject<Set<string>>;
  onPaintTick: (areaM2: number, uniformityPct: number, sprayActive: boolean) => void;
  onReachLimitToast: (msg: string) => void;
  onFrameSync: (
    joints: JointAnglesDeg,
    ext: ExternalAxes,
    fk: FKResult,
    worldTcp: Vec3,
    dyn: DynamicsTelemetry,
    tcpSpeedMps: number,
    cycleCtx: CycleSegmentContext,
    trailPt: TrailPoint | null,
    oscSample: OscilloscopeSample | null,
    eStopDriftMm: number,
    collisionDetected: boolean,
    collisionReason: string | null,
    roomCollision: boolean,
    roomCollisionReason: string | null,
    ceilingBreach: boolean,
    peakZMm: number
  ) => void;
}

const SceneController: React.FC<SceneControllerProps> = ({
  useCaseId,
  requirements,
  mode,
  isPlaying,
  eStopActive,
  speedOverridePct,
  manualJogSpeedPct,
  activeJogRef,
  kinematicSpecs,
  maxJ2TorqueKnm,
  stationA,
  stationB,
  deflectionCompEnabled,
  counterbalanceActive,
  cameraPreset,
  gizmoDragging,
  jointsRef,
  extAxesRef,
  cycleCtxRef,
  paintCanvasRef,
  paintedCellsRef,
  onPaintTick,
  onReachLimitToast,
  onFrameSync,
}) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const prevJointsRef = useRef<JointAnglesDeg>([...jointsRef.current]);
  const prevVelRef = useRef<JointAnglesDeg>([0, 0, 0, 0, 0, 0]);
  const prevWorldTcpRef = useRef<Vec3>(computeFK(jointsRef.current, kinematicSpecs).tcp);
  const eStopScaleRef = useRef<number>(1.0);
  const eStopDriftMmRef = useRef<number>(0);
  const prevEStopRef = useRef<boolean>(false);
  const simTimeRef = useRef<number>(0);
  const autoPhaseTimeRef = useRef<number>(0);
  const lastSampleTimeRef = useRef<number>(0);
  const lastTrailTcpRef = useRef<Vec3>(prevWorldTcpRef.current);

  useEffect(() => {
    if (cameraPreset === 'FREE') return;
    if (cameraPreset === 'ISO') {
      camera.position.set(8.6, 5.8, 7.2);
      controlsRef.current?.target.set(0.8, 1.4, 0);
      controlsRef.current?.update();
    } else if (cameraPreset === 'SIDE') {
      camera.position.set(1.5, 2.2, 10.2);
      controlsRef.current?.target.set(1.5, 1.6, 0);
      controlsRef.current?.update();
    } else if (cameraPreset === 'TOP') {
      camera.position.set(0.5, 13.5, 0.01);
      controlsRef.current?.target.set(0.5, 0, 0);
      controlsRef.current?.update();
    } else if (cameraPreset === 'WRIST') {
      const fk = computeFK(jointsRef.current, kinematicSpecs);
      const base = getRobotBaseOffset(useCaseId, extAxesRef.current);
      const wx = fk.tcp.x + base.x;
      const wy = fk.tcp.y + base.y;
      const wz = fk.tcp.z + base.z;
      camera.position.set(wx + 1.3, wz + 0.9, -wy + 1.4);
      controlsRef.current?.target.set(wx, wz, -wy);
      controlsRef.current?.update();
    }
  }, [cameraPreset, camera, jointsRef, extAxesRef, kinematicSpecs, useCaseId]);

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

    // 1. 60 FPS Manual Press-and-Hold Jogging Loop (J1-J6, J7-J9, Cartesian, Home)
    const activeJog = activeJogRef.current;
    if (mode === 'TEACH' && activeJog && effectiveDt > 1e-5) {
      const feedScale = Math.max(0.05, manualJogSpeedPct / 100);
      if (activeJog.type === 'JOINT') {
        const next: JointAnglesDeg = [...jointsRef.current];
        const maxSpd = ROBOT_SPECS.joints[activeJog.index].maxSpeedDegPerSec;
        next[activeJog.index] += activeJog.dir * maxSpd * feedScale * effectiveDt;
        const clamped = clampJoints(next);
        jointsRef.current = clamped.joints;
        if (clamped.limitHit) onReachLimitToast(`J${activeJog.index + 1} Limit Reached`);
      } else if (activeJog.type === 'EXT') {
        const ext = { ...extAxesRef.current };
        if (activeJog.axis === 'j7') {
          ext.j7 = Math.max(0, Math.min(requirements.j7TravelMm / 1000, ext.j7 + activeJog.dir * 1.4 * feedScale * effectiveDt));
        } else if (activeJog.axis === 'j8') {
          const maxJ8 = useCaseId === 'ARCH_PAINT_8AX' ? requirements.j8TravelMm / 1000 : 90;
          const spd = useCaseId === 'ARCH_PAINT_8AX' ? 0.8 : 45;
          ext.j8 = Math.max(useCaseId === 'STRUCT_FAB_9AX' ? -90 : 0, Math.min(maxJ8, ext.j8 + activeJog.dir * spd * feedScale * effectiveDt));
        } else if (activeJog.axis === 'j9') {
          ext.j9 = Math.max(-360, Math.min(360, ext.j9 + activeJog.dir * 60 * feedScale * effectiveDt));
        }
        extAxesRef.current = ext;
      } else if (activeJog.type === 'HOME') {
        const next: JointAnglesDeg = [...jointsRef.current];
        for (let i = 0; i < 6; i++) {
          const diff = HOME_JOINTS[i] - next[i];
          const maxStep = ROBOT_SPECS.joints[i].maxSpeedDegPerSec * feedScale * effectiveDt;
          next[i] = Math.abs(diff) <= maxStep ? HOME_JOINTS[i] : next[i] + Math.sign(diff) * maxStep;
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

    // 2. Automated Multi-Use-Case Simulation Loops
    let sprayActive = false;
    if (mode === 'AUTO' && isPlaying && effectiveDt > 1e-5) {
      const spdScale = speedOverridePct / 100;
      autoPhaseTimeRef.current += effectiveDt * spdScale;
      const t = autoPhaseTimeRef.current;

      if (useCaseId === 'PICK_PLACE_6AX') {
        const currentFkPre = computeFK(jointsRef.current, kinematicSpecs);
        const guardPre = checkSafetyGuard(currentFkPre, cycleCtxRef.current.ikErrorMm);
        if (!guardPre.collisionDetected) {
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
      } else if (useCaseId === 'ARCH_PAINT_8AX') {
        // 8-Axis Architectural Wall Painting Raster Sweep
        const maxTrack = Math.max(1, requirements.j7TravelMm / 1000);
        const maxMast = Math.max(0.5, requirements.j8TravelMm / 1000);
        const sweepPeriod = 14;
        const phase = (t % sweepPeriod) / sweepPeriod;
        const row = Math.floor((t / sweepPeriod) % 4);
        const dir = row % 2 === 0 ? phase : 1 - phase;

        extAxesRef.current = {
          j7: 0.4 + dir * (maxTrack - 0.8),
          j8: 0.25 + (row / 3) * (maxMast - 0.5),
          j9: 0,
        };
        jointsRef.current = [90, 22 + Math.sin(t * 2.5) * 8, -18, 0, -4, 0];
        sprayActive = true;
      } else if (useCaseId === 'AUTO_PAINT_8AX') {
        // 8-Axis Automotive Booth Pass + Synchronized Door Opener
        const maxTrack = Math.max(1, requirements.j7TravelMm / 1000);
        const pass = 0.5 + 0.5 * Math.sin(t * 0.55);
        extAxesRef.current = {
          j7: 0.6 + pass * (maxTrack - 1.2),
          j8: 35 + 40 * Math.sin(t * 0.7), // Door opener angle 0..75 deg
          j9: 0,
        };
        jointsRef.current = [-90, 34 + Math.sin(t * 1.8) * 12, -32, 0, 12, t * 40 % 360];
        sprayActive = true;
      } else if (useCaseId === 'STRUCT_FAB_9AX') {
        // 9-Axis Structural Fab: 7th-axis track + 8th/9th-axis 2-DOF positioner
        const maxTrack = Math.max(1, requirements.j7TravelMm / 1000);
        extAxesRef.current = {
          j7: (0.5 + 0.5 * Math.sin(t * 0.45)) * (maxTrack - 1.0) + 0.5,
          j8: 25 * Math.sin(t * 0.6),
          j9: (t * 28) % 360,
        };
        jointsRef.current = [90, 28 + Math.sin(t * 1.4) * 10, -24, 0, 42, 0];
      }
    }

    const currentJoints = jointsRef.current;
    const currentExt = extAxesRef.current;
    const fk = computeFK(currentJoints, kinematicSpecs);
    const baseOffset = getRobotBaseOffset(useCaseId, currentExt);
    const worldTcp: Vec3 = {
      x: fk.tcp.x + baseOffset.x,
      y: fk.tcp.y + baseOffset.y,
      z: fk.tcp.z + baseOffset.z,
    };

    // Paint onto Wall Canvas in Use Case B when spray is active near wall (y ~ 1.6m..1.9m)
    if (useCaseId === 'ARCH_PAINT_8AX' && sprayActive && paintCanvasRef.current) {
      const ctx2d = paintCanvasRef.current.getContext('2d');
      if (ctx2d) {
        // Wall spans X: [-4, +4] -> [0, 512], Z: [0, 3.8] -> [256, 0]
        const u = (worldTcp.x + 4.0) / 8.0;
        const v = 1.0 - worldTcp.z / 3.8;
        if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
          const px = u * 512;
          const py = v * 256;
          ctx2d.fillStyle = 'rgba(14, 165, 233, 0.35)';
          ctx2d.beginPath();
          ctx2d.arc(px, py, 12, 0, Math.PI * 2);
          ctx2d.fill();

          const cellKey = `${Math.floor(px / 16)},${Math.floor(py / 16)}`;
          paintedCellsRef.current.add(cellKey);
          const areaM2 = Math.min(26.5, paintedCellsRef.current.size * 0.085);
          const uniformity = Math.min(98.4, 86 + (paintedCellsRef.current.size % 12) * 0.9);
          onPaintTick(areaM2, uniformity, true);
        } else {
          onPaintTick(paintedCellsRef.current.size * 0.085, 92.0, true);
        }
      }
    } else {
      onPaintTick(paintedCellsRef.current.size * 0.085, 94.2, sprayActive);
    }

    const guard =
      mode === 'AUTO' && useCaseId === 'PICK_PLACE_6AX'
        ? checkSafetyGuard(fk, cycleCtxRef.current.ikErrorMm)
        : { collisionDetected: false, reason: null };

    const roomGuard = checkRoomClearance(
      fk,
      requirements.roomLengthMm,
      requirements.roomWidthMm,
      requirements.ceilingHeightMm,
      baseOffset
    );

    const vel: JointAnglesDeg = [0, 0, 0, 0, 0, 0];
    const accel: JointAnglesDeg = [0, 0, 0, 0, 0, 0];
    if (dt > 1e-4) {
      for (let i = 0; i < 6; i++) {
        vel[i] = (currentJoints[i] - prevJointsRef.current[i]) / dt;
        accel[i] = (vel[i] - prevVelRef.current[i]) / dt;
      }
    }

    const tcpStepDistM = Math.hypot(
      worldTcp.x - prevWorldTcpRef.current.x,
      worldTcp.y - prevWorldTcpRef.current.y,
      worldTcp.z - prevWorldTcpRef.current.z
    );
    if (eStopActive && eStopScaleRef.current > 0) {
      eStopDriftMmRef.current += tcpStepDistM * 1000;
    }

    const tcpSpeedMps = dt > 1e-4 ? tcpStepDistM / dt : 0;

    prevJointsRef.current = [...currentJoints];
    prevVelRef.current = [...vel];
    prevWorldTcpRef.current = { ...worldTcp };

    const payloadIsLoaded =
      useCaseId === 'PICK_PLACE_6AX' ? cycleCtxRef.current.payloadAttached : true;

    const dyn = computeDynamics(
      fk,
      currentJoints,
      vel,
      accel,
      payloadIsLoaded,
      requirements.payloadKg,
      requirements.cogOffsetMm,
      deflectionCompEnabled,
      counterbalanceActive,
      requirements.gravityG,
      400, // 400 mm axial CoG
      maxJ2TorqueKnm,
      kinematicSpecs
    );

    let trailPt: TrailPoint | null = null;
    const distFromLastTrail = Math.hypot(
      worldTcp.x - lastTrailTcpRef.current.x,
      worldTcp.y - lastTrailTcpRef.current.y,
      worldTcp.z - lastTrailTcpRef.current.z
    );
    if (distFromLastTrail > 0.065) {
      lastTrailTcpRef.current = { ...worldTcp };
      trailPt = { pos: { ...worldTcp }, speedMps: tcpSpeedMps };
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
        new THREE.Vector3(worldTcp.x, worldTcp.z, -worldTcp.y),
        0.12
      );
      controlsRef.current.update();
    }

    onFrameSync(
      currentJoints,
      currentExt,
      fk,
      worldTcp,
      dyn,
      tcpSpeedMps,
      cycleCtxRef.current,
      trailPt,
      oscSample,
      eStopDriftMmRef.current,
      guard.collisionDetected,
      guard.reason,
      roomGuard.collisionDetected,
      roomGuard.reason,
      roomGuard.ceilingBreach,
      roomGuard.peakZMm
    );
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={!gizmoDragging}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.5}
      maxDistance={24}
      maxPolarAngle={Math.PI / 2 - 0.02}
      target={[0.8, 1.4, 0]}
    />
  );
};

export function App() {
  const [useCaseId, setUseCaseId] = useState<UseCaseId>('PICK_PLACE_6AX');
  const [requirements, setRequirements] = useState<SevenLayerRequirements>(
    USE_CASE_PRESETS.PICK_PLACE_6AX.requirements
  );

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

  // Wall painting canvas for Use Case B
  const paintCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paintedCellsRef = useRef<Set<string>>(new Set());
  const [paintTextureVersion, setPaintTextureVersion] = useState(0);
  const [areaCoatedM2, setAreaCoatedM2] = useState(0);
  const [filmUniformityPct, setFilmUniformityPct] = useState(94.5);
  const [sprayActive, setSprayActive] = useState(false);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, 0, 512, 256);
    }
    paintCanvasRef.current = canvas;
  }, []);

  const [massUnit, setMassUnit] = useState<MassUnit>('ton');
  const [maxJ2TorqueKnm, setMaxJ2TorqueKnm] = useState<number>(58);
  const [payloadPresetId, setPayloadPresetId] = useState<PayloadPresetId>('EV_BATTERY');
  const [eoatType, setEoatType] = useState<EoatType>('PARALLEL_CLAMP');
  const [stationA, setStationA] = useState<Vec3>(DEFAULT_STATION_A);
  const [stationB, setStationB] = useState<Vec3>(DEFAULT_STATION_B);

  const [showEnvelope, setShowEnvelope] = useState<boolean>(true);
  const [showSafetyFence, setShowSafetyFence] = useState<boolean>(true);
  const [showTrail, setShowTrail] = useState<boolean>(true);
  const [showAxes, setShowAxes] = useState<boolean>(true);
  const [deflectionCompEnabled, setDeflectionCompEnabled] = useState<boolean>(true);
  const [counterbalanceActive, setCounterbalanceActive] = useState<boolean>(true);
  const [gizmoDragging, setGizmoDragging] = useState<boolean>(false);

  const kinematicSpecs = useMemo(
    () => requirementsToKinematicSpecs(requirements),
    [requirements]
  );

  const bomItems = useMemo(
    () => generateBOM(requirements, useCaseId),
    [requirements, useCaseId]
  );

  const jointsRef = useRef<JointAnglesDeg>([...HOME_JOINTS]);
  const extAxesRef = useRef<ExternalAxes>({ j7: 2.0, j8: 0.5, j9: 0 });
  const cycleCtxRef = useRef<CycleSegmentContext>(createInitialCycleContext());

  const [jointsDeg, setJointsDeg] = useState<JointAnglesDeg>([...HOME_JOINTS]);
  const [extAxes, setExtAxes] = useState<ExternalAxes>({ j7: 2.0, j8: 0.5, j9: 0 });
  const [fk, setFk] = useState<FKResult>(() => computeFK(HOME_JOINTS, kinematicSpecs));
  const [worldTcp, setWorldTcp] = useState<Vec3>(() => computeFK(HOME_JOINTS, kinematicSpecs).tcp);
  const [dynamics, setDynamics] = useState<DynamicsTelemetry>(() =>
    computeDynamics(
      computeFK(HOME_JOINTS, kinematicSpecs),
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
      58,
      kinematicSpecs
    )
  );
  const [tcpSpeedMps, setTcpSpeedMps] = useState<number>(0);
  const [cycleCtx, setCycleCtx] = useState<CycleSegmentContext>(cycleCtxRef.current);
  const [nearSingularity, setNearSingularity] = useState<boolean>(false);
  const [limitHit, setLimitHit] = useState<boolean>(false);
  const [collisionDetected, setCollisionDetected] = useState<boolean>(false);
  const [collisionReason, setCollisionReason] = useState<string | null>(null);
  const [roomCollision, setRoomCollision] = useState<boolean>(false);
  const [roomCollisionReason, setRoomCollisionReason] = useState<string | null>(null);
  const [ceilingBreach, setCeilingBreach] = useState<boolean>(false);
  const [peakZMm, setPeakZMm] = useState<number>(0);
  const [trailPoints, setTrailPoints] = useState<TrailPoint[]>([]);
  const [oscilloscopeData, setOscilloscopeData] = useState<OscilloscopeSample[]>([]);
  const [ikTargetPos, setIkTargetPos] = useState<Vec3>(() => computeFK(HOME_JOINTS, kinematicSpecs).tcp);
  const [peakMetrics, setPeakMetrics] = useState({
    peakJ2TorqueKnm: 0,
    peakBaseMomentKnm: 0,
    peakDeflectionMm: 0,
  });

  const { estimatedCycleSec, estimatedJph } = useMemo(
    () =>
      useCaseId === 'PICK_PLACE_6AX'
        ? estimateCycleMetrics(stationA, stationB, speedOverridePct, kinematicSpecs)
        : {
            estimatedCycleSec: requirements.targetCycleSec / (speedOverridePct / 100),
            estimatedJph: Math.round(3600 / (requirements.targetCycleSec / (speedOverridePct / 100))),
          },
    [useCaseId, stationA, stationB, speedOverridePct, kinematicSpecs, requirements.targetCycleSec]
  );

  const handleUseCaseChange = (id: UseCaseId) => {
    setUseCaseId(id);
    const preset = USE_CASE_PRESETS[id];
    setRequirements({ ...preset.requirements });
    jointsRef.current = [...HOME_JOINTS];
    extAxesRef.current = { j7: 2.0, j8: id === 'ARCH_PAINT_8AX' ? 0.6 : 0, j9: 0 };
    cycleCtxRef.current = createInitialCycleContext();
    setTrailPoints([]);
    setPeakMetrics({ peakJ2TorqueKnm: 0, peakBaseMomentKnm: 0, peakDeflectionMm: 0 });
    paintedCellsRef.current.clear();
    if (paintCanvasRef.current) {
      const ctx = paintCanvasRef.current.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(0, 0, 512, 256);
      }
      setPaintTextureVersion((v) => v + 1);
    }
    setAreaCoatedM2(0);
    setMassUnit(id === 'PICK_PLACE_6AX' ? 'ton' : 'kg');
    setMaxJ2TorqueKnm(id === 'PICK_PLACE_6AX' ? 58 : 24);
    showToast(`Loaded ${preset.shortTitle}`);
  };

  const handleFrameSync = useCallback(
    (
      j: JointAnglesDeg,
      ext: ExternalAxes,
      f: FKResult,
      wTcp: Vec3,
      d: DynamicsTelemetry,
      spd: number,
      ctx: CycleSegmentContext,
      trailPt: TrailPoint | null,
      oscSample: OscilloscopeSample | null,
      driftMm: number,
      collided: boolean,
      collReason: string | null,
      roomColl: boolean,
      roomCollReason: string | null,
      ceilBreach: boolean,
      pZMm: number
    ) => {
      setJointsDeg([...j]);
      setExtAxes({ ...ext });
      setFk(f);
      setWorldTcp(wTcp);
      setDynamics(d);
      setTcpSpeedMps(spd);
      setCycleCtx({ ...ctx });
      setNearSingularity(Math.abs(j[4]) < 3.5);
      setEStopDriftMm(driftMm);
      setCollisionDetected(collided);
      setCollisionReason(collReason);
      setRoomCollision(roomColl);
      setRoomCollisionReason(roomCollReason);
      setCeilingBreach(ceilBreach);
      setPeakZMm(pZMm);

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

  const handlePaintTick = useCallback((area: number, unif: number, active: boolean) => {
    setAreaCoatedM2(area);
    setFilmUniformityPct(unif);
    setSprayActive(active);
    if (active) setPaintTextureVersion((v) => (v + 1) % 10000);
  }, []);

  const handleSelectPreset = (id: PayloadPresetId) => {
    const preset = PAYLOAD_PRESETS[id];
    setPayloadPresetId(id);
    setRequirements((r) => ({ ...r, payloadKg: preset.massKg, cogOffsetMm: preset.cogOffsetMm }));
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
    if (clamped.limitHit) showToast(`J${idx + 1} Limit Reached`);
    setIkTargetPos(computeFK(clamped.joints, kinematicSpecs).tcp);
  };

  const handleDiscreteExtStep = (axis: 'j7' | 'j8' | 'j9', delta: number) => {
    if (eStopActive) return;
    if (mode !== 'TEACH') handleModeChange('TEACH');
    const ext = { ...extAxesRef.current };
    if (axis === 'j7') ext.j7 = Math.max(0, Math.min(requirements.j7TravelMm / 1000, ext.j7 + delta));
    else if (axis === 'j8') {
      const maxJ8 = useCaseId === 'ARCH_PAINT_8AX' ? requirements.j8TravelMm / 1000 : 90;
      ext.j8 = Math.max(useCaseId === 'STRUCT_FAB_9AX' ? -90 : 0, Math.min(maxJ8, ext.j8 + delta));
    } else ext.j9 = Math.max(-360, Math.min(360, ext.j9 + delta));
    extAxesRef.current = ext;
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
    if (axis === 'x' || axis === 'y' || axis === 'z') targetPos[axis] += delta;
    else targetRpy[axis] += delta;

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
    const loc = cycleCtxRef.current.payloadLocation;
    if ((loc === 'STATION_A' && distA <= 0.25) || (loc === 'STATION_B' && distB <= 0.25)) {
      cycleCtxRef.current.payloadAttached = true;
      cycleCtxRef.current.payloadLocation = 'TCP';
      showToast('Payload Latched to EOAT');
    } else {
      showToast('Gripper Closed');
    }
  };

  const handleManualRelease = () => {
    if (eStopActive) return;
    if (mode !== 'TEACH') handleModeChange('TEACH');
    cycleCtxRef.current.gripperOpenRatio = 1.0;
    if (cycleCtxRef.current.payloadAttached) {
      const curTcp = computeFK(jointsRef.current, kinematicSpecs).tcp;
      cycleCtxRef.current.payloadAttached = false;
      cycleCtxRef.current.payloadLocation = 'CUSTOM';
      cycleCtxRef.current.customDropPos = { ...curTcp };
      showToast('Workpiece Released');
    }
  };

  const handleRecordWaypoint = (target: 'A' | 'B') => {
    const curTcp = computeFK(jointsRef.current, kinematicSpecs).tcp;
    if (target === 'A') {
      setStationA({ ...curTcp });
      showToast(`Recorded Pick: (${curTcp.x.toFixed(2)}, ${curTcp.y.toFixed(2)}, ${curTcp.z.toFixed(2)})`);
    } else {
      setStationB({ ...curTcp });
      showToast(`Recorded Place: (${curTcp.x.toFixed(2)}, ${curTcp.y.toFixed(2)}, ${curTcp.z.toFixed(2)})`);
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
    if (useCaseId === 'PICK_PLACE_6AX') {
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
    }
  };

  const handleReset = () => {
    setEStopActive(false);
    setEStopDriftMm(0);
    setIsPlaying(false);
    activeJogRef.current = null;
    setCollisionDetected(false);
    setCollisionReason(null);
    jointsRef.current = [...HOME_JOINTS];
    extAxesRef.current = { j7: 2.0, j8: useCaseId === 'ARCH_PAINT_8AX' ? 0.6 : 0, j9: 0 };
    cycleCtxRef.current = createInitialCycleContext();
    setTrailPoints([]);
    setLimitHit(false);
    setNearSingularity(false);
    setIkTargetPos(computeFK(HOME_JOINTS, kinematicSpecs).tcp);
    setPeakMetrics({ peakJ2TorqueKnm: 0, peakBaseMomentKnm: 0, peakDeflectionMm: 0 });
  };

  const handleExportPdf = () => {
    exportEngineeringPdf(requirements, useCaseId, bomItems, {
      peakJ2TorqueKnm: peakMetrics.peakJ2TorqueKnm,
      peakBaseMomentKnm: peakMetrics.peakBaseMomentKnm,
      foundationFzKn: dynamics.foundationVerticalForceKn,
      estimatedCycleSec,
      estimatedJph,
      eStopDriftMm,
      areaCoatedM2,
      filmUniformityPct,
      roomCollision,
    });
    showToast('Exported Engineering Spec & BOM PDF');
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#F4F6F9]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [8.6, 5.8, 7.2], fov: 44, near: 0.1, far: 100 }}
      >
        <color attach="background" args={['#F4F6F9']} />
        <fog attach="fog" args={['#F4F6F9', 20, 48]} />

        <ambientLight intensity={0.65} />
        <hemisphereLight args={['#FFFFFF', '#CBD5E1', 0.6]} />
        <directionalLight
          position={[9, 14, 8]}
          intensity={1.35}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={36}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-7, 6, -6]} intensity={0.45} color="#E0F2FE" />

        <group rotation={[-Math.PI / 2, 0, 0]}>
          <RobotScene
            useCaseId={useCaseId}
            specs={kinematicSpecs}
            jointsDeg={jointsDeg}
            extAxes={extAxes}
            roomLengthMm={requirements.roomLengthMm}
            roomWidthMm={requirements.roomWidthMm}
            ceilingHeightMm={requirements.ceilingHeightMm}
            roomCollision={roomCollision}
            ceilingBreach={ceilingBreach}
            paintCanvasRef={paintCanvasRef}
            paintTextureVersion={paintTextureVersion}
            sprayActive={sprayActive}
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
          useCaseId={useCaseId}
          requirements={requirements}
          mode={mode}
          isPlaying={isPlaying}
          eStopActive={eStopActive}
          speedOverridePct={speedOverridePct}
          manualJogSpeedPct={manualJogSpeedPct}
          activeJogRef={activeJogRef}
          kinematicSpecs={kinematicSpecs}
          maxJ2TorqueKnm={maxJ2TorqueKnm}
          stationA={stationA}
          stationB={stationB}
          deflectionCompEnabled={deflectionCompEnabled}
          counterbalanceActive={counterbalanceActive}
          cameraPreset={cameraPreset}
          gizmoDragging={gizmoDragging}
          jointsRef={jointsRef}
          extAxesRef={extAxesRef}
          cycleCtxRef={cycleCtxRef}
          paintCanvasRef={paintCanvasRef}
          paintedCellsRef={paintedCellsRef}
          onPaintTick={handlePaintTick}
          onReachLimitToast={showToast}
          onFrameSync={handleFrameSync}
        />
      </Canvas>

      <ClientStudioHUD
        useCaseId={useCaseId}
        onUseCaseChange={handleUseCaseChange}
        requirements={requirements}
        onUpdateRequirements={(patch) => setRequirements((r) => ({ ...r, ...patch }))}
        bomItems={bomItems}
        onExportPdf={handleExportPdf}
        areaCoatedM2={areaCoatedM2}
        filmUniformityPct={filmUniformityPct}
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
        onDiscreteExtStep={handleDiscreteExtStep}
        onDiscreteCartesianStep={handleDiscreteCartesianStep}
        onManualGrip={handleManualGrip}
        onManualRelease={handleManualRelease}
        onRecordWaypoint={handleRecordWaypoint}
        pendantToast={pendantToast}
        jointsDeg={jointsDeg}
        extAxes={extAxes}
        fk={fk}
        worldTcp={worldTcp}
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
        roomCollision={roomCollision}
        roomCollisionReason={roomCollisionReason}
        ceilingBreach={ceilingBreach}
        peakZMm={peakZMm}
        kinematicSpecs={kinematicSpecs}
        massUnit={massUnit}
        onMassUnitChange={setMassUnit}
        maxJ2TorqueKnm={maxJ2TorqueKnm}
        onMaxJ2TorqueChange={setMaxJ2TorqueKnm}
        payloadPresetId={payloadPresetId}
        onSelectPreset={handleSelectPreset}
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
        peakMetrics={peakMetrics}
        oscilloscopeData={oscilloscopeData}
      />
    </div>
  );
}

export default App;
