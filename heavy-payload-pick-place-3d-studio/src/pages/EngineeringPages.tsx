import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Gauge,
  Hammer,
  Package,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { USE_CASE_REGISTRY, UseCaseSpec } from '../data/useCaseRegistry';
import { ROBOT_SPECS, Vec3 } from '../engine/kinematics';
import {
  DEFAULT_STATION_A,
  DEFAULT_STATION_B,
  estimateCycleMetrics,
} from '../engine/workcellConfig';
import { generateEBOM, generateSiteBOQ } from '../engine/ebomBoqGenerator';
import { Stage2Architecture } from '../components/Stage2Architecture';
import { Stage3TradeOff } from '../components/Stage3TradeOff';
import { Stage4Verification } from '../components/Stage4Verification';

/* ========================================================================= */
/* 3D STUDIO PAGE                                                            */
/* ========================================================================= */
export const Studio3DPage: React.FC<{
  selectedUseCase: UseCaseSpec;
  onSelectUseCase: (uc: UseCaseSpec) => void;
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
}> = ({
  selectedUseCase,
  onSelectUseCase,
  roomDimsMm,
  payloadKg,
  gravityG,
  onTelemetrySync,
}) => {
  return (
    <div className="flex flex-col h-full overflow-hidden page-enter">
      <div className="bg-white border-b border-slate-200 px-5 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Active Simulation Cell:
          </span>
          <select
            value={selectedUseCase.id}
            onChange={(e) => {
              const found = USE_CASE_REGISTRY.find((u) => u.id === e.target.value);
              if (found) onSelectUseCase(found);
            }}
            className="h-8 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-bold text-slate-900"
          >
            {USE_CASE_REGISTRY.map((u) => (
              <option key={u.id} value={u.id}>
                {u.industry} — {u.name} ({u.archetype})
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-4 text-[11px] font-mono-tech text-slate-600 tabular-nums">
          <span>
            Room: <strong>{roomDimsMm.length}×{roomDimsMm.width}×{roomDimsMm.height} mm</strong>
          </span>
          <span>
            Payload: <strong>{payloadKg} kg</strong> ({gravityG.toFixed(1)}g)
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <Stage4Verification
          selectedUseCase={selectedUseCase}
          roomDimsMm={roomDimsMm}
          payloadKg={payloadKg}
          gravityG={gravityG}
          onTelemetrySync={onTelemetrySync}
        />
      </div>
    </div>
  );
};

/* ========================================================================= */
/* ENGINEERING SPECIFICATIONS PAGE                                           */
/* ========================================================================= */
export const SpecificationsPage: React.FC<{
  selectedUseCase: UseCaseSpec;
  roomDimsMm: { length: number; width: number; height: number };
  payloadKg: number;
  gravityG: number;
  onExportPdf: () => void;
}> = ({ selectedUseCase, roomDimsMm, payloadKg, gravityG, onExportPdf }) => {
  const { linkSpecsMm } = selectedUseCase;
  const horizReachMm = linkSpecsMm.a1 + linkSpecsMm.a2 + linkSpecsMm.d4 + linkSpecsMm.d6;
  const vertReachMm = linkSpecsMm.d1 + linkSpecsMm.a2 + linkSpecsMm.d4 + linkSpecsMm.d6;

  return (
    <div className="h-full overflow-y-auto bg-[#F8FAFC] p-6 page-enter">
      <div className="max-w-5xl mx-auto space-y-5 pb-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
              Engineering Specifications · {selectedUseCase.industry}
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">{selectedUseCase.name}</h1>
          </div>
          <button
            onClick={onExportPdf}
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2"
          >
            <FileText size={14} /> Export Spec & BOM (PDF)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Kinematic Link Offsets
            </h2>
            <div className="space-y-1.5 text-xs font-mono-tech">
              {[
                ['Base Height (d1)', `${linkSpecsMm.d1} mm`],
                ['Shoulder Offset (a1)', `${linkSpecsMm.a1} mm`],
                ['Lower Arm (a2)', `${linkSpecsMm.a2} mm`],
                ['Forearm (d4)', `${linkSpecsMm.d4} mm`],
                ['Wrist Flange (d6)', `${linkSpecsMm.d6} mm`],
                ['Max Horizontal Reach', `${horizReachMm} mm`],
                ['Max Vertical Reach', `${vertReachMm} mm`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-600">{k}</span>
                  <span className="font-bold text-slate-900">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Workload, Room & Safety
            </h2>
            <div className="space-y-1.5 text-xs font-mono-tech">
              {[
                ['Archetype / DoF', `${selectedUseCase.archetype} (${selectedUseCase.dof})`],
                ['Active Payload', `${payloadKg} kg (${gravityG.toFixed(2)}g)`],
                ['Manipulator Dry Mass', `${selectedUseCase.selfWeightKg} kg`],
                ['Repeatability', `±${selectedUseCase.repeatabilityMm} mm`],
                ['Room Boundary', `${roomDimsMm.length} × ${roomDimsMm.width} × ${roomDimsMm.height} mm`],
                ['Peak Power', `${selectedUseCase.powerArchitecture.peakPowerKw} kW`],
                ['Safety Standard', selectedUseCase.safetyStandard],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-600">{k}</span>
                  <span className="font-bold text-slate-900">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 font-bold text-sm text-slate-900">
            Axis Limits & Speed Ratings (J1–J6)
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="p-3">Axis</th>
                <th className="p-3">Motion</th>
                <th className="p-3">Min Limit</th>
                <th className="p-3">Max Limit</th>
                <th className="p-3">Max Speed</th>
                <th className="p-3">Max Accel</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono-tech">
              {ROBOT_SPECS.joints.map((j) => (
                <tr key={j.name} className="hover:bg-slate-50">
                  <td className="p-3 font-bold text-[#EA580C]">{j.name}</td>
                  <td className="p-3 font-sans text-slate-800">{j.label}</td>
                  <td className="p-3">{j.minDeg}°</td>
                  <td className="p-3">+{j.maxDeg}°</td>
                  <td className="p-3">{j.maxSpeedDegPerSec}°/s</td>
                  <td className="p-3">{j.maxAccelDegPerSec2}°/s²</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* SYSTEM ARCHITECTURE (7-LAYER + POWER/BUS + TRADE-OFFS)                    */
/* ========================================================================= */
export const ArchitecturePage: React.FC<{
  selectedUseCase: UseCaseSpec;
  roomDimsMm: { length: number; width: number; height: number };
  payloadKg: number;
  gravityG: number;
  onOpen3DStudio: () => void;
}> = ({ selectedUseCase, roomDimsMm, payloadKg, gravityG, onOpen3DStudio }) => {
  const sevenLayers = [
    { layer: 'Layer 1 · Industry & Process', val: `${selectedUseCase.industry} — ${selectedUseCase.name}` },
    { layer: 'Layer 2 · Room & Layout Envelope', val: `${roomDimsMm.length} × ${roomDimsMm.width} × ${roomDimsMm.height} mm` },
    { layer: 'Layer 3 · Workload & Gravity', val: `${payloadKg} kg Payload @ ${gravityG.toFixed(2)}g (${selectedUseCase.selfWeightKg} kg Dry Mass)` },
    { layer: 'Layer 4 · Kinematics & DoF', val: `${selectedUseCase.archetype} (${selectedUseCase.dof}), ±${selectedUseCase.repeatabilityMm} mm` },
    { layer: 'Layer 5 · Materials & Reducer', val: `${selectedUseCase.materials} | ${selectedUseCase.reducerType}` },
    { layer: 'Layer 6 · Power & Fieldbus', val: `${selectedUseCase.powerArchitecture.motorRail} | ${selectedUseCase.powerArchitecture.fieldbus}` },
    { layer: 'Layer 7 · Safety Compliance', val: selectedUseCase.safetyStandard },
  ];

  return (
    <div className="h-full overflow-y-auto bg-[#F8FAFC] page-enter">
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
            Seven-Layer Systems Engineering Architecture
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {sevenLayers.map((l) => (
              <div key={l.layer} className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="text-[10px] font-bold uppercase text-slate-500">{l.layer}</div>
                <div className="text-xs font-mono-tech font-bold text-slate-900 mt-1">{l.val}</div>
              </div>
            ))}
          </div>
        </div>

        <Stage2Architecture selectedUseCase={selectedUseCase} onProceedToStage3={onOpen3DStudio} />
        <Stage3TradeOff selectedUseCase={selectedUseCase} onProceedToStage4={onOpen3DStudio} />
      </div>
    </div>
  );
};

/* ========================================================================= */
/* BOM PAGE (UNPRICED EBOM & SITE BOQ)                                       */
/* ========================================================================= */
export const BomPage: React.FC<{
  selectedUseCase: UseCaseSpec;
  roomDimsMm: { length: number; width: number; height: number };
  payloadKg: number;
  onExportPdf: () => void;
}> = ({ selectedUseCase, roomDimsMm, payloadKg, onExportPdf }) => {
  const [tab, setTab] = useState<'EBOM' | 'BOQ'>('EBOM');
  const ebom = useMemo(() => generateEBOM(selectedUseCase, payloadKg), [selectedUseCase, payloadKg]);
  const boq = useMemo(() => generateSiteBOQ(selectedUseCase, roomDimsMm), [selectedUseCase, roomDimsMm]);

  return (
    <div className="h-full overflow-y-auto bg-[#F8FAFC] p-6 page-enter">
      <div className="max-w-6xl mx-auto space-y-5 pb-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
              Unpriced Technical Package · {selectedUseCase.name}
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-1">
              Engineering BOM (EBOM) & Site Execution BOQ
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg bg-slate-100 p-1 border border-slate-200">
              <button
                onClick={() => setTab('EBOM')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 ${
                  tab === 'EBOM' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <Package size={13} /> Engineering BOM
              </button>
              <button
                onClick={() => setTab('BOQ')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 ${
                  tab === 'BOQ' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <Hammer size={13} /> Site Execution BOQ
              </button>
            </div>
            <button
              onClick={onExportPdf}
              className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <FileText size={13} /> Export PDF
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          {tab === 'EBOM' ? (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="p-3">Level</th>
                  <th className="p-3">Part Number</th>
                  <th className="p-3">Component / Sub-Assembly</th>
                  <th className="p-3">Technical Spec</th>
                  <th className="p-3 text-right">Qty</th>
                  <th className="p-3">Unit</th>
                  <th className="p-3 text-right">Total Mass</th>
                  <th className="p-3">Sourcing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {ebom.items.map((item) => (
                  <tr key={item.level} className={item.isParent ? 'bg-slate-100/80 font-semibold' : 'bg-white'}>
                    <td className="p-3 font-mono-tech font-bold">{item.level}</td>
                    <td className="p-3 font-mono-tech text-orange-700">{item.partNumber}</td>
                    <td className="p-3">{item.component}</td>
                    <td className="p-3 font-mono-tech text-[11px] text-slate-600">{item.specification}</td>
                    <td className="p-3 font-mono-tech text-right">{item.qty}</td>
                    <td className="p-3">{item.unit}</td>
                    <td className="p-3 font-mono-tech text-right font-semibold">{item.totalMassKg.toFixed(1)} kg</td>
                    <td className="p-3">
                      <span className="rounded px-2 py-0.5 text-[10px] font-mono-tech bg-slate-100 border border-slate-200">
                        {item.sourcingClass}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="p-3">Item #</th>
                  <th className="p-3">Trade</th>
                  <th className="p-3">Work Item Description</th>
                  <th className="p-3">Unit</th>
                  <th className="p-3 text-right">Measured Qty</th>
                  <th className="p-3">Rate</th>
                  <th className="p-3">Remarks / Standard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {boq.items.map((item) => (
                  <tr key={item.itemNo} className="hover:bg-slate-50">
                    <td className="p-3 font-mono-tech font-bold">{item.itemNo}</td>
                    <td className="p-3 font-semibold text-sky-800">{item.trade}</td>
                    <td className="p-3">{item.description}</td>
                    <td className="p-3 font-mono-tech">{item.unit}</td>
                    <td className="p-3 font-mono-tech text-right font-bold">{item.measuredQty}</td>
                    <td className="p-3 font-mono-tech text-[10px] text-slate-500">{item.rate}</td>
                    <td className="p-3 font-mono-tech text-[11px] text-slate-600">{item.remarks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* ROI ANALYSIS PAGE (EXISTING CYCLE-TIME & JPH MODEL)                       */
/* ========================================================================= */
export const RoiPage: React.FC<{ selectedUseCase: UseCaseSpec }> = ({ selectedUseCase }) => {
  const [speedPct, setSpeedPct] = useState(85);
  const [opHoursYear, setOpHoursYear] = useState(6000);
  const [stationA] = useState<Vec3>(DEFAULT_STATION_A);
  const [stationB] = useState<Vec3>(DEFAULT_STATION_B);

  const metrics = useMemo(() => {
    if (selectedUseCase.id === 'auto-engine-assembly') {
      return estimateCycleMetrics(stationA, stationB, speedPct);
    }
    const cycle = selectedUseCase.targetCycleSec / (speedPct / 100);
    return {
      estimatedCycleSec: cycle,
      estimatedJph: Math.round(3600 / cycle),
    };
  }, [selectedUseCase, speedPct, stationA, stationB]);

  const annualCycles = metrics.estimatedJph * opHoursYear;

  return (
    <div className="h-full overflow-y-auto bg-[#F8FAFC] p-6 page-enter">
      <div className="max-w-5xl mx-auto space-y-5 pb-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
              Deterministic Cycle-Time & Throughput Model
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              ROI & Production Throughput — {selectedUseCase.name}
            </h1>
          </div>
          <TrendingUp size={28} className="text-[#059669]" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500">Single-Cycle Duration</div>
            <div className="text-3xl font-mono-tech font-bold text-slate-900 mt-2 tabular-nums">
              {metrics.estimatedCycleSec.toFixed(2)} s
            </div>
          </div>
          <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-5">
            <div className="text-xs font-semibold text-emerald-700">Projected Hourly Output</div>
            <div className="text-3xl font-mono-tech font-bold text-[#059669] mt-2 tabular-nums">
              {metrics.estimatedJph} JPH
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500">Projected Annual Cycles</div>
            <div className="text-3xl font-mono-tech font-bold text-slate-900 mt-2 tabular-nums">
              {annualCycles.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5"><Gauge size={14} className="text-sky-600" /> Speed Override</span>
              <span className="font-mono-tech font-bold">{speedPct}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={speedPct}
              onChange={(e) => setSpeedPct(Number(e.target.value))}
              className="scada-slider w-full"
            />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span>Operating Hours / Year</span>
              <span className="font-mono-tech font-bold">{opHoursYear} hrs</span>
            </div>
            <input
              type="range"
              min={2000}
              max={8000}
              step={500}
              value={opHoursYear}
              onChange={(e) => setOpHoursYear(Number(e.target.value))}
              className="scada-slider w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* TELEMETRY DASHBOARD PAGE                                                  */
/* ========================================================================= */
export const TelemetryPage: React.FC<{
  selectedUseCase: UseCaseSpec;
  telemetry: {
    peakJ2TorqueKnm: number;
    peakBaseMomentKnm: number;
    eStopDriftMm: number;
    ceilingBreach: boolean;
    torqueOverload: boolean;
    batteryPct: number;
  };
  onOpen3DStudio: () => void;
}> = ({ selectedUseCase, telemetry, onOpen3DStudio }) => {
  return (
    <div className="h-full overflow-y-auto bg-[#F8FAFC] p-6 page-enter">
      <div className="max-w-5xl mx-auto space-y-5 pb-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
              Live Physics & Safety Monitor
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              Engineering Telemetry — {selectedUseCase.name}
            </h1>
          </div>
          <button
            onClick={onOpen3DStudio}
            className="h-10 px-4 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold"
          >
            Run Live 3D Simulation
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { label: 'Peak J2 Shoulder Torque', value: `${telemetry.peakJ2TorqueKnm.toFixed(2)} kNm`, ok: !telemetry.torqueOverload },
            { label: 'Base Overturning Moment (M_tilt)', value: `${telemetry.peakBaseMomentKnm.toFixed(2)} kNm`, ok: true },
            { label: 'Cat-1 E-Stop Stopping Drift', value: `${telemetry.eStopDriftMm.toFixed(1)} mm`, ok: telemetry.eStopDriftMm <= 280 },
            { label: 'Room & Ceiling Clearance', value: telemetry.ceilingBreach ? 'BREACH' : 'PASS', ok: !telemetry.ceilingBreach },
            { label: 'Battery / Energy SoC', value: `${telemetry.batteryPct.toFixed(0)}%`, ok: telemetry.batteryPct > 20 },
            { label: 'Safety Standard', value: selectedUseCase.safetyStandard, ok: true },
          ].map((item) => (
            <div key={item.label} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{item.label}</span>
                {item.ok ? (
                  <CheckCircle2 size={16} className="text-[#059669]" />
                ) : (
                  <AlertTriangle size={16} className="text-[#DC2626]" />
                )}
              </div>
              <div className="text-xl font-mono-tech font-bold text-slate-900 tabular-nums">
                {item.value}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-3 text-xs text-slate-600">
          <Activity size={18} className="text-[#EA580C] shrink-0" />
          <span>
            Telemetry values reflect real-time 6-DOF kinematics, dynamics, and fault-injection states from the 3D Studio simulation loop.
          </span>
        </div>
      </div>
    </div>
  );
};
