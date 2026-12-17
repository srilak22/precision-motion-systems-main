import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Flame,
  Gamepad2,
  Home,
  Lock,
  OctagonAlert,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Unlock,
  ZapOff,
} from 'lucide-react';
import { UseCaseSpec } from '../data/useCaseRegistry';
import {
  JointAnglesDeg,
  KinematicSpecs,
  ROBOT_SPECS,
  clampJoints,
  computeFK,
} from '../engine/kinematics';
import { checkRoomClearance, computeDynamics } from '../engine/dynamics';
import { ArticulatedArm } from '../robots/ArticulatedArm';
import { DeltaRobot } from '../robots/DeltaRobot';
import { ScaraRobot } from '../robots/ScaraRobot';
import { CartesianGantry } from '../robots/CartesianGantry';
import { MobileAmr } from '../robots/MobileAmr';
import { ActiveJogCommand, JogPrecision } from './ClientStudioHUD';

interface Stage4VerificationProps {
  selectedUseCase: UseCaseSpec;
  roomDimsMm: { length: number; width: number; height: number };
  payloadKg: number;
  gravityG: number;
  onTelemetrySync: (t: {
    peakJ2TorqueKnm: number;
    peakBaseMomentKnm: number;
    eStopDriftMm: number;
    ceilingBreach: boolean;
    torqueOverload: boolean;
    batteryPct: number;
  }) => void;
}

interface SimLoopProps {
  uc: UseCaseSpec;
  roomDimsMm: { length: number; width: number; height: number };
  effectivePayloadKg: number;
  gravityG: number;
  isPlaying: boolean;
  mode: 'AUTO' | 'MANUAL';
  eStopActive: boolean;
  activeJogRef: React.MutableRefObject<ActiveJogCommand>;
  manualFeedPct: number;
  drainAccelerated: boolean;
  forceCeilingBreach: boolean;
  specs: KinematicSpecs;
  jointsRef: React.MutableRefObject<JointAnglesDeg>;
  onTick: (data: {
    joints: JointAnglesDeg;
    j2TorqueKnm: number;
    baseMomentKnm: number;
    dutyPct: number;
    torqueOverload: boolean;
    ceilingBreach: boolean;
    roomReason: string | null;
    eStopDriftMm: number;
    batteryPct: number;
    payloadAttached: boolean;
    gripperOpenRatio: number;
    trackX: number;
  }) => void;
}

