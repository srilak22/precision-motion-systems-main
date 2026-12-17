import React, { useState } from 'react';
import { CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';
import {
  INDUSTRY_SECTORS,
  IndustrySector,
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
  const displayMass = Number(
    kgToDisplayUnit(payloadKg, massUnit).toFixed(massUnit === 'ton' ? 2 : 1)
  );

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#F4F6F9]">
      {/* Industry Filter Bar */}
      <div className="hud-glass rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-2">
            Sector ({USE_CASE_REGISTRY.length} Use Cases):
          </span>
          {(['All', ...INDUSTRY_SECTORS] as const).map((sec) => (
            <button
              key={sec}
              onClick={() => setFilter(sec)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition ${
                filter === sec
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        <button
          onClick={onProceedToStage2}
          className="flex items-center gap-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition"
        >
          Stage 2: Power & Bus Architecture <ArrowRight size={14} />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 7 cols: 18 Use Case Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 content-start">
          {filtered.map((uc) => {
            const active = uc.id === selectedUseCase.id;
            return (
              <button
                key={uc.id}
                onClick={() => onSelectUseCase(uc)}
                className={`text-left rounded-xl p-3 border transition ${
                  active
                    ? 'bg-white border-[#EA580C] ring-2 ring-orange-200 shadow-md'
                    : 'bg-white/90 border-slate-200 hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                    {uc.industry}
                  </span>
                  <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-mono-tech font-bold text-[#EA580C]">
                    {uc.archetype}
                  </span>
                </div>
                <div className="font-bold text-xs text-[#0F172A] leading-snug mb-1">
                  {uc.name}
                </div>
                <div className="text-[10px] font-mono-tech text-slate-500">
                  {uc.dof} · {uc.payloadKg.min}–{uc.payloadKg.max} kg
                </div>
              </button>
            );
          })}
        </div>

        {/* Right 5 cols: Active Use Case Spec & Editable Requirements */}
        <div className="lg:col-span-5 space-y-3">
          <div className="hud-glass rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase text-[#EA580C]">
                  {selectedUseCase.industry} · {selectedUseCase.archetype}
                </div>
                <h2 className="text-base font-bold text-[#0F172A]">{selectedUseCase.name}</h2>
              </div>
              <span className="flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[10px] font-mono-tech font-bold text-[#059669]">
                <ShieldCheck size={13} />
                {selectedUseCase.safetyStandard}
              </span>
            </div>

            {/* Key Ratios */}
            <div className="grid grid-cols-3 gap-2 text-center font-mono-tech">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                <div className="text-[9px] text-slate-500">PAYLOAD : WEIGHT</div>
                <div className="text-sm font-bold text-[#0F172A]">{payloadRatio} : 1</div>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                <div className="text-[9px] text-slate-500">REPEATABILITY</div>
                <div className="text-sm font-bold text-sky-700">±{selectedUseCase.repeatabilityMm} mm</div>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                <div className="text-[9px] text-slate-500">PEAK POWER</div>
                <div className="text-sm font-bold text-[#EA580C]">{selectedUseCase.powerArchitecture.peakPowerKw} kW</div>
              </div>
            </div>

            {/* DoF Rationale */}
            <div className="rounded-lg bg-sky-50/70 border border-sky-200 p-2.5 text-[11px] text-slate-700">
              <span className="font-bold text-sky-900">DoF Rationale ({selectedUseCase.dof}): </span>
              {selectedUseCase.dofRationale}
            </div>

            {/* Editable Room Dimensions */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase text-slate-500">
                Room Clearance Envelope (mm)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['length', 'width', 'height'] as const).map((k) => (
                  <div key={k}>
                    <div className="text-[10px] text-slate-500 capitalize">{k}</div>
                    <input
                      type="number"
                      step={500}
                      value={roomDimsMm[k]}
                      onChange={(e) =>
                        onRoomDimsChange({ ...roomDimsMm, [k]: Math.max(1500, Number(e.target.value) || 3000) })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono-tech text-xs font-bold"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Editable Payload, Gravity & Budget Cap */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Payload Mass
                </div>
                <div className="flex gap-1">
                  <input
                    type="number"
                    min={0}
                    step={massUnit === 'ton' ? 0.1 : 1}
                    value={displayMass}
                    onChange={(e) =>
                      onPayloadKgChange(Math.max(0, massToKg(Number(e.target.value) || 0, massUnit)))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono-tech text-xs font-bold"
                  />
                  <select
                    value={massUnit}
                    onChange={(e) => onMassUnitChange(e.target.value as MassUnit)}
                    className="rounded-lg border border-slate-300 bg-white px-1.5 py-1 font-mono-tech text-xs font-semibold"
                  >
                    <option value="kg">kg</option>
                    <option value="ton">ton</option>
                    <option value="lbs">lbs</option>
                    <option value="g">g</option>
                  </select>
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Gravity Multiplier (g)
                </div>
                <input
                  type="number"
                  step={0.1}
                  min={0.1}
                  max={3.0}
                  value={gravityG}
                  onChange={(e) => onGravityGChange(Math.max(0.05, Number(e.target.value) || 1.0))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono-tech text-xs font-bold"
                />
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
              <div className="flex justify-between items-center text-[10px]">
                <span className="font-bold uppercase text-slate-500">Target Budget Cap (INR)</span>
                <span className={`font-mono-tech font-bold flex items-center gap-1 ${withinBudget ? 'text-[#059669]' : 'text-[#DC2626]'}`}>
                  <CheckCircle2 size={12} />
                  {withinBudget ? 'WITHIN BUDGET' : 'EXCEEDS CAP'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step={500000}
                  value={budgetCapInr}
                  onChange={(e) => onBudgetCapChange(Math.max(50000, Number(e.target.value) || 1000000))}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono-tech text-xs font-bold"
                />
                <span className="font-mono-tech text-xs text-slate-600">
                  Est. BOQ: <strong>₹{totalBomInr.toLocaleString('en-IN')}</strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
