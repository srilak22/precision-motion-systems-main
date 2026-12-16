import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  Compass,
  Download,
  Eye,
  Gauge,
  Gamepad2,
  Home,
  Lock,
  Maximize2,
  Minimize2,
  OctagonAlert,
  Package,
  Pause,
  Play,
  RotateCcw,
  Save,
  Settings2,
  ShieldAlert,
  StepForward,
  Unlock,
  Wrench,
} from 'lucide-react';
import {
  FKResult,
  JointAnglesDeg,
  KinematicSpecs,
  ROBOT_SPECS,
  Vec3,
} from '../engine/kinematics';
import { DynamicsTelemetry } from '../engine/dynamics';
import {
  EOAT_LABELS,
  EoatType,
  MassUnit,
  PAYLOAD_PRESETS,
  PayloadPresetId,
  PickPlaceState,
  formatMassDisplay,
  kgToDisplayUnit,
  massToKg,
} from '../engine/workcellConfig';

export type CameraPreset = 'ISO' | 'SIDE' | 'TOP' | 'WRIST' | 'FREE';
export type JogPrecision = 'CONTINUOUS' | 'COARSE' | 'MEDIUM' | 'FINE';

export type ActiveJogCommand =
  | { type: 'JOINT'; index: number; dir: -1 | 1 }
  | { type: 'CARTESIAN'; axis: 'x' | 'y' | 'z' | 'roll' | 'pitch' | 'yaw'; dir: -1 | 1 }
  | { type: 'HOME' }
  | null;

export interface OscilloscopeSample {
  t: number;
  torqueKnm: number;
  speedMps: number;
}

interface ClientStudioHUDProps {
  mode: 'AUTO' | 'TEACH';
  onModeChange: (m: 'AUTO' | 'TEACH') => void;
  isPlaying: boolean;
  onPlayPause: () => void;
  onStep: () => void;
  onReset: () => void;
  eStopActive: boolean;
  eStopDriftMm: number;
  onToggleEStop: () => void;
  speedOverridePct: number;
  onSpeedOverrideChange: (v: number) => void;
  // Manual Teach Pendant
  jogPrecision: JogPrecision;
  onJogPrecisionChange: (p: JogPrecision) => void;
  manualJogSpeedPct: number;
  onManualJogSpeedChange: (v: number) => void;
  onSetActiveJog: (cmd: ActiveJogCommand) => void;
  onDiscreteJointStep: (idx: number, deltaDeg: number) => void;
  onDiscreteCartesianStep: (
    axis: 'x' | 'y' | 'z' | 'roll' | 'pitch' | 'yaw',
    delta: number
  ) => void;
  onManualGrip: () => void;
  onManualRelease: () => void;
  onRecordWaypoint: (target: 'A' | 'B') => void;
  pendantToast: string | null;
  // Robot State & Telemetry
  jointsDeg: JointAnglesDeg;
  fk: FKResult;
  dynamics: DynamicsTelemetry;
  tcpSpeedMps: number;
  cycleState: PickPlaceState;
  cycleTimeSec: number;
  estimatedCycleSec: number;
  estimatedJph: number;
  completedCycles: number;
  nearSingularity: boolean;
  limitHit: boolean;
  collisionDetected: boolean;
  collisionReason: string | null;
  // Custom Spec & Client Validation Config
  kinematicSpecs: KinematicSpecs;
  onApplyKinematicSpecs: (specs: KinematicSpecs) => void;
  massUnit: MassUnit;
  onMassUnitChange: (u: MassUnit) => void;
  gravityG: number;
  onGravityGChange: (g: number) => void;
  maxJ2TorqueKnm: number;
  onMaxJ2TorqueChange: (knm: number) => void;
  payloadPresetId: PayloadPresetId;
  onSelectPreset: (id: PayloadPresetId) => void;
  customPayloadKg: number;
  onCustomPayloadChange: (kg: number) => void;
  cogOffsetMm: number;
  onCogOffsetChange: (mm: number) => void;
  axialCogOffsetMm: number;
  onAxialCogOffsetChange: (mm: number) => void;
  eoatType: EoatType;
  onEoatTypeChange: (t: EoatType) => void;
  stationA: Vec3;
  onStationAChange: (pos: Vec3) => void;
  stationB: Vec3;
  onStationBChange: (pos: Vec3) => void;
  // Overlays & Fault Toggles
  cameraPreset: CameraPreset;
  onCameraPresetChange: (p: CameraPreset) => void;
  showEnvelope: boolean;
  onToggleEnvelope: () => void;
  showSafetyFence: boolean;
  onToggleSafetyFence: () => void;
  showTrail: boolean;
  onToggleTrail: () => void;
  showAxes: boolean;
  onToggleAxes: () => void;
  deflectionCompEnabled: boolean;
  onToggleDeflectionComp: () => void;
  counterbalanceActive: boolean;
  onToggleCounterbalance: () => void;
  presentationMode: boolean;
  onTogglePresentationMode: () => void;
  onExportReport: () => void;
  peakMetrics: {
    peakJ2TorqueKnm: number;
    peakBaseMomentKnm: number;
    peakDeflectionMm: number;
  };
  oscilloscopeData: OscilloscopeSample[];
}

