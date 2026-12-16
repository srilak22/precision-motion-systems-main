import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Compass,
  Eye,
  FileText,
  Gauge,
  Gamepad2,
  Home,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  OctagonAlert,
  Package,
  Pause,
  Play,
  RotateCcw,
  Save,
  ShieldAlert,
  StepForward,
  Unlock,
  Wrench,
} from 'lucide-react';
import {
  ExternalAxes,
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
import {
  BomLineItem,
  SevenLayerRequirements,
  USE_CASE_PRESETS,
  UseCaseId,
} from '../engine/systemsEngineering';

export type CameraPreset = 'ISO' | 'SIDE' | 'TOP' | 'WRIST' | 'FREE';
export type JogPrecision = 'CONTINUOUS' | 'COARSE' | 'MEDIUM' | 'FINE';

export type ActiveJogCommand =
  | { type: 'JOINT'; index: number; dir: -1 | 1 }
  | { type: 'EXT'; axis: 'j7' | 'j8' | 'j9'; dir: -1 | 1 }
  | { type: 'CARTESIAN'; axis: 'x' | 'y' | 'z' | 'roll' | 'pitch' | 'yaw'; dir: -1 | 1 }
  | { type: 'HOME' }
  | null;

export interface OscilloscopeSample {
  t: number;
  torqueKnm: number;
  speedMps: number;
}

interface ClientStudioHUDProps {
  useCaseId: UseCaseId;
  onUseCaseChange: (id: UseCaseId) => void;
  requirements: SevenLayerRequirements;
  onUpdateRequirements: (patch: Partial<SevenLayerRequirements>) => void;
  bomItems: BomLineItem[];
  onExportPdf: () => void;
  // Wall painting telemetry (Use Case B)
  areaCoatedM2: number;
  filmUniformityPct: number;
  // Mode & Transport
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
  onDiscreteExtStep: (axis: 'j7' | 'j8' | 'j9', delta: number) => void;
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
  extAxes: ExternalAxes;
  fk: FKResult;
  worldTcp: Vec3;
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
  roomCollision: boolean;
  roomCollisionReason: string | null;
  ceilingBreach: boolean;
  peakZMm: number;
  // Custom Spec & Client Validation Config
  kinematicSpecs: KinematicSpecs;
  massUnit: MassUnit;
  onMassUnitChange: (u: MassUnit) => void;
  maxJ2TorqueKnm: number;
  onMaxJ2TorqueChange: (knm: number) => void;
  payloadPresetId: PayloadPresetId;
  onSelectPreset: (id: PayloadPresetId) => void;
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
  peakMetrics: {
    peakJ2TorqueKnm: number;
    peakBaseMomentKnm: number;
    peakDeflectionMm: number;
  };
  oscilloscopeData: OscilloscopeSample[];
}

export const ClientStudioHUD: React.FC<ClientStudioHUDProps> = ({
  useCaseId,
  onUseCaseChange,
  requirements,
  onUpdateRequirements,
  bomItems,
  onExportPdf,
  areaCoatedM2,
  filmUniformityPct,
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
  onDiscreteExtStep,
  onDiscreteCartesianStep,
  onManualGrip,
  onManualRelease,
  onRecordWaypoint,
  pendantToast,
  jointsDeg,
  extAxes,
  worldTcp,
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
  roomCollision,
  roomCollisionReason,
  ceilingBreach,
  peakZMm,
  kinematicSpecs,
  massUnit,
  onMassUnitChange,
  maxJ2TorqueKnm,
  onMaxJ2TorqueChange,
  payloadPresetId,
  onSelectPreset,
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
  peakMetrics,
  oscilloscopeData,
}) => {
  const [leftTab, setLeftTab] = useState<'REQ' | 'PENDANT' | 'BOM' | 'ROI'>('REQ');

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

  const handleExtButtonDown = (axis: 'j7' | 'j8' | 'j9', dir: -1 | 1) => {
    if (eStopActive) return;
    if (mode !== 'TEACH') onModeChange('TEACH');
    if (jogPrecision === 'CONTINUOUS') {
      onSetActiveJog({ type: 'EXT', axis, dir });
    } else {
      const isLinear = axis === 'j7' || (axis === 'j8' && useCaseId === 'ARCH_PAINT_8AX');
      onDiscreteExtStep(axis, dir * (isLinear ? linearStepM : rotStepDeg));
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
  const svgH = 76;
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
    x: worldTcp.x * 1000,
    y: worldTcp.y * 1000,
    z: worldTcp.z * 1000,
  };

  const displayMassValue = Number(
    kgToDisplayUnit(requirements.payloadKg, massUnit).toFixed(massUnit === 'ton' ? 2 : 0)
  );
  const totalBomInr = bomItems.reduce((acc, b) => acc + b.qty * b.unitPriceInr, 0);
  const activePreset = USE_CASE_PRESETS[useCaseId];
  const anyAlert = collisionDetected || roomCollision || dynamics.torqueOverload;

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-2.5 text-xs text-[#0F172A]">
      {/* ===================================================================== */}
      {/* TOP BAR: USE-CASE SELECTOR + TRANSPORT + E-STOP + PDF EXPORT          */}
      {/* ===================================================================== */}
      <div className="pointer-events-auto hud-glass flex flex-col gap-1.5 rounded-xl px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 px-2 items-center justify-center rounded-lg bg-[#EA580C] text-white font-bold text-xs tracking-wider shadow-sm">
              INDUS
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-[#0F172A] text-sm">
                  INDUS ROBOTICS · SYSTEMS ENGINEERING 3D STUDIO
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-mono-tech font-bold text-slate-700 border border-slate-200">
                  {activePreset.badge}
                </span>
                {dynamics.torqueOverload && (
                  <span className="rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-mono-tech font-bold text-white animate-pulse">
                    TORQUE OVERLOAD
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-500 font-mono-tech">
                {requirements.industry} · {requirements.processName} · {requirements.safetyStandard}
              </div>
            </div>
          </div>

          {/* Transport & Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              <button
                onClick={() => onModeChange('AUTO')}
                className={`px-2 py-1 rounded-md text-[10px] font-bold transition ${
                  mode === 'AUTO'
                    ? 'bg-white text-[#EA580C] shadow-sm border border-slate-200'
                    : 'text-slate-600'
                }`}
              >
                AUTO
              </button>
              <button
                onClick={() => {
                  onModeChange('TEACH');
                  setLeftTab('PENDANT');
                }}
                className={`px-2 py-1 rounded-md text-[10px] font-bold transition ${
                  mode === 'TEACH'
                    ? 'bg-white text-sky-700 shadow-sm border border-slate-200'
                    : 'text-slate-600'
                }`}
              >
                PENDANT
              </button>
            </div>

            <button
              onClick={onPlayPause}
              disabled={eStopActive || mode !== 'AUTO' || collisionDetected}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-white transition shadow-sm ${
                isPlaying && mode === 'AUTO' && !eStopActive
                  ? 'bg-[#D97706] hover:bg-amber-700'
                  : 'bg-[#059669] hover:bg-emerald-700 disabled:opacity-40'
              }`}
            >
              {isPlaying && mode === 'AUTO' ? <Pause size={12} /> : <Play size={12} />}
              {isPlaying && mode === 'AUTO' ? 'PAUSE' : 'PLAY'}
            </button>
            <button
              onClick={onStep}
              disabled={eStopActive || mode !== 'AUTO' || collisionDetected}
              className="flex items-center gap-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 px-2 py-1.5 text-slate-700 disabled:opacity-40"
            >
              <StepForward size={12} />
            </button>
            <button
              onClick={onReset}
              className="flex items-center gap-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 px-2 py-1.5 text-slate-700"
            >
              <RotateCcw size={12} />
            </button>

            <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
              <Gauge size={13} className="text-sky-600" />
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={speedOverridePct}
                onChange={(e) => onSpeedOverrideChange(Number(e.target.value))}
                className="scada-slider w-14"
              />
              <span className="w-7 text-right font-mono-tech font-bold text-[10px]">
                {speedOverridePct}%
              </span>
            </div>

            <button
              onClick={onExportPdf}
              className="flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-[10px] font-bold text-white shadow-sm transition"
            >
              <FileText size={12} />
              Spec & BOM (PDF)
            </button>

            <button
              onClick={onTogglePresentationMode}
              className={`rounded-lg border px-2 py-1.5 transition ${
                presentationMode ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {presentationMode ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
            </button>

            <button
              onClick={onToggleEStop}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold border transition ${
                eStopActive
                  ? 'bg-[#DC2626] text-white border-red-700 animate-pulse'
                  : 'bg-red-50 hover:bg-[#DC2626] text-[#DC2626] hover:text-white border-red-300'
              }`}
            >
              <OctagonAlert size={13} />
              {eStopActive ? `E-STOP (${eStopDriftMm.toFixed(0)}mm)` : 'E-STOP'}
            </button>
          </div>
        </div>

        {/* PRIMARY INDUSTRIAL USE-CASE SWITCHER (3 Defined Baselines) */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200/80 pt-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">
            Select Industrial Use Case:
          </span>
          {(['PICK_PLACE_6AX', 'ARCH_PAINT_8AX', 'AUTO_PAINT_8AX'] as UseCaseId[]).map((id) => {
            const p = USE_CASE_PRESETS[id];
            return (
              <button
                key={id}
                onClick={() => onUseCaseChange(id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition ${
                  useCaseId === id
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {p.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      {pendantToast && (
        <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-amber-50 border border-amber-400 px-3.5 py-1.5 text-xs font-mono-tech font-bold text-amber-900 shadow-lg">
          ⚠ {pendantToast}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MIDDLE ROW: LEFT SYSTEMS PANEL & RIGHT TELEMETRY                      */}
      {/* ===================================================================== */}
      {!presentationMode && (
        <div className="my-2 flex flex-1 items-start justify-between gap-3 overflow-hidden">
          {/* LEFT PANEL: 7-LAYER REQ / MULTI-AXIS PENDANT / BOM / ROI */}
          <div className="pointer-events-auto hud-glass flex max-h-full w-[348px] flex-col rounded-xl overflow-hidden">
            <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/90 p-1 gap-1">
              <button
                onClick={() => setLeftTab('REQ')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-bold transition ${
                  leftTab === 'REQ'
                    ? 'bg-white text-[#EA580C] shadow-sm border border-slate-200'
                    : 'text-slate-600'
                }`}
              >
                <Layers size={12} />
                7-Layer Req
              </button>
              <button
                onClick={() => setLeftTab('PENDANT')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-bold transition ${
                  leftTab === 'PENDANT'
                    ? 'bg-white text-sky-700 shadow-sm border border-slate-200'
                    : 'text-slate-600'
                }`}
              >
                <Gamepad2 size={12} />
                Pendant
              </button>
              <button
                onClick={() => setLeftTab('BOM')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-bold transition ${
                  leftTab === 'BOM'
                    ? 'bg-white text-indigo-700 shadow-sm border border-slate-200'
                    : 'text-slate-600'
                }`}
              >
                <FileText size={12} />
                BOM (BOQ)
              </button>
              <button
                onClick={() => setLeftTab('ROI')}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-bold transition ${
                  leftTab === 'ROI'
                    ? 'bg-white text-emerald-700 shadow-sm border border-slate-200'
                    : 'text-slate-600'
                }`}
              >
                <Package size={12} />
                ROI & Cell
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {/* ============================================================= */}
              {/* TAB 1: 7-LAYER SYSTEMS ENGINEERING REQUIREMENT PANEL          */}
              {/* ============================================================= */}
              {leftTab === 'REQ' && (
                <>
                  {/* Layer 1 */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1">
                    <div className="text-[10px] font-bold text-[#EA580C]">L1 · Industry & Process</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={requirements.industry}
                        onChange={(e) =>
                          onUpdateRequirements({
                            industry: e.target.value as SevenLayerRequirements['industry'],
                          })
                        }
                        className="rounded border border-slate-300 bg-white px-1.5 py-1 text-[11px] font-semibold"
                      >
                        <option value="Automotive">Automotive</option>
                        <option value="Construction">Construction</option>
                        <option value="Foundry">Foundry</option>
                        <option value="Aerospace">Aerospace</option>
                      </select>
                      <input
                        type="text"
                        value={requirements.processName}
                        onChange={(e) => onUpdateRequirements({ processName: e.target.value })}
                        className="rounded border border-slate-300 bg-white px-1.5 py-1 text-[11px]"
                      />
                    </div>
                  </div>

                  {/* Layer 2: Room & Layout Dimensions */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1">
                    <div className="flex justify-between text-[10px] font-bold text-sky-700">
                      <span>L2 · Room Clearance (mm)</span>
                      <span className={roomCollision ? 'text-[#DC2626]' : 'text-[#059669]'}>
                        {roomCollision ? 'BREACH' : 'CLEAR'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                      {[
                        { label: 'Length', key: 'roomLengthMm' as const },
                        { label: 'Width', key: 'roomWidthMm' as const },
                        { label: 'Ceiling', key: 'ceilingHeightMm' as const },
                      ].map((f) => (
                        <div key={f.key}>
                          <div className="text-slate-500">{f.label}</div>
                          <input
                            type="number"
                            step={500}
                            value={requirements[f.key]}
                            onChange={(e) =>
                              onUpdateRequirements({ [f.key]: Math.max(2000, Number(e.target.value) || 4000) })
                            }
                            className="w-full rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono-tech font-bold"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Layer 3: Workload & Duty Cycle */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1.5">
                    <div className="text-[10px] font-bold text-emerald-700">L3 · Workload, CoG & Gravity</div>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={0}
                        step={massUnit === 'ton' ? 0.1 : 10}
                        value={displayMassValue}
                        onChange={(e) =>
                          onUpdateRequirements({
                            payloadKg: Math.min(2500, Math.max(0, massToKg(Number(e.target.value) || 0, massUnit))),
                          })
                        }
                        className="flex-1 rounded border border-slate-300 bg-white px-2 py-0.5 font-mono-tech font-bold"
                      />
                      <select
                        value={massUnit}
                        onChange={(e) => onMassUnitChange(e.target.value as MassUnit)}
                        className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono-tech font-semibold"
                      >
                        <option value="ton">ton</option>
                        <option value="kg">kg</option>
                        <option value="lbs">lbs</option>
                        <option value="g">g</option>
                      </select>
                      <input
                        type="number"
                        step={0.1}
                        min={0.1}
                        max={3.0}
                        value={requirements.gravityG}
                        onChange={(e) =>
                          onUpdateRequirements({ gravityG: Math.max(0.05, Number(e.target.value) || 1.0) })
                        }
                        className="w-14 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono-tech font-bold"
                        title="Gravity g-multiplier"
                      />
                      <span className="self-center font-mono-tech text-[10px] text-slate-500">g</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                      <div>
                        <span className="text-slate-500">CoG (mm)</span>
                        <input
                          type="number"
                          step={20}
                          value={requirements.cogOffsetMm}
                          onChange={(e) =>
                            onUpdateRequirements({ cogOffsetMm: Number(e.target.value) || 0 })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono-tech"
                        />
                      </div>
                      <div>
                        <span className="text-slate-500">Hrs / Year</span>
                        <input
                          type="number"
                          step={500}
                          value={requirements.operatingHoursPerYear}
                          onChange={(e) =>
                            onUpdateRequirements({ operatingHoursPerYear: Number(e.target.value) || 4000 })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono-tech"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Layer 4: Engineering & Kinematic Specs */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1">
                    <div className="flex justify-between text-[10px] font-bold text-indigo-700">
                      <span>L4 · Kinematics ({requirements.axisCount}-Axis)</span>
                      <span className="font-mono-tech">±{requirements.repeatabilityMm} mm</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1 text-center text-[10px]">
                      {[
                        { label: 'd1', key: 'd1Mm' as const },
                        { label: 'a1', key: 'a1Mm' as const },
                        { label: 'a2', key: 'a2Mm' as const },
                        { label: 'd4', key: 'd4Mm' as const },
                        { label: 'd6', key: 'd6Mm' as const },
                      ].map((k) => (
                        <div key={k.key}>
                          <div className="text-[9px] text-slate-500">{k.label}</div>
                          <input
                            type="number"
                            step={50}
                            value={requirements[k.key]}
                            onChange={(e) =>
                              onUpdateRequirements({ [k.key]: Math.max(100, Number(e.target.value) || 300) })
                            }
                            className="w-full rounded border border-slate-300 bg-white px-1 py-0.5 text-center font-mono-tech text-[10px]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Layer 5, 6, 7 Compact Summary & Editable Limits */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1.5 text-[10px]">
                    <div className="font-bold text-slate-700">L5 · Reliability & Ingress</div>
                    <div className="grid grid-cols-3 gap-1 font-mono-tech">
                      <div className="rounded bg-white border border-slate-200 px-1.5 py-1">
                        MTBF: {requirements.mtbfHours.toLocaleString()}h
                      </div>
                      <div className="rounded bg-white border border-slate-200 px-1.5 py-1">
                        MTTR: {requirements.mttrHours}h
                      </div>
                      <div className="rounded bg-white border border-slate-200 px-1.5 py-1 truncate">
                        {requirements.ingressRating}
                      </div>
                    </div>

                    <div className="font-bold text-slate-700 pt-1">L6 · Power & Utilities</div>
                    <div className="grid grid-cols-2 gap-1 font-mono-tech">
                      <div className="rounded bg-white border border-slate-200 px-1.5 py-1">
                        {requirements.supplyVoltage}
                      </div>
                      <div className="rounded bg-white border border-slate-200 px-1.5 py-1">
                        {requirements.peakKva} kVA / {requirements.continuousKw} kW
                      </div>
                    </div>

                    <div className="font-bold text-slate-700 pt-1">L7 · Safety & Actuator Rating</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <span className="text-slate-500">Max J2 Torque (kNm)</span>
                        <input
                          type="number"
                          min={5}
                          max={200}
                          step={5}
                          value={maxJ2TorqueKnm}
                          onChange={(e) => onMaxJ2TorqueChange(Math.max(5, Number(e.target.value) || 55))}
                          className="w-full rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono-tech font-bold"
                        />
                      </div>
                      <div>
                        <span className="text-slate-500">E-Stop Drift Limit (mm)</span>
                        <input
                          type="number"
                          step={10}
                          value={requirements.maxDriftLimitMm}
                          onChange={(e) =>
                            onUpdateRequirements({ maxDriftLimitMm: Number(e.target.value) || 100 })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono-tech font-bold"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* ============================================================= */}
              {/* TAB 2: MULTI-AXIS MANUAL TEACH PENDANT                        */}
              {/* ============================================================= */}
              {leftTab === 'PENDANT' && (
                <>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2 space-y-1.5">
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
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-600">Feedrate</span>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        step={5}
                        value={manualJogSpeedPct}
                        onChange={(e) => onManualJogSpeedChange(Number(e.target.value))}
                        className="scada-slider flex-1"
                      />
                      <span className="w-8 text-right font-mono-tech font-bold">{manualJogSpeedPct}%</span>
                    </div>
                  </div>

                  {/* J1 - J6 Rows */}
                  <div className="space-y-1">
                    {ROBOT_SPECS.joints.map((spec, idx) => {
                      const val = jointsDeg[idx];
                      const atMin = val <= spec.minDeg + 0.05;
                      const atMax = val >= spec.maxDeg - 0.05;
                      return (
                        <div
                          key={spec.name}
                          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1"
                        >
                          <span className="w-20 text-[10px] font-bold">
                            {spec.name} <span className="font-normal text-slate-400">{spec.label.split(' ')[0]}</span>
                          </span>
                          <button
                            disabled={eStopActive || atMin}
                            onPointerDown={() => handleJointButtonDown(idx, -1)}
                            onPointerUp={stopJog}
                            onPointerLeave={stopJog}
                            className="h-6 w-8 rounded border border-slate-300 bg-slate-100 hover:bg-slate-200 active:bg-sky-600 active:text-white font-bold disabled:opacity-40"
                          >
                            -
                          </button>
                          <span className="flex-1 text-center font-mono-tech text-[11px] font-bold">
                            {val.toFixed(1)}°
                          </span>
                          <button
                            disabled={eStopActive || atMax}
                            onPointerDown={() => handleJointButtonDown(idx, 1)}
                            onPointerUp={stopJog}
                            onPointerLeave={stopJog}
                            className="h-6 w-8 rounded border border-slate-300 bg-slate-100 hover:bg-slate-200 active:bg-sky-600 active:text-white font-bold disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Adaptive External Axes: J7, J8, J9 */}
                  {requirements.axisCount >= 8 && (
                    <div className="space-y-1 border-t border-slate-200 pt-1.5">
                      <div className="text-[10px] font-bold uppercase text-indigo-700">
                        External Synchronous Axes ({requirements.axisCount}-Axis)
                      </div>
                      <div className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/40 px-2 py-1">
                        <span className="w-20 text-[10px] font-bold text-indigo-900">J7 Track</span>
                        <button
                          disabled={eStopActive}
                          onPointerDown={() => handleExtButtonDown('j7', -1)}
                          onPointerUp={stopJog}
                          onPointerLeave={stopJog}
                          className="h-6 w-8 rounded border border-indigo-300 bg-white font-bold"
                        >
                          -
                        </button>
                        <span className="flex-1 text-center font-mono-tech text-[11px] font-bold">
                          {(extAxes.j7 * 1000).toFixed(0)}mm
                        </span>
                        <button
                          disabled={eStopActive}
                          onPointerDown={() => handleExtButtonDown('j7', 1)}
                          onPointerUp={stopJog}
                          onPointerLeave={stopJog}
                          className="h-6 w-8 rounded border border-indigo-300 bg-white font-bold"
                        >
                          +
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/40 px-2 py-1">
                        <span className="w-20 text-[10px] font-bold text-indigo-900">
                          {useCaseId === 'ARCH_PAINT_8AX'
                            ? 'J8 Lift'
                            : useCaseId === 'AUTO_PAINT_8AX'
                            ? 'J8 Door'
                            : 'J8 Tilt'}
                        </span>
                        <button
                          disabled={eStopActive}
                          onPointerDown={() => handleExtButtonDown('j8', -1)}
                          onPointerUp={stopJog}
                          onPointerLeave={stopJog}
                          className="h-6 w-8 rounded border border-indigo-300 bg-white font-bold"
                        >
                          -
                        </button>
                        <span className="flex-1 text-center font-mono-tech text-[11px] font-bold">
                          {useCaseId === 'ARCH_PAINT_8AX'
                            ? `${(extAxes.j8 * 1000).toFixed(0)}mm`
                            : `${extAxes.j8.toFixed(1)}°`}
                        </span>
                        <button
                          disabled={eStopActive}
                          onPointerDown={() => handleExtButtonDown('j8', 1)}
                          onPointerUp={stopJog}
                          onPointerLeave={stopJog}
                          className="h-6 w-8 rounded border border-indigo-300 bg-white font-bold"
                        >
                          +
                        </button>
                      </div>

                      {requirements.axisCount === 9 && (
                        <div className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/40 px-2 py-1">
                          <span className="w-20 text-[10px] font-bold text-indigo-900">J9 Rotate</span>
                          <button
                            disabled={eStopActive}
                            onPointerDown={() => handleExtButtonDown('j9', -1)}
                            onPointerUp={stopJog}
                            onPointerLeave={stopJog}
                            className="h-6 w-8 rounded border border-indigo-300 bg-white font-bold"
                          >
                            -
                          </button>
                          <span className="flex-1 text-center font-mono-tech text-[11px] font-bold">
                            {extAxes.j9.toFixed(1)}°
                          </span>
                          <button
                            disabled={eStopActive}
                            onPointerDown={() => handleExtButtonDown('j9', 1)}
                            onPointerUp={stopJog}
                            onPointerLeave={stopJog}
                            className="h-6 w-8 rounded border border-indigo-300 bg-white font-bold"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Cartesian TCP Jog */}
                  <div className="grid grid-cols-2 gap-1 border-t border-slate-200 pt-1.5">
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
                      <div key={item.axis} className="flex gap-1">
                        <button
                          disabled={eStopActive}
                          onPointerDown={() => handleCartesianButtonDown(item.axis, -1)}
                          onPointerUp={stopJog}
                          onPointerLeave={stopJog}
                          className="flex-1 h-6 rounded border border-slate-300 bg-white hover:bg-slate-100 active:bg-sky-600 active:text-white font-mono-tech text-[10px] font-bold"
                        >
                          -{item.label}
                        </button>
                        <button
                          disabled={eStopActive}
                          onPointerDown={() => handleCartesianButtonDown(item.axis, 1)}
                          onPointerUp={stopJog}
                          onPointerLeave={stopJog}
                          className="flex-1 h-6 rounded border border-slate-300 bg-white hover:bg-slate-100 active:bg-sky-600 active:text-white font-mono-tech text-[10px] font-bold"
                        >
                          +{item.label}
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Grip / Release / Home / Record */}
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      disabled={eStopActive}
                      onClick={onManualGrip}
                      className="flex items-center justify-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 py-1.5 text-[10px] font-bold text-white"
                    >
                      <Lock size={11} /> GRIP
                    </button>
                    <button
                      disabled={eStopActive}
                      onClick={onManualRelease}
                      className="flex items-center justify-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 py-1.5 text-[10px] font-bold text-white"
                    >
                      <Unlock size={11} /> RELEASE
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
                      className="flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white py-1 text-[10px] font-bold"
                    >
                      <Home size={11} /> HOME
                    </button>
                    <button
                      onClick={() => onRecordWaypoint('A')}
                      className="flex items-center justify-center gap-1 rounded-lg border border-teal-300 bg-teal-50 py-1 text-[10px] font-bold text-teal-900"
                    >
                      <Save size={11} /> PICK
                    </button>
                    <button
                      onClick={() => onRecordWaypoint('B')}
                      className="flex items-center justify-center gap-1 rounded-lg border border-orange-300 bg-orange-50 py-1 text-[10px] font-bold text-orange-900"
                    >
                      <Save size={11} /> PLACE
                    </button>
                  </div>
                </>
              )}

              {/* ============================================================= */}
              {/* TAB 3: TECHNICAL SPEC & DYNAMIC BOM (BOQ) + PDF EXPORT        */}
              {/* ============================================================= */}
              {leftTab === 'BOM' && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#0F172A]">
                      Bill of Materials ({requirements.axisCount}-Axis)
                    </span>
                    <button
                      onClick={onExportPdf}
                      className="flex items-center gap-1 rounded-md bg-[#EA580C] hover:bg-orange-700 px-2 py-1 text-[10px] font-bold text-white shadow-sm"
                    >
                      <FileText size={11} />
                      Download PDF
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {bomItems.map((item) => (
                      <div
                        key={item.itemNo}
                        className="rounded-lg border border-slate-200 bg-white p-2 space-y-0.5"
                      >
                        <div className="flex justify-between font-bold text-[10px]">
                          <span className="text-[#EA580C]">
                            {item.itemNo} · {item.category}
                          </span>
                          <span className="font-mono-tech text-[#0F172A]">
                            ₹{(item.qty * item.unitPriceInr).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="font-semibold text-[11px] text-[#0F172A]">{item.component}</div>
                        <div className="text-[10px] text-slate-500 font-mono-tech">
                          {item.specification} (Qty: {item.qty})
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-lg bg-slate-900 text-white p-2.5 flex justify-between items-center font-mono-tech">
                    <span className="text-[10px] font-semibold">TOTAL EST. CAPEX</span>
                    <span className="text-sm font-bold text-emerald-400">
                      ₹{totalBomInr.toLocaleString('en-IN')}
                    </span>
                  </div>

                  {/* Systems Engineering Design Document Summary */}
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-2.5 space-y-1.5 text-[10px]">
                    <div className="flex items-center justify-between font-bold text-indigo-900">
                      <span>SYSTEMS ENGINEERING DESIGN DOC</span>
                      <span className="font-mono-tech text-[9px] rounded bg-indigo-100 px-1.5 py-0.5">
                        REV 1.0
                      </span>
                    </div>
                    <div className="space-y-1 font-mono-tech text-slate-700">
                      <div>
                        <strong className="text-slate-900">1. Kinematic Chain:</strong>{' '}
                        {requirements.axisCount}-Axis · d1={requirements.d1Mm}, a1={requirements.a1Mm}, a2={requirements.a2Mm}, d4={requirements.d4Mm}, d6={requirements.d6Mm} mm
                      </div>
                      <div>
                        <strong className="text-slate-900">2. Structural & Relief:</strong>{' '}
                        {requirements.payloadKg} kg @ {requirements.gravityG.toFixed(2)}g · 145 bar N2 Counterbalance (44 kNm)
                      </div>
                      <div>
                        <strong className="text-slate-900">3. Civil Foundation:</strong>{' '}
                        C30/37 Pad (3.5×3.5×0.8 m) · 24×M24 Anchors · M_tilt {peakMetrics.peakBaseMomentKnm.toFixed(1)} kNm
                      </div>
                      <div>
                        <strong className="text-slate-900">4. Power & Safety:</strong>{' '}
                        {requirements.supplyVoltage} ({requirements.peakKva} kVA) · {requirements.safetyStandard} ({requirements.eStopTimeMs}ms SS1)
                      </div>
                      <div>
                        <strong className="text-slate-900">5. Deliverables:</strong>{' '}
                        7-Layer RTM, Kinematics/FEA Dossier, E-Plan Schematics & PLe Safety Sign-Off
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* ============================================================= */}
              {/* TAB 4: ROI, PRESETS & STATION LAYOUT                          */}
              {/* ============================================================= */}
              {leftTab === 'ROI' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-white border border-slate-200 p-2 text-center">
                      <div className="text-[10px] text-slate-500">Est. Cycle</div>
                      <div className="text-base font-bold font-mono-tech">{estimatedCycleSec.toFixed(1)}s</div>
                    </div>
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-center">
                      <div className="text-[10px] text-emerald-700">Output</div>
                      <div className="text-base font-bold font-mono-tech text-[#059669]">{estimatedJph} JPH</div>
                    </div>
                  </div>

                  {useCaseId === 'PICK_PLACE_6AX' && (
                    <>
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold uppercase text-slate-500">Workpiece Presets</div>
                        {(Object.keys(PAYLOAD_PRESETS) as PayloadPresetId[]).map((id) => {
                          const p = PAYLOAD_PRESETS[id];
                          return (
                            <button
                              key={id}
                              onClick={() => onSelectPreset(id)}
                              className={`w-full flex justify-between rounded-lg border px-2 py-1 text-[11px] ${
                                payloadPresetId === id
                                  ? 'bg-orange-50 border-orange-400 font-bold'
                                  : 'bg-white border-slate-200'
                              }`}
                            >
                              <span>{p.name}</span>
                              <span className="font-mono-tech text-[#EA580C]">
                                {formatMassDisplay(p.massKg, massUnit)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold uppercase text-slate-500">EOAT</div>
                        {(Object.keys(EOAT_LABELS) as EoatType[]).map((t) => (
                          <button
                            key={t}
                            onClick={() => onEoatTypeChange(t)}
                            className={`w-full rounded-lg border px-2 py-1 text-left text-[11px] ${
                              eoatType === t ? 'bg-sky-50 border-sky-400 font-bold' : 'bg-white border-slate-200'
                            }`}
                          >
                            {EOAT_LABELS[t]}
                          </button>
                        ))}
                      </div>
                      <div className="space-y-1 border-t border-slate-200 pt-1.5">
                        <div className="text-[10px] font-bold text-teal-700">Station A / B (m)</div>
                        {(['x', 'y', 'z'] as const).map((ax) => (
                          <div key={`a-${ax}`} className="flex items-center gap-1.5 text-[10px]">
                            <span className="w-6 font-bold">A.{ax}</span>
                            <input
                              type="range"
                              min={ax === 'x' ? 2.0 : ax === 'y' ? -3.5 : 0.4}
                              max={ax === 'x' ? 4.8 : ax === 'y' ? -0.5 : 1.8}
                              step={0.1}
                              value={stationA[ax]}
                              onChange={(e) => onStationAChange({ ...stationA, [ax]: Number(e.target.value) })}
                              className="scada-slider flex-1"
                            />
                            <span className="w-7 text-right font-mono-tech">{stationA[ax].toFixed(1)}</span>
                          </div>
                        ))}
                        {(['x', 'y', 'z'] as const).map((ax) => (
                          <div key={`b-${ax}`} className="flex items-center gap-1.5 text-[10px]">
                            <span className="w-6 font-bold">B.{ax}</span>
                            <input
                              type="range"
                              min={ax === 'x' ? 2.0 : ax === 'y' ? 0.5 : 0.5}
                              max={ax === 'x' ? 4.8 : ax === 'y' ? 3.5 : 2.0}
                              step={0.1}
                              value={stationB[ax]}
                              onChange={(e) => onStationBChange({ ...stationB, [ax]: Number(e.target.value) })}
                              className="scada-slider flex-1"
                            />
                            <span className="w-7 text-right font-mono-tech">{stationB[ax].toFixed(1)}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  <div className="space-y-1.5 border-t border-slate-200 pt-1.5">
                    <button
                      onClick={onToggleCounterbalance}
                      className={`w-full flex justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                        counterbalanceActive
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-red-50 border-red-300 text-[#DC2626]'
                      }`}
                    >
                      <span>Counterbalance</span>
                      <span>{counterbalanceActive ? 'ACTIVE' : 'BYPASSED'}</span>
                    </button>
                    <button
                      onClick={onToggleDeflectionComp}
                      className={`w-full flex justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                        deflectionCompEnabled
                          ? 'bg-sky-50 border-sky-300 text-sky-900'
                          : 'bg-amber-50 border-amber-300 text-amber-800'
                      }`}
                    >
                      <span>Deflection Comp</span>
                      <span>{deflectionCompEnabled ? 'ON (±0.2mm)' : 'OFF'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT PANEL: LIVE TELEMETRY & COATING / CIVIL READOUT */}
          <div className="pointer-events-auto hud-glass flex max-h-full w-80 flex-col gap-2 overflow-y-auto rounded-xl p-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <div className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                <Activity size={14} className="text-[#EA580C]" />
                <span>TELEMETRY</span>
              </div>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-mono-tech font-bold border ${
                  eStopActive || anyAlert
                    ? 'bg-red-50 text-[#DC2626] border-red-300'
                    : mode === 'TEACH'
                    ? 'bg-sky-50 text-sky-700 border-sky-300'
                    : 'bg-emerald-50 text-[#059669] border-emerald-300'
                }`}
              >
                {eStopActive
                  ? 'E-STOP'
                  : roomCollision
                  ? 'ROOM BREACH'
                  : collisionDetected
                  ? 'COLLISION'
                  : dynamics.torqueOverload
                  ? 'OVERLOAD'
                  : mode === 'TEACH'
                  ? 'MANUAL JOG'
                  : cycleState}
              </span>
            </div>

            <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono-tech">
              <div className="flex items-center gap-1 rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 flex-1">
                <span className="text-slate-500">CYCLE:</span>
                <span className="font-bold">{cycleTimeSec.toFixed(1)}s</span>
                <span className="text-slate-400 ml-auto">#{completedCycles}</span>
              </div>
              <div
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 font-semibold ${
                  anyAlert
                    ? 'bg-red-50 border-red-300 text-[#DC2626]'
                    : nearSingularity || limitHit
                    ? 'bg-amber-50 border-amber-300 text-[#D97706]'
                    : 'bg-emerald-50 border-emerald-300 text-[#059669]'
                }`}
              >
                {anyAlert || nearSingularity || limitHit ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />}
                <span>{anyAlert ? 'ALERT' : limitHit ? 'LIMIT' : nearSingularity ? 'SINGULARITY' : 'PASS'}</span>
              </div>
            </div>

            {(collisionReason || roomCollisionReason) && (
              <div className="rounded-lg bg-red-50 border border-red-300 px-2 py-1.5 text-[10px] font-mono-tech font-bold text-[#DC2626]">
                ⚠ {roomCollisionReason || collisionReason}
              </div>
            )}

            {/* Architectural Wall Painting Telemetry (Use Case B) */}
            {useCaseId === 'ARCH_PAINT_8AX' && (
              <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2 grid grid-cols-2 gap-1.5 font-mono-tech text-center">
                <div className="rounded bg-white border border-sky-200 py-1">
                  <div className="text-[9px] text-sky-700 font-bold">AREA COATED</div>
                  <div className="text-sm font-bold text-[#0F172A]">{areaCoatedM2.toFixed(2)} m²</div>
                </div>
                <div className="rounded bg-white border border-sky-200 py-1">
                  <div className="text-[9px] text-emerald-700 font-bold">UNIFORMITY</div>
                  <div className="text-sm font-bold text-[#059669]">{filmUniformityPct.toFixed(1)}%</div>
                </div>
              </div>
            )}

            {/* TCP Coordinates */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1">
              <div className="flex justify-between text-[10px] text-slate-500 uppercase font-bold">
                <span>World TCP (mm)</span>
                <span className="text-sky-700 font-mono-tech">v = {tcpSpeedMps.toFixed(2)} m/s</span>
              </div>
              <div className="grid grid-cols-3 gap-1 font-mono-tech text-center">
                <div className="rounded bg-white py-1 border border-slate-200">
                  <div className="text-[9px] font-bold text-[#DC2626]">X</div>
                  <div className="font-bold">{tcpMm.x.toFixed(0)}</div>
                </div>
                <div className="rounded bg-white py-1 border border-slate-200">
                  <div className="text-[9px] font-bold text-[#059669]">Y</div>
                  <div className="font-bold">{tcpMm.y.toFixed(0)}</div>
                </div>
                <div className="rounded bg-white py-1 border border-slate-200">
                  <div className="text-[9px] font-bold text-blue-600">Z</div>
                  <div className="font-bold">{tcpMm.z.toFixed(0)}</div>
                </div>
              </div>
            </div>

            {/* REQUIREMENTS COMPLIANCE & ENGINEERING ANALYSIS */}
            <div className="rounded-lg border border-slate-200 bg-white p-2 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F172A]">
                Requirements Compliance
              </div>
              {(() => {
                const ceilPass = !ceilingBreach && peakZMm <= requirements.ceilingHeightMm - 300;
                const dutyPass = dynamics.j2ServoDutyCyclePct < 75;
                const roiPass = estimatedCycleSec <= requirements.targetCycleSec + 0.5;
                const safetyPass = eStopDriftMm <= requirements.maxDriftLimitMm && !collisionDetected;
                const rows = [
                  {
                    label: `Ceiling (${peakZMm.toFixed(0)}/${requirements.ceilingHeightMm - 300}mm)`,
                    pass: ceilPass,
                    badge: ceilPass ? 'PASS' : 'BREACH',
                  },
                  {
                    label: `MTBF Duty (${dynamics.j2ServoDutyCyclePct.toFixed(0)}% < 75%)`,
                    pass: dutyPass,
                    badge: dutyPass ? 'PASS' : 'WARN',
                  },
                  {
                    label: `ROI (${estimatedCycleSec.toFixed(1)}s / ${estimatedJph} JPH)`,
                    pass: roiPass,
                    badge: roiPass ? 'PASS' : 'SLOW',
                  },
                  {
                    label: `24×M24 · SS1 (${eStopDriftMm.toFixed(0)}/${requirements.maxDriftLimitMm}mm)`,
                    pass: safetyPass,
                    badge: safetyPass ? 'PASS' : 'FAIL',
                  },
                ];
                return rows.map((r) => (
                  <div
                    key={r.label}
                    className="flex items-center justify-between text-[10px] font-mono-tech"
                  >
                    <span className="text-slate-600 truncate pr-1">{r.label}</span>
                    <span
                      className={`rounded px-1.5 py-0.2 font-bold border ${
                        r.pass
                          ? 'bg-emerald-50 text-[#059669] border-emerald-200'
                          : 'bg-red-50 text-[#DC2626] border-red-200'
                      }`}
                    >
                      {r.badge}
                    </span>
                  </div>
                ));
              })()}
            </div>

            {/* Civil & J2 Torque */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1 font-mono-tech text-[10.5px]">
              <div className="flex justify-between">
                <span className="text-slate-500">M_tilt (Peak {peakMetrics.peakBaseMomentKnm.toFixed(1)}):</span>
                <span className="font-bold">{(dynamics.baseOverturningMomentNm / 1000).toFixed(2)} kNm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Vertical Force F_z:</span>
                <span className="font-bold">{dynamics.foundationVerticalForceKn.toFixed(2)} kN</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1">
                <span className="font-semibold">Net J2 / {maxJ2TorqueKnm} kNm:</span>
                <span className={`font-bold ${dynamics.torqueOverload ? 'text-[#DC2626]' : 'text-[#EA580C]'}`}>
                  {(dynamics.j2NetServoTorqueNm / 1000).toFixed(2)} kNm ({dynamics.j2ServoDutyCyclePct.toFixed(0)}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cantilever Sag:</span>
                <span className="font-bold text-[#059669]">{dynamics.compensatedDeflectionMm.toFixed(2)} mm</span>
              </div>
            </div>

            {/* Oscilloscope */}
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <div className="mb-1 flex justify-between text-[9px] font-mono-tech">
                <span className="font-bold text-slate-500 uppercase">Live Oscilloscope</span>
                <div>
                  <span className="text-[#EA580C] mr-2">■ Torque</span>
                  <span className="text-sky-600">■ Speed</span>
                </div>
              </div>
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-18 rounded bg-slate-50 border border-slate-200">
                {torquePoints && <polyline fill="none" stroke="#EA580C" strokeWidth={1.8} points={torquePoints} />}
                {speedPoints && <polyline fill="none" stroke="#0284C7" strokeWidth={1.6} points={speedPoints} />}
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
                cameraPreset === cam.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={onToggleEnvelope}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border ${
              showEnvelope ? 'bg-sky-50 border-sky-300 text-sky-800' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Eye size={12} /> Envelope
          </button>
          <button
            onClick={onToggleSafetyFence}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border ${
              showSafetyFence ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <ShieldAlert size={12} /> Fence
          </button>
          <button
            onClick={onToggleTrail}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border ${
              showTrail ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Activity size={12} /> Trail
          </button>
          <button
            onClick={onToggleAxes}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border ${
              showAxes ? 'bg-indigo-50 border-indigo-300 text-indigo-800' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Compass size={12} /> Axes
          </button>
          <button
            onClick={onToggleDeflectionComp}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border ${
              deflectionCompEnabled ? 'bg-orange-50 border-orange-300 text-orange-800' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Wrench size={12} /> Sag Comp: {deflectionCompEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </div>
  );
};
