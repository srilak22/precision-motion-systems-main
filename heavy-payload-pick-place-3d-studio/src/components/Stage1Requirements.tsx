import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import {
  INDUSTRY_SECTORS,
  IndustrySector,
  RobotArchetype,
  USE_CASE_REGISTRY,
  UseCaseSpec,
} from '../data/useCaseRegistry';
import { MassUnit, kgToDisplayUnit, massToKg } from '../engine/workcellConfig';

interface Stage1RequirementsProps {
  selectedUseCase: UseCaseSpec;
  onSelectUseCase: (uc: UseCaseSpec) => void;
  roomDimsMm: { length: number; width: number; height: number };
  onRoomDimsChange: (dims: { length: number; width: number; height: number }) => void;
  payloadKg: number;
  onPayloadKgChange: (kg: number) => void;
  massUnit: MassUnit;
  onMassUnitChange: (u: MassUnit) => void;
  gravityG: number;
  onGravityGChange: (g: number) => void;
  budgetCapInr: number;
  onBudgetCapChange: (inr: number) => void;
  onProceedToStage2: () => void;
}

const ARCHETYPE_BADGE_STYLES: Record<RobotArchetype, string> = {
  ARTICULATED: 'bg-orange-50 text-orange-700 border-orange-200',
  DELTA: 'bg-blue-50 text-blue-700 border-blue-200',
  SCARA: 'bg-teal-50 text-teal-700 border-teal-200',
  GANTRY: 'bg-violet-50 text-violet-700 border-violet-200',
  MOBILE_AMR: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  EXOSKELETON: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

export const Stage1Requirements: React.FC<Stage1RequirementsProps> = ({
  selectedUseCase,
  onSelectUseCase,
  roomDimsMm,
  onRoomDimsChange,
  payloadKg,
  onPayloadKgChange,
  massUnit,
  onMassUnitChange,
  gravityG,
  onGravityGChange,
  budgetCapInr,
  onBudgetCapChange,
  onProceedToStage2,
}) => {
  const [filter, setFilter] = useState<'All' | IndustrySector>('All');

  const filtered =
    filter === 'All'
      ? USE_CASE_REGISTRY
      : USE_CASE_REGISTRY.filter((u) => u.industry === filter);

  const payloadRatio = (payloadKg / Math.max(1, selectedUseCase.selfWeightKg)).toFixed(2);
  const totalBomInr = selectedUseCase.bomItems.reduce(
    (s, b) => s + b.qty * b.unitPriceInr,
    0
  );
  const withinBudget = totalBomInr <= budgetCapInr;
  const budgetUtilPct = Math.min(100, Math.round((totalBomInr / Math.max(1, budgetCapInr)) * 100));
  const displayMass = Number(
    kgToDisplayUnit(payloadKg, massUnit).toFixed(massUnit === 'ton' ? 2 : 1)
  );

  return (
    <div className="flex flex-col h-full bg-[#F4F6F9] px-4 pt-3 pb-2 gap-3 overflow-hidden">
      {/* Single-Row Sector Filter Bar + Stage 2 CTA */}
      <div className="bg-white rounded-xl border border-slate-200 px-3 py-2 shadow-sm flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mr-1.5">
            Sector ({USE_CASE_REGISTRY.length} Use Cases):
          </span>
          {(['All', ...INDUSTRY_SECTORS] as const).map((sec) => (
            <button
              key={sec}
              onClick={() => setFilter(sec)}
              className={`h-8 rounded-lg px-3 text-xs font-semibold border transition ${
                filter === sec
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        <button
          onClick={onProceedToStage2}
          className="h-9 flex items-center gap-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-700 px-4 text-xs font-bold text-white shadow-sm transition shrink-0"
        >
          <span>Stage 2: Power & Bus Architecture</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* 2-Column Split Workspace */}
      <div className="flex flex-col lg:flex-row gap-4 h-[calc(100vh-140px)] min-h-0">
        {/* Left Column: Independent Scrollable Use-Case Grid */}
        <div className="flex-1 min-w-0 overflow-y-auto pr-2 pb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 items-stretch">
            {filtered.map((uc) => {
              const active = uc.id === selectedUseCase.id;
              return (
                <button
                  key={uc.id}
                  onClick={() => onSelectUseCase(uc)}
                  className={`flex flex-col justify-between min-h-[112px] p-4 rounded-xl bg-white border text-left transition-all duration-150 ${
                    active
                      ? 'border-orange-500 ring-2 ring-orange-500/15 bg-orange-50/30 shadow-sm'
                      : 'border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50'
                  }`}
                >
                  <div>
                    {/* Row 1: Sector + Archetype */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {uc.industry}
                      </span>
                      <span
                        className={`text-[10px] font-mono-tech font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap ${
                          ARCHETYPE_BADGE_STYLES[uc.archetype]
                        }`}
                      >
                        {uc.archetype}
                      </span>
                    </div>

                    {/* Row 2: Title */}
                    <div className="text-[13.5px] font-semibold text-slate-900 leading-snug line-clamp-2">
                      {uc.name}
                    </div>
                  </div>

                  {/* Row 3: Structured Metrics Bar */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] font-mono-tech text-slate-600 tabular-nums">
                    <span className="truncate">{uc.dof}</span>
                    <span className="whitespace-nowrap font-semibold text-slate-700">
                      {uc.payloadKg.min}–{uc.payloadKg.max.toLocaleString()} kg
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Sticky Full-Height Inspector Panel */}
        <div className="w-full lg:w-[420px] shrink-0 overflow-y-auto pb-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col gap-5">
            {/* 1. Header Block */}
            <div className="space-y-2 border-b border-slate-100 pb-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-orange-600">
                  {selectedUseCase.industry} · {selectedUseCase.archetype}
                </span>
                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
                  <ShieldCheck size={12} />
                  {selectedUseCase.safetyStandard}
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight leading-snug">
                {selectedUseCase.name}
              </h2>
            </div>

            {/* 2. KPI Stat Strip */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-center">
                <div className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  PAYLOAD : WT
                </div>
                <div className="text-sm font-mono-tech font-bold text-slate-900 tabular-nums">
                  {payloadRatio} : 1
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-center">
                <div className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  REPEATABILITY
                </div>
                <div className="text-sm font-mono-tech font-bold text-slate-900 tabular-nums">
                  ±{selectedUseCase.repeatabilityMm} mm
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-center">
                <div className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  PEAK POWER
                </div>
                <div className="text-sm font-mono-tech font-bold text-slate-900 tabular-nums">
                  {selectedUseCase.powerArchitecture.peakPowerKw} kW
                </div>
              </div>
            </div>

            {/* 3. Engineering Rationale Callout */}
            <div className="border-l-[3px] border-orange-500 bg-slate-50/80 px-3.5 py-2.5 rounded-r-lg text-[12px] leading-relaxed text-slate-700">
              <span className="font-bold text-slate-900">DoF Rationale ({selectedUseCase.dof}): </span>
              {selectedUseCase.dofRationale}
            </div>

            {/* 4. Structured Input Form Controls */}
            <div className="space-y-4">
              {/* Room Clearance Envelope */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Room Clearance Envelope
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['length', 'width', 'height'] as const).map((k) => (
                    <div key={k}>
                      <div className="text-[10px] font-medium text-slate-600 capitalize mb-1">
                        {k}
                      </div>
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          step={500}
                          value={roomDimsMm[k]}
                          onChange={(e) =>
                            onRoomDimsChange({
                              ...roomDimsMm,
                              [k]: Math.max(1500, Number(e.target.value) || 3000),
                            })
                          }
                          className="w-full h-9 rounded-lg border border-slate-200 bg-slate-50/50 pl-2.5 pr-8 font-mono-tech text-xs font-bold text-slate-900 tabular-nums focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 outline-none transition"
                        />
                        <span className="pointer-events-none absolute right-2 text-[10px] font-mono-tech text-slate-500">
                          mm
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payload & Gravity Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Payload Mass
                  </div>
                  <div className="flex h-9 rounded-lg border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/15 overflow-hidden transition">
                    <input
                      type="number"
                      min={0}
                      step={massUnit === 'ton' ? 0.1 : 1}
                      value={displayMass}
                      onChange={(e) =>
                        onPayloadKgChange(
                          Math.max(0, massToKg(Number(e.target.value) || 0, massUnit))
                        )
                      }
                      className="w-full bg-transparent px-2.5 font-mono-tech text-xs font-bold text-slate-900 tabular-nums outline-none"
                    />
                    <select
                      value={massUnit}
                      onChange={(e) => onMassUnitChange(e.target.value as MassUnit)}
                      className="border-l border-slate-200 bg-slate-100/80 px-2 font-mono-tech text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                    >
                      <option value="kg">kg</option>
                      <option value="ton">ton</option>
                      <option value="lbs">lbs</option>
                      <option value="g">g</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Gravity Field
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type="number"
                      step={0.1}
                      min={0.1}
                      max={3.0}
                      value={gravityG}
                      onChange={(e) =>
                        onGravityGChange(Math.max(0.05, Number(e.target.value) || 1.0))
                      }
                      className="w-full h-9 rounded-lg border border-slate-200 bg-slate-50/50 pl-2.5 pr-10 font-mono-tech text-xs font-bold text-slate-900 tabular-nums focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 outline-none transition"
                    />
                    <span className="pointer-events-none absolute right-2 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-mono-tech font-bold text-slate-700">
                      {gravityG.toFixed(1)}g
                    </span>
                  </div>
                </div>
              </div>

              {/* Target Budget & Live BOQ Status Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    Target Budget Cap (INR)
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono-tech font-bold border ${
                      withinBudget
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                    }`}
                  >
                    {withinBudget ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
                    {withinBudget ? 'WITHIN BUDGET' : 'OVER BUDGET'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <input
                    type="number"
                    step={500000}
                    value={budgetCapInr}
                    onChange={(e) =>
                      onBudgetCapChange(Math.max(50000, Number(e.target.value) || 1000000))
                    }
                    className="w-36 h-9 rounded-lg border border-slate-200 bg-white px-2.5 font-mono-tech text-xs font-bold text-slate-900 tabular-nums focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 outline-none"
                  />
                  <div className="text-right">
                    <div className="text-[10px] text-slate-600">Est. BOQ</div>
                    <div className="font-mono-tech text-sm font-bold text-slate-900 tabular-nums">
                      ₹{totalBomInr.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {/* Budget Utilization Bar */}
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        withinBudget ? 'bg-emerald-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${budgetUtilPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-mono-tech text-slate-600 tabular-nums">
                    <span>Budget Utilization</span>
                    <span className="font-semibold">{budgetUtilPct}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