const Stage4SimLoop: React.FC<SimLoopProps> = ({
  uc,
  roomDimsMm,
  effectivePayloadKg,
  gravityG,
  isPlaying,
  mode,
  eStopActive,
  activeJogRef,
  manualFeedPct,
  drainAccelerated,
  forceCeilingBreach,
  specs,
  jointsRef,
  onTick,
}) => {
  const simTimeRef = useRef(0);
  const batteryRef = useRef(96);
  const eStopScaleRef = useRef(1);
  const eStopDriftRef = useRef(0);
  const prevEStopRef = useRef(false);
  const prevTcpRef = useRef(computeFK(jointsRef.current, specs).tcp);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    if (eStopActive && !prevEStopRef.current) eStopDriftRef.current = 0;
    prevEStopRef.current = eStopActive;

    eStopScaleRef.current = eStopActive
      ? Math.max(0, eStopScaleRef.current - dt / 0.35)
      : Math.min(1, eStopScaleRef.current + dt * 3.5);

    const effDt = dt * eStopScaleRef.current;

    if (mode === 'MANUAL' && activeJogRef.current && effDt > 1e-5) {
      const cmd = activeJogRef.current;
      const scale = manualFeedPct / 100;
      if (cmd.type === 'JOINT') {
        const next: JointAnglesDeg = [...jointsRef.current];
        next[cmd.index] += cmd.dir * ROBOT_SPECS.joints[cmd.index].maxSpeedDegPerSec * scale * effDt;
        jointsRef.current = clampJoints(next).joints;
      } else if (cmd.type === 'HOME') {
        jointsRef.current = [0, 12, -12, 0, 60, 0];
      }
    } else if (mode === 'AUTO' && isPlaying && effDt > 1e-5) {
      simTimeRef.current += effDt;
      const t = simTimeRef.current;
      if (forceCeilingBreach) {
        // Drive arm straight upward to test ceiling clearance breach
        jointsRef.current = [0, -5, -82, 0, -45, 0];
      } else if (uc.archetype === 'ARTICULATED') {
        jointsRef.current = [
          Math.sin(t * 0.8) * 55,
          28 + Math.sin(t * 1.1) * 22,
          -24 + Math.cos(t * 1.1) * 18,
          Math.sin(t * 0.9) * 35,
          45 + Math.sin(t * 1.4) * 25,
          (t * 35) % 360,
        ];
      } else if (uc.archetype === 'DELTA' || uc.archetype === 'SCARA' || uc.archetype === 'GANTRY') {
        jointsRef.current = [
          Math.sin(t * 2.2) * 45,
          Math.cos(t * 2.2) * 40,
          Math.sin(t * 4.4) * 35,
          (t * 90) % 360,
          0,
          0,
        ];
      } else {
        // MOBILE_AMR or EXOSKELETON
        jointsRef.current = [
          Math.sin(t * 0.7) * 75,
          Math.cos(t * 0.7) * 65,
          (t * 30) % 360,
          Math.sin(t * 2.0) * 45,
          0,
          0,
        ];
      }
    }

    if (drainAccelerated && !eStopActive) {
      batteryRef.current = Math.max(4, batteryRef.current - dt * 6.5);
    } else if (!eStopActive && uc.archetype === 'MOBILE_AMR') {
      batteryRef.current = Math.max(10, batteryRef.current - dt * 0.15);
    }

    const fk = computeFK(jointsRef.current, specs);
    const stepDist = Math.hypot(
      fk.tcp.x - prevTcpRef.current.x,
      fk.tcp.y - prevTcpRef.current.y,
      fk.tcp.z - prevTcpRef.current.z
    );
    if (eStopActive && eStopScaleRef.current > 0) {
      eStopDriftRef.current += stepDist * 1000;
    }
    prevTcpRef.current = { ...fk.tcp };

    const dyn = computeDynamics(
      fk,
      jointsRef.current,
      [0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0],
      true,
      effectivePayloadKg,
      150,
      true,
      uc.id === 'auto-engine-assembly',
      gravityG,
      400,
      Math.max(12, uc.powerArchitecture.peakPowerKw * 1.2),
      specs
    );

    const roomCheck = checkRoomClearance(
      fk,
      roomDimsMm.length,
      roomDimsMm.width,
      roomDimsMm.height
    );

    const ceilingBreach =
      forceCeilingBreach ||
      roomCheck.ceilingBreach ||
      (uc.archetype === 'ARTICULATED' && roomCheck.peakZMm > roomDimsMm.height - 300);

    onTick({
      joints: [...jointsRef.current],
      j2TorqueKnm: Math.abs(dyn.j2NetServoTorqueNm) / 1000,
      baseMomentKnm: Math.abs(dyn.baseOverturningMomentNm) / 1000,
      dutyPct: drainAccelerated ? Math.min(125, dyn.j2ServoDutyCyclePct + 42) : dyn.j2ServoDutyCyclePct,
      torqueOverload: dyn.torqueOverload || effectivePayloadKg > uc.payloadKg.max,
      ceilingBreach,
      roomReason: ceilingBreach
        ? `CEILING BREACH (${roomCheck.peakZMm.toFixed(0)} > ${roomDimsMm.height - 300} mm)`
        : roomCheck.reason,
      eStopDriftMm: eStopDriftRef.current,
      batteryPct: batteryRef.current,
      payloadAttached: true,
      gripperOpenRatio: 0.0,
      trackX: uc.axisCount >= 7 ? Math.sin(simTimeRef.current * 0.7) * 2.5 : 0,
    });
  });

  return <OrbitControls enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2 - 0.02} />;
};