export const ClientStudioHUD: React.FC<ClientStudioHUDProps> = ({
  mode,
  onModeChange,
  isPlaying,
  onPlayPause,
  onStep,
  onReset,
  eStopActive,
  eStopDriftMm,
  onToggleEStop,
  speedOverridePct,
  onSpeedOverrideChange,
  jogPrecision,
  onJogPrecisionChange,
  manualJogSpeedPct,
  onManualJogSpeedChange,
  onSetActiveJog,
  onDiscreteJointStep,
  onDiscreteCartesianStep,
  onManualGrip,
  onManualRelease,
  onRecordWaypoint,
  pendantToast,
  jointsDeg,
  fk,
  dynamics,
  tcpSpeedMps,
  cycleState,
  cycleTimeSec,
  estimatedCycleSec,
  estimatedJph,
  completedCycles,
  nearSingularity,
  limitHit,
  collisionDetected,
  collisionReason,
  kinematicSpecs,
  onApplyKinematicSpecs,
  massUnit,
  onMassUnitChange,
  gravityG,
  onGravityGChange,
  maxJ2TorqueKnm,
  onMaxJ2TorqueChange,
  payloadPresetId,
  onSelectPreset,
  customPayloadKg,
  onCustomPayloadChange,
  cogOffsetMm,
  onCogOffsetChange,
  axialCogOffsetMm,
  onAxialCogOffsetChange,
  eoatType,
  onEoatTypeChange,
  stationA,
  onStationAChange,
  stationB,
  onStationBChange,
  cameraPreset,
  onCameraPresetChange,
  showEnvelope,
  onToggleEnvelope,
  showSafetyFence,
  onToggleSafetyFence,
  showTrail,
  onToggleTrail,
  showAxes,
  onToggleAxes,
  deflectionCompEnabled,
  onToggleDeflectionComp,
  counterbalanceActive,
  onToggleCounterbalance,
  presentationMode,
  onTogglePresentationMode,
  onExportReport,
  peakMetrics,
  oscilloscopeData,
}) => {
  const [leftTab, setLeftTab] = useState<'SPEC' | 'PENDANT' | 'ROI' | 'FACILITY'>('PENDANT');

  // Local draft state for Custom Robot & Load Spec (with Apply & Rebuild Twin)
  const [draftD1Mm, setDraftD1Mm] = useState(Math.round(kinematicSpecs.d1 * 1000));
  const [draftA1Mm, setDraftA1Mm] = useState(Math.round(kinematicSpecs.a1 * 1000));
  const [draftA2Mm, setDraftA2Mm] = useState(Math.round(kinematicSpecs.a2 * 1000));
  const [draftD4Mm, setDraftD4Mm] = useState(Math.round(kinematicSpecs.d4 * 1000));
  const [draftD6Mm, setDraftD6Mm] = useState(Math.round(kinematicSpecs.d6 * 1000));
  const [draftSpeedMps, setDraftSpeedMps] = useState(kinematicSpecs.maxTcpSpeedMps);

  useEffect(() => {
    setDraftD1Mm(Math.round(kinematicSpecs.d1 * 1000));
    setDraftA1Mm(Math.round(kinematicSpecs.a1 * 1000));
    setDraftA2Mm(Math.round(kinematicSpecs.a2 * 1000));
    setDraftD4Mm(Math.round(kinematicSpecs.d4 * 1000));
    setDraftD6Mm(Math.round(kinematicSpecs.d6 * 1000));
    setDraftSpeedMps(kinematicSpecs.maxTcpSpeedMps);
  }, [kinematicSpecs]);

  const draftTotalReachMm = draftA1Mm + draftA2Mm + draftD4Mm + draftD6Mm;

  const handleTotalReachScale = (targetReachMm: number) => {
    const clamped = Math.max(2000, Math.min(9000, targetReachMm));
    const ratio = clamped / Math.max(1, draftTotalReachMm);
    setDraftA1Mm(Math.round(draftA1Mm * ratio));
    setDraftA2Mm(Math.round(draftA2Mm * ratio));
    setDraftD4Mm(Math.round(draftD4Mm * ratio));
    setDraftD6(Math.round(draftD6Mm * ratio));
  };
  function setDraftD6(v: number) {
    setDraftD6Mm(v);
  }

  const handleApplyRebuild = () => {
    const a1 = Math.max(0.2, draftA1Mm / 1000);
    const a2 = Math.max(0.8, draftA2Mm / 1000);
    const d4 = Math.max(0.8, draftD4Mm / 1000);
    const d6 = Math.max(0.15, draftD6Mm / 1000);
    const d1 = Math.max(0.5, draftD1Mm / 1000);
    onApplyKinematicSpecs({
      d1,
      a1,
      a2,
      d4,
      d6,
      maxReachM: a1 + a2 + d4 + d6,
      maxTcpSpeedMps: Math.max(0.3, draftSpeedMps),
    });
  };

  // Step increments based on Jog Precision Selector
  const jointStepDeg =
    jogPrecision === 'COARSE' ? 5 : jogPrecision === 'MEDIUM' ? 1 : jogPrecision === 'FINE' ? 0.1 : 0;
  const linearStepM =
    jogPrecision === 'COARSE' ? 0.1 : jogPrecision === 'MEDIUM' ? 0.01 : jogPrecision === 'FINE' ? 0.001 : 0;
  const rotStepDeg =
    jogPrecision === 'COARSE' ? 5 : jogPrecision === 'MEDIUM' ? 1 : jogPrecision === 'FINE' ? 0.1 : 0;

  const handleJointButtonDown = (idx: number, dir: -1 | 1) => {
    if (eStopActive) return;
    if (mode !== 'TEACH') onModeChange('TEACH');
    if (jogPrecision === 'CONTINUOUS') {
      onSetActiveJog({ type: 'JOINT', index: idx, dir });
    } else {
      onDiscreteJointStep(idx, dir * jointStepDeg);
    }
  };

  const handleCartesianButtonDown = (
    axis: 'x' | 'y' | 'z' | 'roll' | 'pitch' | 'yaw',
    dir: -1 | 1
  ) => {
    if (eStopActive) return;
    if (mode !== 'TEACH') onModeChange('TEACH');
    if (jogPrecision === 'CONTINUOUS') {
      onSetActiveJog({ type: 'CARTESIAN', axis, dir });
    } else {
      const step = axis === 'x' || axis === 'y' || axis === 'z' ? linearStepM : rotStepDeg;
      onDiscreteCartesianStep(axis, dir * step);
    }
  };

  const stopJog = () => onSetActiveJog(null);

  const svgW = 300;
  const svgH = 82;
  const maxTorqueKnm = Math.max(75, maxJ2TorqueKnm * 1.25);
  const maxSpeedMps = Math.max(2.4, kinematicSpecs.maxTcpSpeedMps * 1.1);

  const torquePoints = oscilloscopeData
    .map((s, idx) => {
      const x = (idx / Math.max(1, oscilloscopeData.length - 1)) * svgW;
      const clamped = Math.min(maxTorqueKnm, Math.max(-10, s.torqueKnm));
      const y = svgH - ((clamped + 10) / (maxTorqueKnm + 10)) * (svgH - 8) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const speedPoints = oscilloscopeData
    .map((s, idx) => {
      const x = (idx / Math.max(1, oscilloscopeData.length - 1)) * svgW;
      const clamped = Math.min(maxSpeedMps, Math.max(0, s.speedMps));
      const y = svgH - (clamped / maxSpeedMps) * (svgH - 8) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const tcpMm: Vec3 = {
    x: fk.tcp.x * 1000,
    y: fk.tcp.y * 1000,
    z: fk.tcp.z * 1000,
  };

  const dutyColor =
    dynamics.torqueOverload || dynamics.j2ServoDutyCyclePct > 100
      ? 'text-[#DC2626]'
      : dynamics.j2ServoDutyCyclePct > 75
      ? 'text-[#D97706]'
      : 'text-[#059669]';

  const displayMassValue = Number(kgToDisplayUnit(customPayloadKg, massUnit).toFixed(massUnit === 'ton' ? 2 : 0));

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-3 text-xs text-[#0F172A]">
      {/* ===================================================================== */}
      {/* TOP EXECUTIVE & SCADA CONTROL BAR                                     */}
      {/* ===================================================================== */}
      <div className="pointer-events-auto hud-glass flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EA580C] text-white font-bold shadow-sm">
            T1K
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold tracking-tight text-[#0F172A] text-sm">
                TITAN-1000X VALIDATION STUDIO
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-mono-tech font-semibold text-slate-700 border border-slate-200">
                {Math.round(kinematicSpecs.maxReachM * 1000).toLocaleString()} mm REACH · {formatMassDisplay(customPayloadKg, massUnit)}
              </span>
              {dynamics.torqueOverload && (
                <span className="rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-mono-tech font-bold text-white animate-pulse">
                  TORQUE OVERLOAD WARNING
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-500 font-mono-tech">
              CUSTOM SPEC BUILDER · MANUAL TEACH PENDANT · {gravityG.toFixed(2)}g ({(gravityG * 9.81).toFixed(2)} m/s²)
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            <button
              onClick={() => onModeChange('AUTO')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                mode === 'AUTO'
                  ? 'bg-white text-[#EA580C] shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              AUTO CYCLE
            </button>
            <button
              onClick={() => {
                onModeChange('TEACH');
                setLeftTab('PENDANT');
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                mode === 'TEACH'
                  ? 'bg-white text-sky-700 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              MANUAL PENDANT
            </button>
          </div>

          <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
            <button
              onClick={onPlayPause}
              disabled={eStopActive || mode !== 'AUTO' || collisionDetected}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-white transition shadow-sm ${
                isPlaying && mode === 'AUTO' && !eStopActive
                  ? 'bg-[#D97706] hover:bg-amber-700'
                  : 'bg-[#059669] hover:bg-emerald-700 disabled:opacity-40'
              }`}
            >
              {isPlaying && mode === 'AUTO' ? <Pause size={13} /> : <Play size={13} />}
              {isPlaying && mode === 'AUTO' ? 'PAUSE' : 'PLAY'}
            </button>
            <button
              onClick={onStep}
              disabled={eStopActive || mode !== 'AUTO' || collisionDetected}
              className="flex items-center gap-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 px-2 py-1.5 text-slate-700 disabled:opacity-40"
            >
              <StepForward size={13} />
              STEP
            </button>
            <button
              onClick={onReset}
              className="flex items-center gap-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 px-2 py-1.5 text-slate-700"
            >
              <RotateCcw size={13} />
              RESET
            </button>
          </div>

          <div className="flex items-center gap-1.5 border-l border-slate-200 pl-2">
            <Gauge size={14} className="text-sky-600" />
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={speedOverridePct}
              onChange={(e) => onSpeedOverrideChange(Number(e.target.value))}
              className="scada-slider w-16"
            />
            <span className="w-8 text-right font-mono-tech font-bold text-slate-800">
              {speedOverridePct}%
            </span>
          </div>

          <button
            onClick={onExportReport}
            className="flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-sm transition"
          >
            <Download size={13} />
            Export
          </button>

          <button
            onClick={onTogglePresentationMode}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
              presentationMode
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {presentationMode ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>

          <button
            onClick={onToggleEStop}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold tracking-wide border transition shadow-sm ${
              eStopActive
                ? 'bg-[#DC2626] text-white border-red-700 animate-pulse'
                : 'bg-red-50 hover:bg-[#DC2626] text-[#DC2626] hover:text-white border-red-300'
            }`}
          >
            <OctagonAlert size={14} />
            {eStopActive ? `E-STOP (${eStopDriftMm.toFixed(1)}mm)` : 'E-STOP CAT-1'}
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* NON-BLOCKING TOAST FOR REACH BOUNDARY / SINGULARITY / RECORDING       */}
      {/* ===================================================================== */}
      {pendantToast && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-amber-50 border border-amber-400 px-3.5 py-1.5 text-xs font-mono-tech font-bold text-amber-900 shadow-lg">
          ⚠ {pendantToast}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MIDDLE ROW: LEFT OPERATOR COLUMNS & RIGHT TELEMETRY                   */}
      {/* ===================================================================== */}
      {!presentationMode && (
        <div className="my-2 flex flex-1 items-start justify-between gap-3 overflow-hidden">
          {/* LEFT DOCKED COLUMN: 4 CLEAN TABS (SPEC / PENDANT / ROI / FACILITY) */}
          <div className="pointer-events-auto hud-glass flex max-h-full w-[336px] flex-col rounded-xl overflow-hidden">
            <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/90 p-1 gap-1">
              <button
                onClick={() => setLeftTab('PENDANT')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-bold transition ${
                  leftTab === 'PENDANT'
                    ? 'bg-white text-sky-700 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Gamepad2 size={12} />
                Pendant
              </button>
              <button
                onClick={() => setLeftTab('SPEC')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-bold transition ${
                  leftTab === 'SPEC'
                    ? 'bg-white text-[#EA580C] shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Settings2 size={12} />
                Spec
              </button>
              <button
                onClick={() => setLeftTab('ROI')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-bold transition ${
                  leftTab === 'ROI'
                    ? 'bg-white text-emerald-700 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Package size={12} />
                ROI
              </button>
              <button
                onClick={() => setLeftTab('FACILITY')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-bold transition ${
                  leftTab === 'FACILITY'
                    ? 'bg-white text-indigo-700 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 size={12} />
                Layout
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {/* ============================================================= */}
              {/* COLUMN A: CUSTOM ROBOT & LOAD SPEC                            */}
              {/* ============================================================= */}
              {leftTab === 'SPEC' && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A]">
                      Custom Robot & Load Spec
                    </span>
                    <button
                      onClick={handleApplyRebuild}
                      className="rounded-md bg-[#EA580C] hover:bg-orange-700 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm transition"
                    >
                      Apply & Rebuild Twin
                    </button>
                  </div>

                  {/* Multi-Unit Payload Mass & CoG */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Payload Mass & Multi-Unit Input
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={0}
                        step={massUnit === 'ton' ? 0.1 : massUnit === 'g' ? 5000 : 25}
                        value={displayMassValue}
                        onChange={(e) => {
                          const v = Math.max(0, Number(e.target.value) || 0);
                          onCustomPayloadChange(Math.min(2500, massToKg(v, massUnit)));
                        }}
                        className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 font-mono-tech text-xs font-bold text-[#0F172A]"
                      />
                      <select
                        value={massUnit}
                        onChange={(e) => onMassUnitChange(e.target.value as MassUnit)}
                        className="rounded-md border border-slate-300 bg-white px-2 py-1 font-mono-tech text-xs font-semibold text-slate-700"
                      >
                        <option value="ton">ton</option>
                        <option value="kg">kg</option>
                        <option value="lbs">lbs</option>
                        <option value="g">g</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-600">
                          <span>Radial CoG</span>
                          <span className="font-mono-tech font-bold">{cogOffsetMm}mm</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1000}
                          step={20}
                          value={cogOffsetMm}
                          onChange={(e) => onCogOffsetChange(Number(e.target.value))}
                          className="scada-slider w-full"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-600">
                          <span>Axial CoG</span>
                          <span className="font-mono-tech font-bold">{axialCogOffsetMm}mm</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1000}
                          step={20}
                          value={axialCogOffsetMm}
                          onChange={(e) => onAxialCogOffsetChange(Number(e.target.value))}
                          className="scada-slider w-full"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Gravity & Acceleration Environment */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                    <div className="flex justify-between text-[10px] font-bold uppercase text-slate-500">
                      <span>Gravity Environment</span>
                      <span className="font-mono-tech text-sky-700">
                        {(gravityG * 9.81).toFixed(2)} m/s²
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0.05}
                        max={3.0}
                        step={0.02}
                        value={gravityG}
                        onChange={(e) => onGravityGChange(Math.max(0.05, Number(e.target.value) || 1))}
                        className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono-tech text-xs font-bold"
                      />
                      <div className="grid grid-cols-4 gap-1 flex-1">
                        {[
                          { label: '1.0g', val: 1.0 },
                          { label: '1.5g', val: 1.5 },
                          { label: '0.38g', val: 0.38 },
                          { label: '0.16g', val: 0.16 },
                        ].map((g) => (
                          <button
                            key={g.label}
                            onClick={() => onGravityGChange(g.val)}
                            className={`rounded border py-1 text-[10px] font-mono-tech font-bold transition ${
                              Math.abs(gravityG - g.val) < 0.01
                                ? 'bg-sky-600 text-white border-sky-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Custom Kinematic Reach & Link Dimensions (mm) */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                    <div className="flex justify-between text-[10px] font-bold uppercase text-slate-500">
                      <span>Kinematic Reach (mm)</span>
                      <span className="font-mono-tech text-[#EA580C]">
                        Total: {draftTotalReachMm} mm
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-600">Target Reach</span>
                      <input
                        type="number"
                        min={2000}
                        max={9000}
                        step={100}
                        value={draftTotalReachMm}
                        onChange={(e) => handleTotalReachScale(Number(e.target.value) || 5000)}
                        className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono-tech text-xs font-bold"
                      />
                    </div>
                    <div className="grid grid-cols-5 gap-1 text-center">
                      {[
                        { label: 'd1', val: draftD1Mm, set: setDraftD1Mm },
                        { label: 'a1', val: draftA1Mm, set: setDraftA1Mm },
                        { label: 'a2', val: draftA2Mm, set: setDraftA2Mm },
                        { label: 'd4', val: draftD4Mm, set: setDraftD4Mm },
                        { label: 'd6', val: draftD6Mm, set: setDraftD6Mm },
                      ].map((link) => (
                        <div key={link.label}>
                          <div className="text-[9px] font-bold text-slate-500">{link.label}</div>
                          <input
                            type="number"
                            step={50}
                            value={link.val}
                            onChange={(e) => link.set(Number(e.target.value) || 100)}
                            className="w-full rounded border border-slate-300 bg-white px-1 py-0.5 text-center font-mono-tech text-[10px]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actuator Rating & Safety Limits */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Actuator Rating & Limits
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-[10px] text-slate-600">Max J2 Torque (kNm)</div>
                        <input
                          type="number"
                          min={5}
                          max={200}
                          step={5}
                          value={maxJ2TorqueKnm}
                          onChange={(e) => onMaxJ2TorqueChange(Math.max(5, Number(e.target.value) || 55))}
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono-tech text-xs font-bold"
                        />
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-600">Max TCP Speed (m/s)</div>
                        <input
                          type="number"
                          min={0.2}
                          max={5.0}
                          step={0.1}
                          value={draftSpeedMps}
                          onChange={(e) => setDraftSpeedMps(Number(e.target.value) || 2.2)}
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono-tech text-xs font-bold"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* ============================================================= */}
              {/* COLUMN B: MANUAL OPERATION TEACH PENDANT                    */}
              {/* ============================================================= */}
              {leftTab === 'PENDANT' && (
                <>
                  {/* Jog Precision & Speed */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        Jog Precision
                      </span>
                      <span className="font-mono-tech text-[10px] font-bold text-sky-700">
                        {mode === 'TEACH' ? 'MANUAL JOG ACTIVE' : 'PRESS ANY BTN TO JOG'}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          { id: 'CONTINUOUS', label: 'Hold' },
                          { id: 'COARSE', label: '100/5°' },
                          { id: 'MEDIUM', label: '10/1°' },
                          { id: 'FINE', label: '1/0.1°' },
                        ] as { id: JogPrecision; label: string }[]
                      ).map((p) => (
                        <button
                          key={p.id}
                          onClick={() => onJogPrecisionChange(p.id)}
                          className={`rounded-md border py-1 text-[10px] font-semibold transition ${
                            jogPrecision === p.id
                              ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-600 font-medium">Feedrate</span>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        step={5}
                        value={manualJogSpeedPct}
                        onChange={(e) => onManualJogSpeedChange(Number(e.target.value))}
                        className="scada-slider flex-1"
                      />
                      <span className="w-8 text-right font-mono-tech font-bold text-slate-800">
                        {manualJogSpeedPct}%
                      </span>
                    </div>
                  </div>

                  {/* Joint-Space Jog Pushbuttons (J1 - J6) */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Joint-Space Jog (J1 – J6)
                    </div>
                    {ROBOT_SPECS.joints.map((spec, idx) => {
                      const val = jointsDeg[idx];
                      const atMin = val <= spec.minDeg + 0.05;
                      const atMax = val >= spec.maxDeg - 0.05;
                      const pct = ((val - spec.minDeg) / (spec.maxDeg - spec.minDeg)) * 100;
                      return (
                        <div
                          key={spec.name}
                          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1"
                        >
                          <div className="w-20">
                            <div className="text-[10px] font-bold text-[#0F172A]">
                              {spec.name}{' '}
                              <span className="font-normal text-slate-400">
                                {spec.label.split(' ')[0]}
                              </span>
                            </div>
                            <div className="mt-0.5 h-1 w-full rounded bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full ${atMin || atMax ? 'bg-amber-500' : 'bg-[#EA580C]'}`}
                                style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                              />
                            </div>
                          </div>
                          <button
                            disabled={eStopActive || atMin}
                            onPointerDown={() => handleJointButtonDown(idx, -1)}
                            onPointerUp={stopJog}
                            onPointerLeave={stopJog}
                            onPointerCancel={stopJog}
                            className={`h-7 w-9 rounded-md border font-bold text-xs transition active:scale-95 ${
                              atMin
                                ? 'bg-amber-50 border-amber-300 text-amber-500 cursor-not-allowed'
                                : 'bg-slate-100 hover:bg-slate-200 active:bg-sky-600 active:text-white border-slate-300 text-slate-800'
                            }`}
                          >
                            -
                          </button>
                          <span className="flex-1 text-center font-mono-tech text-[11px] font-bold text-[#0F172A]">
                            {val.toFixed(1)}°
                          </span>
                          <button
                            disabled={eStopActive || atMax}
                            onPointerDown={() => handleJointButtonDown(idx, 1)}
                            onPointerUp={stopJog}
                            onPointerLeave={stopJog}
                            onPointerCancel={stopJog}
                            className={`h-7 w-9 rounded-md border font-bold text-xs transition active:scale-95 ${
                              atMax
                                ? 'bg-amber-50 border-amber-300 text-amber-500 cursor-not-allowed'
                                : 'bg-slate-100 hover:bg-slate-200 active:bg-sky-600 active:text-white border-slate-300 text-slate-800'
                            }`}
                          >
                            +
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Cartesian World / TCP Jog Buttons */}
                  <div className="space-y-1.5 border-t border-slate-200 pt-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Cartesian TCP Jog (Jacobian IK)
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { axis: 'x', label: 'X' },
                          { axis: 'roll', label: 'Rx' },
                          { axis: 'y', label: 'Y' },
                          { axis: 'pitch', label: 'Ry' },
                          { axis: 'z', label: 'Z' },
                          { axis: 'yaw', label: 'Rz' },
                        ] as const
                      ).map((item) => (
                        <div key={item.axis} className="flex items-center gap-1">
                          <button
                            disabled={eStopActive}
                            onPointerDown={() => handleCartesianButtonDown(item.axis, -1)}
                            onPointerUp={stopJog}
                            onPointerLeave={stopJog}
                            onPointerCancel={stopJog}
                            className="flex-1 h-7 rounded-md border border-slate-300 bg-white hover:bg-slate-100 active:bg-sky-600 active:text-white font-mono-tech text-[11px] font-bold transition"
                          >
                            -{item.label}
                          </button>
                          <button
                            disabled={eStopActive}
                            onPointerDown={() => handleCartesianButtonDown(item.axis, 1)}
                            onPointerUp={stopJog}
                            onPointerLeave={stopJog}
                            onPointerCancel={stopJog}
                            className="flex-1 h-7 rounded-md border border-slate-300 bg-white hover:bg-slate-100 active:bg-sky-600 active:text-white font-mono-tech text-[11px] font-bold transition"
                          >
                            +{item.label}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* End-Effector & Program Action Buttons */}
                  <div className="space-y-1.5 border-t border-slate-200 pt-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        disabled={eStopActive}
                        onClick={onManualGrip}
                        className="flex items-center justify-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 py-1.5 text-[10px] font-bold text-white shadow-sm transition active:scale-95"
                      >
                        <Lock size={12} />
                        GRIP / CLAMP
                      </button>
                      <button
                        disabled={eStopActive}
                        onClick={onManualRelease}
                        className="flex items-center justify-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 py-1.5 text-[10px] font-bold text-white shadow-sm transition active:scale-95"
                      >
                        <Unlock size={12} />
                        RELEASE
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        disabled={eStopActive}
                        onPointerDown={() => {
                          if (mode !== 'TEACH') onModeChange('TEACH');
                          onSetActiveJog({ type: 'HOME' });
                        }}
                        onPointerUp={stopJog}
                        onPointerLeave={stopJog}
                        onPointerCancel={stopJog}
                        className="flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 active:bg-slate-900 active:text-white py-1.5 text-[10px] font-bold text-slate-800 transition"
                      >
                        <Home size={11} />
                        HOME
                      </button>
                      <button
                        onClick={() => onRecordWaypoint('A')}
                        className="flex items-center justify-center gap-1 rounded-lg border border-teal-300 bg-teal-50 hover:bg-teal-100 py-1.5 text-[10px] font-bold text-teal-900 transition"
                      >
                        <Save size={11} />
                        SET PICK
                      </button>
                      <button
                        onClick={() => onRecordWaypoint('B')}
                        className="flex items-center justify-center gap-1 rounded-lg border border-orange-300 bg-orange-50 hover:bg-orange-100 py-1.5 text-[10px] font-bold text-orange-900 transition"
                      >
                        <Save size={11} />
                        SET PLACE
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* ============================================================= */}
              {/* ROI & PRESETS TAB                                             */}
              {/* ============================================================= */}
              {leftTab === 'ROI' && (
                <>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2.5 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Production & ROI Throughput
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-white border border-slate-200 p-2 text-center">
                        <div className="text-[10px] text-slate-500">Est. Cycle Time</div>
                        <div className="text-base font-bold font-mono-tech text-[#0F172A]">
                          {estimatedCycleSec.toFixed(2)}s
                        </div>
                      </div>
                      <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-center">
                        <div className="text-[10px] text-emerald-700">Projected Output</div>
                        <div className="text-base font-bold font-mono-tech text-[#059669]">
                          {estimatedJph} JPH
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Client Workpiece Presets
                    </div>
                    {(Object.keys(PAYLOAD_PRESETS) as PayloadPresetId[]).map((id) => {
                      const p = PAYLOAD_PRESETS[id];
                      return (
                        <button
                          key={id}
                          onClick={() => onSelectPreset(id)}
                          className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition ${
                            payloadPresetId === id
                              ? 'bg-orange-50 border-orange-400 text-[#0F172A]'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span className="font-semibold text-[11px]">{p.name}</span>
                          <span className="font-mono-tech text-[10px] font-bold text-[#EA580C]">
                            {formatMassDisplay(p.massKg, massUnit)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5 border-t border-slate-200 pt-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Swappable EOAT (ISO 9409-1-A315)
                    </div>
                    {(Object.keys(EOAT_LABELS) as EoatType[]).map((t) => (
                      <button
                        key={t}
                        onClick={() => onEoatTypeChange(t)}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-medium transition ${
                          eoatType === t
                            ? 'bg-sky-50 border-sky-400 text-sky-900 font-semibold'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {EOAT_LABELS[t]}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* ============================================================= */}
              {/* FACILITY & EHS TAB                                            */}
              {/* ============================================================= */}
              {leftTab === 'FACILITY' && (
                <>
                  <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                      Station A: Infeed Conveyor (m)
                    </div>
                    {(['x', 'y', 'z'] as const).map((ax) => (
                      <div key={ax} className="flex items-center gap-2">
                        <span className="w-4 font-mono-tech font-bold uppercase text-slate-600">{ax}</span>
                        <input
                          type="range"
                          min={ax === 'x' ? 2.0 : ax === 'y' ? -3.5 : 0.4}
                          max={ax === 'x' ? 4.8 : ax === 'y' ? -0.5 : 1.8}
                          step={0.1}
                          value={stationA[ax]}
                          onChange={(e) =>
                            onStationAChange({ ...stationA, [ax]: Number(e.target.value) })
                          }
                          className="scada-slider flex-1"
                        />
                        <span className="w-10 text-right font-mono-tech text-[11px]">
                          {stationA[ax].toFixed(1)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-orange-700">
                      Station B: Assembly Fixture (m)
                    </div>
                    {(['x', 'y', 'z'] as const).map((ax) => (
                      <div key={ax} className="flex items-center gap-2">
                        <span className="w-4 font-mono-tech font-bold uppercase text-slate-600">{ax}</span>
                        <input
                          type="range"
                          min={ax === 'x' ? 2.0 : ax === 'y' ? 0.5 : 0.5}
                          max={ax === 'x' ? 4.8 : ax === 'y' ? 3.5 : 2.0}
                          step={0.1}
                          value={stationB[ax]}
                          onChange={(e) =>
                            onStationBChange({ ...stationB, [ax]: Number(e.target.value) })
                          }
                          className="scada-slider flex-1"
                        />
                        <span className="w-10 text-right font-mono-tech text-[11px]">
                          {stationB[ax].toFixed(1)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5 border-t border-slate-200 pt-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      EHS & Counterbalance Stress Test
                    </div>
                    <button
                      onClick={onToggleCounterbalance}
                      className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition ${
                        counterbalanceActive
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-red-50 border-red-300 text-[#DC2626]'
                      }`}
                    >
                      <span>Hydropneumatic Counterbalance</span>
                      <span>{counterbalanceActive ? 'ACTIVE' : 'BYPASSED'}</span>
                    </button>
                    <button
                      onClick={onToggleDeflectionComp}
                      className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition ${
                        deflectionCompEnabled
                          ? 'bg-sky-50 border-sky-300 text-sky-900'
                          : 'bg-amber-50 border-amber-300 text-amber-800'
                      }`}
                    >
                      <span>Elastostatic Deflection Comp</span>
                      <span>{deflectionCompEnabled ? 'ON (±0.2mm)' : 'OFF'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT PANEL: ENGINEERING & CIVIL SIGN-OFF TELEMETRY */}
          <div className="pointer-events-auto hud-glass flex max-h-full w-84 flex-col gap-2 overflow-y-auto rounded-xl p-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <div className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                <Activity size={14} className="text-[#EA580C]" />
                <span>ENGINEERING TELEMETRY</span>
              </div>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-mono-tech font-bold border ${
                  eStopActive || collisionDetected || dynamics.torqueOverload
                    ? 'bg-red-50 text-[#DC2626] border-red-300'
                    : mode === 'TEACH'
                    ? 'bg-sky-50 text-sky-700 border-sky-300'
                    : 'bg-emerald-50 text-[#059669] border-emerald-300'
                }`}
              >
                {eStopActive
                  ? 'E-STOP CAT-1'
                  : collisionDetected
                  ? 'COLLISION GUARD'
                  : dynamics.torqueOverload
                  ? 'TORQUE OVERLOAD'
                  : mode === 'TEACH'
                  ? 'MANUAL JOG'
                  : cycleState}
              </span>
            </div>

            <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono-tech">
              <div className="flex items-center gap-1 rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 flex-1">
                <span className="text-slate-500">CYCLE:</span>
                <span className="text-[#0F172A] font-bold">{cycleTimeSec.toFixed(1)}s</span>
                <span className="text-slate-400 ml-auto">#{completedCycles}</span>
              </div>
              <div
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 font-semibold ${
                  collisionDetected || dynamics.torqueOverload
                    ? 'bg-red-50 border-red-300 text-[#DC2626]'
                    : nearSingularity || limitHit
                    ? 'bg-amber-50 border-amber-300 text-[#D97706]'
                    : 'bg-emerald-50 border-emerald-300 text-[#059669]'
                }`}
              >
                {collisionDetected || dynamics.torqueOverload || nearSingularity || limitHit ? (
                  <AlertTriangle size={12} />
                ) : (
                  <CheckCircle2 size={12} />
                )}
                <span>
                  {dynamics.torqueOverload
                    ? 'OVERLOAD'
                    : collisionDetected
                    ? 'HALTED'
                    : limitHit
                    ? 'LIMIT'
                    : nearSingularity
                    ? 'SINGULARITY'
                    : 'PASS'}
                </span>
              </div>
            </div>

            {collisionDetected && collisionReason && (
              <div className="rounded-lg bg-red-50 border border-red-300 px-2.5 py-1.5 text-[10px] font-mono-tech font-bold text-[#DC2626]">
                ⚠ {collisionReason}
              </div>
            )}

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-slate-500 uppercase font-bold">
                <span>TCP World Coordinates</span>
                <span className="text-sky-700 font-mono-tech">v = {tcpSpeedMps.toFixed(2)} m/s</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 font-mono-tech text-center">
                <div className="rounded-md bg-white py-1 border border-slate-200">
                  <div className="text-[9px] font-bold text-[#DC2626]">X (mm)</div>
                  <div className="text-[#0F172A] font-bold">{tcpMm.x.toFixed(1)}</div>
                </div>
                <div className="rounded-md bg-white py-1 border border-slate-200">
                  <div className="text-[9px] font-bold text-[#059669]">Y (mm)</div>
                  <div className="text-[#0F172A] font-bold">{tcpMm.y.toFixed(1)}</div>
                </div>
                <div className="rounded-md bg-white py-1 border border-slate-200">
                  <div className="text-[9px] font-bold text-blue-600">Z (mm)</div>
                  <div className="text-[#0F172A] font-bold">{tcpMm.z.toFixed(1)}</div>
                </div>
              </div>
              <div className="flex justify-between text-[10px] font-mono-tech text-slate-600">
                <span>Reach: {(dynamics.horizontalReachM * 1000).toFixed(0)} mm</span>
                <span>
                  Load:{' '}
                  <strong className={dynamics.payloadKg > 0 ? 'text-[#EA580C]' : 'text-slate-700'}>
                    {formatMassDisplay(dynamics.payloadKg, massUnit)}
                  </strong>
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1">
              <div className="text-[10px] text-slate-500 uppercase font-bold">
                Foundation Civil Load ({dynamics.gravityG.toFixed(2)}g)
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono-tech">
                <div className="rounded-md bg-white border border-slate-200 px-2 py-1">
                  <div className="text-[9px] text-slate-500">M_tilt (Peak {peakMetrics.peakBaseMomentKnm.toFixed(1)})</div>
                  <div className="text-xs font-bold text-[#0F172A]">
                    {(dynamics.baseOverturningMomentNm / 1000).toFixed(2)} kNm
                  </div>
                </div>
                <div className="rounded-md bg-white border border-slate-200 px-2 py-1">
                  <div className="text-[9px] text-slate-500">Vertical Force F_z</div>
                  <div className="text-xs font-bold text-[#0F172A]">
                    {dynamics.foundationVerticalForceKn.toFixed(2)} kN
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1 font-mono-tech text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Gross Static Moment:</span>
                <span className="text-slate-800">
                  {(dynamics.j2GrossStaticTorqueNm / 1000).toFixed(2)} kNm
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Counterbalance:</span>
                <span className={counterbalanceActive ? 'text-[#059669] font-semibold' : 'text-[#DC2626] font-semibold'}>
                  {counterbalanceActive
                    ? `-${(dynamics.j2CounterbalanceTorqueNm / 1000).toFixed(2)} kNm (${dynamics.counterbalancePressureBar.toFixed(0)} bar)`
                    : 'BYPASSED (0 kNm)'}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1">
                <span className="text-[#0F172A] font-semibold">Net J2 / Limit ({maxJ2TorqueKnm}):</span>
                <span className={`font-bold ${dynamics.torqueOverload ? 'text-[#DC2626]' : 'text-[#EA580C]'}`}>
                  {(dynamics.j2NetServoTorqueNm / 1000).toFixed(2)} kNm
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">J2 Servo Duty Cycle:</span>
                <span className={`font-bold ${dutyColor}`}>
                  {dynamics.j2ServoDutyCyclePct.toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1">
                <span className="text-slate-500">Cantilever Sag (TCP):</span>
                <span className={deflectionCompEnabled ? 'text-[#059669] font-semibold' : 'text-[#D97706] font-semibold'}>
                  {dynamics.compensatedDeflectionMm.toFixed(2)} mm
                  {deflectionCompEnabled && (
                    <span className="text-[9px] text-slate-400">
                      {' '}(raw {dynamics.uncompensatedDeflectionMm.toFixed(2)})
                    </span>
                  )}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <div className="mb-1 flex items-center justify-between text-[10px]">
                <span className="font-bold text-slate-500 uppercase">Live Oscilloscope</span>
                <div className="flex items-center gap-2 font-mono-tech text-[9px]">
                  <span className="text-[#EA580C] font-semibold">■ J2 Torque</span>
                  <span className="text-sky-600 font-semibold">■ Speed</span>
                </div>
              </div>
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-20 rounded-md bg-slate-50 border border-slate-200"
              >
                {[0.25, 0.5, 0.75].map((f) => (
                  <line
                    key={f}
                    x1={0}
                    y1={svgH * f}
                    x2={svgW}
                    y2={svgH * f}
                    stroke="#E2E8F0"
                    strokeDasharray="3 3"
                    strokeWidth={1}
                  />
                ))}
                {torquePoints && (
                  <polyline fill="none" stroke="#EA580C" strokeWidth={1.8} points={torquePoints} />
                )}
                {speedPoints && (
                  <polyline fill="none" stroke="#0284C7" strokeWidth={1.6} points={speedPoints} />
                )}
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* BOTTOM CAMERA PRESETS & FACILITY OVERLAYS BAR                         */}
      {/* ===================================================================== */}
      <div className="pointer-events-auto hud-glass mx-auto flex flex-wrap items-center justify-center gap-2 rounded-xl px-3 py-1.5">
        <div className="flex items-center gap-1 pr-2 border-r border-slate-200">
          <Camera size={13} className="text-slate-500 mr-1" />
          {(
            [
              { id: 'ISO', label: 'Isometric' },
              { id: 'SIDE', label: 'Side' },
              { id: 'TOP', label: 'Top-Down' },
              { id: 'WRIST', label: 'Wrist' },
              { id: 'FREE', label: 'Orbit' },
            ] as { id: CameraPreset; label: string }[]
          ).map((cam) => (
            <button
              key={cam.id}
              onClick={() => onCameraPresetChange(cam.id)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                cameraPreset === cam.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={onToggleEnvelope}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border font-medium transition ${
              showEnvelope
                ? 'bg-sky-50 border-sky-300 text-sky-800'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Eye size={12} />
            {(kinematicSpecs.maxReachM * 2).toFixed(1)}m Envelope
          </button>
          <button
            onClick={onToggleSafetyFence}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border font-medium transition ${
              showSafetyFence
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <ShieldAlert size={12} />
            Safety Fence
          </button>
          <button
            onClick={onToggleTrail}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border font-medium transition ${
              showTrail
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Activity size={12} />
            Trail
          </button>
          <button
            onClick={onToggleAxes}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border font-medium transition ${
              showAxes
                ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Compass size={12} />
            Axes
          </button>
          <button
            onClick={onToggleDeflectionComp}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border font-medium transition ${
              deflectionCompEnabled
                ? 'bg-orange-50 border-orange-300 text-orange-800'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Wrench size={12} />
            Sag Comp: {deflectionCompEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </div>
  );
};
