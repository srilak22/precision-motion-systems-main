import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Search, ShieldCheck } from 'lucide-react';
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
}

const ARCHETYPE_BADGE_STYLES: Record<RobotArchetype, string> = {
  ARTICULATED: 'bg-orange-50 text-orange-700 border-orange-200',
  DELTA: 'bg-blue-50 text-blue-700 border-blue-200',
  SCARA: 'bg-teal-50 text-teal-700 border-teal-200',
  GANTRY: 'bg-violet-50 text-violet-700 border-violet-200',
  MOBILE_AMR: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  EXOSKELETON: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

const ARCHETYPE_LEGEND: { label: string; dot: string }[] = [
  { label: 'Articulated', dot: 'bg-orange-500' },
  { label: 'Delta', dot: 'bg-blue-500' },
  { label: 'SCARA', dot: 'bg-teal-500' },
  { label: 'Gantry', dot: 'bg-violet-500' },
  { label: 'Mobile AMR', dot: 'bg-emerald-500' },
  { label: 'Exoskeleton', dot: 'bg-indigo-500' },
];

function shortDof(dof: string): string {
  return dof.replace(/\s*\(.*?\)\s*/g, '').trim();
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
}) => {
  const [filter, setFilter] = useState<'All' | IndustrySector>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return USE_CASE_REGISTRY.filter((u) => {
      const matchSector = filter === 'All' || u.industry === filter;
      const matchQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.industry.toLowerCase().includes(q) ||
        u.archetype.toLowerCase().includes(q);
      return matchSector && matchQuery;
    });
  }, [filter, searchQuery]);

  const groupedBySector = useMemo(() => {
    const sectors = filter === 'All' ? INDUSTRY_SECTORS : [filter];
    return sectors
      .map((sec) => ({
        sector: sec,
        items: filteredList.filter((u) => u.industry === sec),
      }))
      .filter((g) => g.items.length > 0);
  }, [filter, filteredList]);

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
  const roomVolumeM3 = (
    (roomDimsMm.length * roomDimsMm.width * roomDimsMm.height) /
    1e9
  ).toFixed(1);

  return (
    <div className="flex h-full min-h-0 bg-[#F8FAFC]">
      {/* PANE 1: LEFT INDUSTRY & SEARCH RAIL (w-[220px]) */}
      <aside className="w-[220px] shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between p-3">
        <div className="space-y-3">
          {/* Search Input */}
          <div className="relative">
            <Search
              size={13}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 18 use cases..."
              className="w-full h-8 rounded-lg bg-slate-50 border border-slate-200 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 outline-none transition"
            />
          </div>

          {/* Sector Navigation List */}
          <div className="space-y-0.5">
            <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Industry Sectors
            </div>
            {(
              [
                { id: 'All', label: 'All Sectors', count: USE_CASE_REGISTRY.length },
                ...INDUSTRY_SECTORS.map((sec) => ({
                  id: sec,
                  label: sec,
                  count: USE_CASE_REGISTRY.filter((u) => u.industry === sec).length,
                })),
              ] as const
            ).map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setFilter(item.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition ${
                    active
                      ? 'bg-slate-100 text-slate-900 font-semibold border-l-2 border-orange-500'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="font-mono-tech text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-700 tabular-nums">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Archetype Legend */}
        <div className="border-t border-slate-100 pt-3 space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 px-1">
            Archetypes
          </div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 px-1">
            {ARCHETYPE_LEGEND.map((a) => (
              <div key={a.label} className="flex items-center gap-1.5 text-[10.5px] text-slate-600">
                <span className={`h-2 w-2 rounded-full shrink-0 ${a.dot}`} />
                <span className="truncate">{a.label}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* PANE 2: CENTER USE-CASE SELECTOR LIST (w-[340px]) */}
      <section className="w-[340px] shrink-0 border-r border-slate-200 bg-slate-50/50 overflow-y-auto p-3 space-y-4">
        {groupedBySector.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-600">
            No use cases match "{searchQuery}".
          </div>
        ) : (
          groupedBySector.map((group) => (
            <div key={group.sector}>
              <div className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-sm text-[10px] font-bold uppercase tracking-widest text-slate-500 px-2 py-1 mb-1">
                {group.sector}
              </div>
              {group.items.map((uc) => {
                const active = uc.id === selectedUseCase.id;
                return (
                  <button
                    key={uc.id}
                    onClick={() => onSelectUseCase(uc)}
                    className={`w-full text-left p-3 rounded-xl bg-white border transition-all mb-2 ${
                      active
                        ? 'border-orange-500 ring-2 ring-orange-500/15 bg-orange-50/40'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[13px] font-semibold text-slate-900 leading-tight">
                        {uc.name}
                      </span>
                      <span
                        className={`shrink-0 text-[9.5px] font-mono-tech font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${
                          ARCHETYPE_BADGE_STYLES[uc.archetype]
                        }`}
                      >
                        {uc.archetype}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono-tech text-slate-600 tabular-nums">
                      <span>{shortDof(uc.dof)}</span>
                      <span className="whitespace-nowrap font-semibold text-slate-700">
                        {uc.payloadKg.min}–{uc.payloadKg.max.toLocaleString()} kg
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ))
        )}
      </section>

      {/* PANE 3: RIGHT ENGINEERING INSPECTOR CANVAS (flex-1) */}
      <section className="flex-1 min-w-0 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {/* 1. Hero Identity Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-orange-600 mb-1">
                {selectedUseCase.industry} · {selectedUseCase.archetype} · {shortDof(selectedUseCase.dof)}
              </div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                {selectedUseCase.name}
              </h1>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0">
              <ShieldCheck size={14} />
              {selectedUseCase.safetyStandard}
            </span>
          </div>

          {/* 2. 4-Tile KPI Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                PAYLOAD : WEIGHT
              </div>
              <div className="mt-1 text-base font-mono-tech font-bold text-slate-900 tabular-nums whitespace-nowrap">
                {payloadRatio} : 1
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                REPEATABILITY
              </div>
              <div className="mt-1 text-base font-mono-tech font-bold text-slate-900 tabular-nums whitespace-nowrap">
                ±{selectedUseCase.repeatabilityMm} mm
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                PEAK POWER
              </div>
              <div className="mt-1 text-base font-mono-tech font-bold text-slate-900 tabular-nums whitespace-nowrap">
                {selectedUseCase.powerArchitecture.peakPowerKw} kW
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                PAYLOAD RANGE
              </div>
              <div className="mt-1 text-base font-mono-tech font-bold text-slate-900 tabular-nums whitespace-nowrap">
                {selectedUseCase.payloadKg.min}–{selectedUseCase.payloadKg.max.toLocaleString()} kg
              </div>
            </div>
          </div>

          {/* 3. Engineering Rationale Card */}
          <div className="border-l-4 border-orange-500 bg-white border border-slate-200 rounded-r-xl p-4">
            <div className="text-[10px] font-bold uppercase tracking-widest text-orange-600 mb-1">
              KINEMATIC & DoF RATIONALE
            </div>
            <p className="text-xs leading-relaxed text-slate-700">
              {selectedUseCase.dofRationale}
            </p>
          </div>

          {/* 4. Configuration Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Card A: Room Clearance & Physical Envelope */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Room Clearance & Envelope
                </span>
                <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-mono-tech font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                  Volume: {roomVolumeM3} m³
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {(['length', 'width', 'height'] as const).map((k) => (
                  <div key={k}>
                    <div className="text-[10px] font-semibold text-slate-600 capitalize mb-1">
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
                        className="w-full h-9 rounded-lg border border-slate-200 bg-slate-50/60 pl-2.5 pr-8 font-mono-tech text-xs font-bold text-slate-900 tabular-nums focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 outline-none transition"
                      />
                      <span className="pointer-events-none absolute right-2 text-[10px] font-mono-tech text-slate-500">
                        mm
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Card B: Workload & Gravity Parameters */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="text-xs font-bold text-slate-900">
                Workload & Gravity Parameters
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] font-semibold text-slate-600 mb-1">
                    Payload Mass
                  </div>
                  <div className="flex h-9 rounded-lg border border-slate-200 bg-slate-50/60 focus-within:bg-white focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/15 overflow-hidden transition">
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
                      className="border-l border-slate-200 bg-slate-100 px-2 font-mono-tech text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                    >
                      <option value="kg">kg</option>
                      <option value="ton">ton</option>
                      <option value="lbs">lbs</option>
                      <option value="g">g</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-semibold text-slate-600 mb-1">
                    Gravity Field
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step={0.1}
                      min={0.1}
                      max={3.0}
                      value={gravityG}
                      onChange={(e) =>
                        onGravityGChange(Math.max(0.05, Number(e.target.value) || 1.0))
                      }
                      className="w-16 h-9 rounded-lg border border-slate-200 bg-slate-50/60 px-2 font-mono-tech text-xs font-bold text-slate-900 tabular-nums focus:bg-white focus:border-orange-500 outline-none"
                    />
                    <div className="flex gap-1">
                      {[
                        { label: '1.0g', val: 1.0 },
                        { label: '0.38g', val: 0.38 },
                        { label: '1.5g', val: 1.5 },
                      ].map((g) => (
                        <button
                          key={g.label}
                          onClick={() => onGravityGChange(g.val)}
                          className={`h-9 px-2 rounded-lg border text-[10px] font-mono-tech font-bold transition ${
                            Math.abs(gravityG - g.val) < 0.01
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 5. Budget & BOQ Readiness Footer Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap md:flex-nowrap items-center justify-between gap-6">
            <div className="shrink-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Target Budget Cap (INR)
              </div>
              <input
                type="number"
                step={500000}
                value={budgetCapInr}
                onChange={(e) =>
                  onBudgetCapChange(Math.max(50000, Number(e.target.value) || 1000000))
                }
                className="w-40 h-9 rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 font-mono-tech text-xs font-bold text-slate-900 tabular-nums focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 outline-none"
              />
            </div>

            <div className="flex-1 min-w-[160px] space-y-1.5">
              <div className="flex justify-between text-[11px] font-mono-tech text-slate-600 tabular-nums">
                <span>BOQ / Cap Utilization</span>
                <span className="font-bold text-slate-800">{budgetUtilPct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200/70">
                <div
                  className={`h-full transition-all duration-300 ${
                    withinBudget ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${budgetUtilPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="text-[10px] font-semibold uppercase text-slate-500">
                  Est. BOQ
                </div>
                <div className="font-mono-tech text-base font-bold text-slate-900 tabular-nums whitespace-nowrap">
                  ₹{totalBomInr.toLocaleString('en-IN')}
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-mono-tech font-bold border whitespace-nowrap ${
                  withinBudget
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {withinBudget ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                {withinBudget ? 'WITHIN BUDGET' : 'OVER BUDGET'}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