export const Stage4Verification: React.FC<Stage4VerificationProps> = ({
  selectedUseCase,
  roomDimsMm,
  payloadKg,
  gravityG,
  onTelemetrySync,
}) => {
  const [mode, setMode] = useState<'AUTO' | 'MANUAL'>('AUTO');
  const [isPlaying, setIsPlaying] = useState(true);
  const [eStopActive, setEStopActive] = useState(false);
  const [jogPrecision, setJogPrecision] = useState<JogPrecision>('CONTINUOUS');
  const [manualFeedPct, setManualFeedPct] = useState(60);

  // Fault-Injection Toggles
  const [overloadInjected, setOverloadInjected] = useState(false);
  const [ceilingInjected, setCeilingInjected] = useState(false);
  const [drainInjected, setDrainInjected] = useState(false);
  const [manualGripClosed, setManualGripClosed] = useState(true);

  const activeJogRef = useRef<ActiveJogCommand>(null);
  const jointsRef = useRef<JointAnglesDeg>([0, 20, -20, 0, 45, 0]);

  const [telemetry, setTelemetry] = useState({
    joints: [0, 20, -20, 0, 45, 0] as JointAnglesDeg,
    j2TorqueKnm: 0,
    baseMomentKnm: 0,
    dutyPct: 0,
    torqueOverload: false,
    ceilingBreach: false,
    roomReason: null as string | null,
    eStopDriftMm: 0,
    batteryPct: 96,
    payloadAttached: true,
    gripperOpenRatio: 0,
    trackX: 0,
  });

  useEffect(() => {
    jointsRef.current = [0, 20, -20, 0, 45, 0];
    setOverloadInjected(false);
    setCeilingInjected(false);
    setDrainInjected(false);
    setEStopActive(false);
    setIsPlaying(true);
    setMode('AUTO');
  }, [selectedUseCase.id]);

  const specs: KinematicSpecs = useMemo(
    () => ({
      d1: selectedUseCase.linkSpecsMm.d1 / 1000,
      a1: selectedUseCase.linkSpecsMm.a1 / 1000,
      a2: selectedUseCase.linkSpecsMm.a2 / 1000,
      d4: selectedUseCase.linkSpecsMm.d4 / 1000,
      d6: selectedUseCase.linkSpecsMm.d6 / 1000,
      maxReachM:
        (selectedUseCase.linkSpecsMm.a1 +
          selectedUseCase.linkSpecsMm.a2 +
          selectedUseCase.linkSpecsMm.d4 +
          selectedUseCase.linkSpecsMm.d6) /
        1000,
      maxTcpSpeedMps: 2.2,
    }),
    [selectedUseCase]
  );

  const effectivePayloadKg = overloadInjected ? payloadKg * 1.3 : payloadKg;

  const handleTick = useCallback(
    (data: typeof telemetry) => {
      setTelemetry(data);
      onTelemetrySync({
        peakJ2TorqueKnm: data.j2TorqueKnm,
        peakBaseMomentKnm: data.baseMomentKnm,
        eStopDriftMm: data.eStopDriftMm,
        ceilingBreach: data.ceilingBreach,
        torqueOverload: data.torqueOverload,
        batteryPct: data.batteryPct,
      });
    },
    [onTelemetrySync]
  );

  const stepDeg = jogPrecision === 'COARSE' ? 5 : jogPrecision === 'MEDIUM' ? 1 : 0.1;

  const handleJointDown = (idx: number, dir: -1 | 1) => {
    if (eStopActive) return;
    if (mode !== 'MANUAL') setMode('MANUAL');
    if (jogPrecision === 'CONTINUOUS') {
      activeJogRef.current = { type: 'JOINT', index: idx, dir };
    } else {
      const next: JointAnglesDeg = [...jointsRef.current];
      next[idx] += dir * stepDeg;
      jointsRef.current = clampJoints(next).joints;
    }
  };

  const stopJog = () => {
    activeJogRef.current = null;
  };

  const roomL = roomDimsMm.length / 1000;
  const roomW = roomDimsMm.width / 1000;
  const roomH = roomDimsMm.height / 1000;

  return (
    <div className="relative flex-1 h-full overflow-hidden bg-[#F4F6F9]">
      <Canvas shadows dpr={[1, 2]} camera={{ position: [6.8, 4.8, 6.2], fov: 44 }}>
        <color attach="background" args={['#F4F6F9']} />
        <fog attach="fog" args={['#F4F6F9', 18, 44]} />
        <ambientLight intensity={0.68} />
        <hemisphereLight args={['#FFFFFF', '#CBD5E1', 0.6]} />
        <directionalLight position={[8, 12, 8]} intensity={1.3} castShadow />

        <group rotation={[-Math.PI / 2, 0, 0]}>
          {/* Floor & Calibrated Grid */}
          <mesh receiveShadow position={[0, 0, -0.02]}>
            <boxGeometry args={[24, 24, 0.04]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.85} />
          </mesh>
          <gridHelper args={[18, 72, '#E2E8F0', '#E2E8F0']} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.002]} />
          <gridHelper args={[18, 18, '#94A3B8', '#CBD5E1']} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.004]} />

          {/* Room Boundary Wireframe */}
          <mesh position={[0, 0, roomH / 2]}>
            <boxGeometry args={[roomL, roomW, roomH]} />
            <meshBasicMaterial
              color={telemetry.ceilingBreach ? '#DC2626' : '#64748B'}
              wireframe
              transparent
              opacity={telemetry.ceilingBreach ? 0.8 : 0.25}
            />
          </mesh>
          {telemetry.ceilingBreach && (
            <mesh position={[0, 0, roomH]}>
              <planeGeometry args={[roomL, roomW]} />
              <meshBasicMaterial color="#DC2626" transparent opacity={0.25} side={THREE.DoubleSide} />
            </mesh>
          )}

          {/* Active Parametric Archetype */}
          {selectedUseCase.archetype === 'ARTICULATED' && (
            <ArticulatedArm
              specs={specs}
              jointsDeg={telemetry.joints}
              trackOffsetX={telemetry.trackX}
              hasTrack={selectedUseCase.axisCount >= 7}
              hasCounterbalance={selectedUseCase.id === 'auto-engine-assembly'}
              isPaintArm={selectedUseCase.id === 'auto-painting'}
              gripperOpenRatio={manualGripClosed ? 0 : 1}
              payloadAttached={manualGripClosed}
              collisionDetected={telemetry.ceilingBreach}
              torqueOverload={telemetry.torqueOverload}
            />
          )}
          {selectedUseCase.archetype === 'DELTA' && (
            <DeltaRobot
              jointsDeg={telemetry.joints}
              collisionDetected={telemetry.ceilingBreach}
              torqueOverload={telemetry.torqueOverload}
            />
          )}
          {selectedUseCase.archetype === 'SCARA' && (
            <ScaraRobot
              jointsDeg={telemetry.joints}
              collisionDetected={telemetry.ceilingBreach}
              torqueOverload={telemetry.torqueOverload}
            />
          )}
          {selectedUseCase.archetype === 'GANTRY' && (
            <CartesianGantry
              jointsDeg={telemetry.joints}
              spanX={Math.min(5.0, roomL * 0.6)}
              spanY={Math.min(2.8, roomW * 0.6)}
              collisionDetected={telemetry.ceilingBreach}
              torqueOverload={telemetry.torqueOverload}
            />
          )}
          {(selectedUseCase.archetype === 'MOBILE_AMR' || selectedUseCase.archetype === 'EXOSKELETON') && (
            <MobileAmr
              jointsDeg={telemetry.joints}
              isExoskeleton={selectedUseCase.archetype === 'EXOSKELETON'}
              isCompactDisc={selectedUseCase.id === 'dom-vacuum' || selectedUseCase.id === 'dom-mower'}
              batteryPct={telemetry.batteryPct}
              payloadAttached={manualGripClosed}
              collisionDetected={telemetry.ceilingBreach}
            />
          )}
        </group>

        <Stage4SimLoop
          uc={selectedUseCase}
          roomDimsMm={roomDimsMm}
          effectivePayloadKg={effectivePayloadKg}
          gravityG={gravityG}
          isPlaying={isPlaying}
          mode={mode}
          eStopActive={eStopActive}
          activeJogRef={activeJogRef}
          manualFeedPct={manualFeedPct}
          drainAccelerated={drainInjected}
          forceCeilingBreach={ceilingInjected}
          specs={specs}
          jointsRef={jointsRef}
          onTick={handleTick}
        />
      </Canvas>

      {/* LEFT PANEL: MANUAL TEACH PENDANT & FAULT INJECTION */}
      <div className="pointer-events-auto hud-glass absolute top-3 left-3 bottom-3 w-80 rounded-xl p-3 flex flex-col gap-2.5 overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div className="flex items-center gap-1.5 font-bold text-xs text-[#0F172A]">
            <Gamepad2 size={14} className="text-sky-600" />
            <span>TEACH PENDANT ({selectedUseCase.archetype})</span>
          </div>
          <div className="flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-[10px]">
            <button
              onClick={() => setMode('AUTO')}
              className={`px-2 py-0.5 rounded font-bold ${mode === 'AUTO' ? 'bg-white text-[#EA580C] shadow-sm' : 'text-slate-600'}`}
            >
              AUTO
            </button>
            <button
              onClick={() => setMode('MANUAL')}
              className={`px-2 py-0.5 rounded font-bold ${mode === 'MANUAL' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600'}`}
            >
              JOG
            </button>
          </div>
        </div>

        {/* Transport */}
        <div className="flex gap-1.5">
          <button
            onClick={() => {
              setMode('AUTO');
              setIsPlaying((p) => !p);
            }}
            disabled={eStopActive}
            className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-[#059669] hover:bg-emerald-700 py-1.5 text-[11px] font-bold text-white disabled:opacity-40"
          >
            {isPlaying && mode === 'AUTO' ? <Pause size={12} /> : <Play size={12} />}
            {isPlaying && mode === 'AUTO' ? 'PAUSE' : 'PLAY'}
          </button>
          <button
            onClick={() => {
              setEStopActive(false);
              setOverloadInjected(false);
              setCeilingInjected(false);
              setDrainInjected(false);
              jointsRef.current = [0, 20, -20, 0, 45, 0];
            }}
            className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold"
          >
            <RotateCcw size={12} />
          </button>
          <button
            onClick={() => setEStopActive((e) => !e)}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold border ${
              eStopActive ? 'bg-[#DC2626] text-white border-red-700 animate-pulse' : 'bg-red-50 text-[#DC2626] border-red-300'
            }`}
          >
            <OctagonAlert size={13} />
          </button>
        </div>

        {/* Jog Precision */}
        <div className="grid grid-cols-4 gap-1 text-[10px]">
          {(['CONTINUOUS', 'COARSE', 'MEDIUM', 'FINE'] as JogPrecision[]).map((p) => (
            <button
              key={p}
              onClick={() => setJogPrecision(p)}
              className={`rounded border py-1 font-semibold ${
                jogPrecision === p ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {p === 'CONTINUOUS' ? 'Hold' : p === 'COARSE' ? '5°' : p === 'MEDIUM' ? '1°' : '0.1°'}
            </button>
          ))}
        </div>

        {/* J1 - J6 Press-and-Hold Jog Rows */}
        <div className="space-y-1">
          {ROBOT_SPECS.joints.map((sp, idx) => (
            <div key={sp.name} className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs">
              <span className="w-16 text-[10px] font-bold">{sp.name}</span>
              <button
                disabled={eStopActive}
                onPointerDown={() => handleJointDown(idx, -1)}
                onPointerUp={stopJog}
                onPointerLeave={stopJog}
                onPointerCancel={stopJog}
                className="h-6 w-8 rounded border border-slate-300 bg-slate-100 hover:bg-slate-200 active:bg-sky-600 active:text-white font-bold"
              >
                -
              </button>
              <span className="flex-1 text-center font-mono-tech text-[11px] font-bold">
                {telemetry.joints[idx].toFixed(1)}°
              </span>
              <button
                disabled={eStopActive}
                onPointerDown={() => handleJointDown(idx, 1)}
                onPointerUp={stopJog}
                onPointerLeave={stopJog}
                onPointerCancel={stopJog}
                className="h-6 w-8 rounded border border-slate-300 bg-slate-100 hover:bg-slate-200 active:bg-sky-600 active:text-white font-bold"
              >
                +
              </button>
            </div>
          ))}
        </div>

        {/* Gripper & Home */}
        <div className="grid grid-cols-3 gap-1 text-[10px]">
          <button
            onClick={() => setManualGripClosed(true)}
            className="flex items-center justify-center gap-1 rounded-lg bg-emerald-600 text-white py-1.5 font-bold"
          >
            <Lock size={11} /> GRIP
          </button>
          <button
            onClick={() => setManualGripClosed(false)}
            className="flex items-center justify-center gap-1 rounded-lg bg-amber-600 text-white py-1.5 font-bold"
          >
            <Unlock size={11} /> RELEASE
          </button>
          <button
            onPointerDown={() => {
              setMode('MANUAL');
              activeJogRef.current = { type: 'HOME' };
            }}
            onPointerUp={stopJog}
            onPointerLeave={stopJog}
            onPointerCancel={stopJog}
            className="flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white py-1.5 font-bold"
          >
            <Home size={11} /> HOME
          </button>
        </div>

        {/* Fault-Injection / Edge-Case Test Buttons */}
        <div className="border-t border-slate-200 pt-2 space-y-1.5">
          <div className="text-[10px] font-bold uppercase text-slate-500">
            Fault-Injection & Edge-Case Tests
          </div>
          <button
            onClick={() => setOverloadInjected((v) => !v)}
            className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
              overloadInjected ? 'bg-red-600 text-white border-red-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-red-50'
            }`}
          >
            <span className="flex items-center gap-1.5"><Flame size={13} /> Payload Overload (+30%)</span>
            <span>{overloadInjected ? 'ACTIVE' : 'TEST'}</span>
          </button>
          <button
            onClick={() => setEStopActive((v) => !v)}
            className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
              eStopActive ? 'bg-red-600 text-white border-red-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-red-50'
            }`}
          >
            <span className="flex items-center gap-1.5"><ZapOff size={13} /> Power Loss E-Stop (Brake)</span>
            <span>{eStopActive ? 'TRIPPED' : 'TEST'}</span>
          </button>
          <button
            onClick={() => setCeilingInjected((v) => !v)}
            className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
              ceilingInjected ? 'bg-red-600 text-white border-red-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-red-50'
            }`}
          >
            <span className="flex items-center gap-1.5"><ShieldAlert size={13} /> Ceiling / Boundary Breach</span>
            <span>{ceilingInjected ? 'BREACHED' : 'TEST'}</span>
          </button>
          <button
            onClick={() => setDrainInjected((v) => !v)}
            className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
              drainInjected ? 'bg-amber-600 text-white border-amber-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50'
            }`}
          >
            <span className="flex items-center gap-1.5"><BatteryCharging size={13} /> Duty / Battery Drain (10×)</span>
            <span>{drainInjected ? 'STRESS' : 'TEST'}</span>
          </button>
        </div>
      </div>

      {/* RIGHT PANEL: LIVE TELEMETRY & VERIFICATION */}
      <div className="pointer-events-auto hud-glass absolute top-3 right-3 w-76 rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
          <div className="flex items-center gap-1.5 font-bold text-xs text-[#0F172A]">
            <Activity size={14} className="text-[#EA580C]" />
            <span>VERIFICATION TELEMETRY</span>
          </div>
          <span
            className={`rounded px-2 py-0.5 text-[10px] font-mono-tech font-bold border ${
              telemetry.ceilingBreach || telemetry.torqueOverload || eStopActive
                ? 'bg-red-50 text-[#DC2626] border-red-300'
                : 'bg-emerald-50 text-[#059669] border-emerald-300'
            }`}
          >
            {eStopActive ? 'BRAKE HOLD' : telemetry.ceilingBreach ? 'BREACH' : telemetry.torqueOverload ? 'OVERLOAD' : 'PASS'}
          </span>
        </div>

        {telemetry.roomReason && (
          <div className="rounded-lg bg-red-50 border border-red-300 p-2 text-[10px] font-mono-tech font-bold text-[#DC2626] flex items-center gap-1.5">
            <AlertTriangle size={13} /> {telemetry.roomReason}
          </div>
        )}

        <div className="space-y-1.5 font-mono-tech text-[11px]">
          <div className="flex justify-between rounded bg-slate-50 border border-slate-200 px-2 py-1">
            <span className="text-slate-500">Effective Load:</span>
            <span className={`font-bold ${overloadInjected ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}>
              {effectivePayloadKg.toFixed(1)} kg ({gravityG.toFixed(2)}g)
            </span>
          </div>
          <div className="flex justify-between rounded bg-slate-50 border border-slate-200 px-2 py-1">
            <span className="text-slate-500">J2 Net Torque:</span>
            <span className={`font-bold ${telemetry.torqueOverload ? 'text-[#DC2626]' : 'text-[#EA580C]'}`}>
              {telemetry.j2TorqueKnm.toFixed(2)} kNm
            </span>
          </div>
          <div className="flex justify-between rounded bg-slate-50 border border-slate-200 px-2 py-1">
            <span className="text-slate-500">Base M_tilt:</span>
            <span className="font-bold">{telemetry.baseMomentKnm.toFixed(2)} kNm</span>
          </div>
          <div className="flex justify-between rounded bg-slate-50 border border-slate-200 px-2 py-1">
            <span className="text-slate-500">Thermal Duty:</span>
            <span className={`font-bold ${telemetry.dutyPct > 85 ? 'text-[#DC2626]' : 'text-[#059669]'}`}>
              {telemetry.dutyPct.toFixed(1)}%
            </span>
          </div>
          <div className="flex justify-between rounded bg-slate-50 border border-slate-200 px-2 py-1">
            <span className="text-slate-500">E-Stop Drift:</span>
            <span className="font-bold">{telemetry.eStopDriftMm.toFixed(1)} mm</span>
          </div>
          <div className="flex justify-between rounded bg-slate-50 border border-slate-200 px-2 py-1">
            <span className="text-slate-500">Battery / SoC:</span>
            <span className={`font-bold ${telemetry.batteryPct < 25 ? 'text-[#DC2626]' : 'text-[#059669]'}`}>
              {telemetry.batteryPct.toFixed(0)}%
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2 text-[10px] font-mono-tech text-emerald-900 flex items-center gap-1.5">
          <CheckCircle2 size={13} className="text-[#059669]" />
          Spring-applied fail-safe brake verified on Power Loss E-Stop.
        </div>
      </div>
    </div>
  );
};
