import React from 'react';
import { ArrowLeft, ArrowRight, Box, ShieldCheck } from 'lucide-react';
import {
  INDUSTRY_SECTORS,
  IndustrySector,
  USE_CASE_REGISTRY,
  UseCaseSpec,
} from '../data/useCaseRegistry';
import { UseCaseVisual } from '../components/UseCaseVisual';
import { Reveal } from '../components/Reveal';

interface UseCasesPageProps {
  sectorFilter: 'All' | IndustrySector;
  onSectorFilterChange: (s: 'All' | IndustrySector) => void;
  onSelectUseCaseDetail: (uc: UseCaseSpec) => void;
}

export const UseCasesPage: React.FC<UseCasesPageProps> = ({
  sectorFilter,
  onSectorFilterChange,
  onSelectUseCaseDetail,
}) => {
  const list =
    sectorFilter === 'All'
      ? USE_CASE_REGISTRY
      : USE_CASE_REGISTRY.filter((u) => u.industry === sectorFilter);

  return (
    <div className="h-full overflow-y-auto bg-[#F8FAFC] p-6 page-enter">
      <div className="max-w-[1400px] mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
              Multi-Industry Robotics Applications
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              Industrial Use Cases ({list.length})
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['All', ...INDUSTRY_SECTORS] as const).map((sec) => (
              <button
                key={sec}
                onClick={() => onSectorFilterChange(sec)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  sectorFilter === sec
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pb-8">
          {list.map((uc, idx) => (
            <Reveal key={uc.id} delayMs={(idx % 6) * 55}>
              <div className="studio-card h-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between">
                <div>
                  <UseCaseVisual useCase={uc} />
                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono-tech font-bold text-slate-500 uppercase">
                      <span>{uc.industry}</span>
                      <span className="text-[#EA580C]">{uc.archetype}</span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900">{uc.name}</h2>
                    <p className="text-xs text-slate-600 leading-relaxed">{uc.dofRationale}</p>
                  </div>
                </div>
                <div className="px-5 pb-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-mono-tech font-semibold text-slate-700 tabular-nums">
                    {uc.dof} · {uc.payloadKg.min}–{uc.payloadKg.max.toLocaleString()} kg
                  </span>
                  <button
                    onClick={() => onSelectUseCaseDetail(uc)}
                    className="rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white flex items-center gap-1 transition"
                  >
                    Explore Use Case <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  );
};

interface UseCaseDetailPageProps {
  useCase: UseCaseSpec;
  onBack: () => void;
  onOpenIn3DStudio: (uc: UseCaseSpec) => void;
}

export const UseCaseDetailPage: React.FC<UseCaseDetailPageProps> = ({
  useCase,
  onBack,
  onOpenIn3DStudio,
}) => {
  return (
    <div className="h-full overflow-y-auto bg-[#F8FAFC] p-6 page-enter">
      <div className="max-w-5xl mx-auto space-y-5 pb-8">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-1.5 shadow-sm transition"
        >
          <ArrowLeft size={14} /> Back to Use Cases
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 group">
              <UseCaseVisual useCase={useCase} aspectClass="aspect-[16/10] lg:h-full" />
            </div>
            <div className="lg:col-span-6 p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
                    {useCase.industry} · {useCase.archetype}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-mono-tech font-bold text-emerald-700">
                    <ShieldCheck size={12} /> {useCase.safetyStandard}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-slate-900">{useCase.name}</h1>
                <p className="text-xs text-slate-700 leading-relaxed">{useCase.dofRationale}</p>

                <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs font-mono-tech">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] text-slate-500">DEGREES OF FREEDOM</div>
                    <div className="font-bold text-slate-900 mt-0.5">{useCase.dof}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] text-slate-500">PAYLOAD / DRY MASS</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {useCase.payloadKg.default} kg / {useCase.selfWeightKg} kg
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] text-slate-500">ROOM ENVELOPE</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {useCase.roomDimsMm.length}×{useCase.roomDimsMm.width}×{useCase.roomDimsMm.height} mm
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] text-slate-500">REPEATABILITY</div>
                    <div className="font-bold text-slate-900 mt-0.5">±{useCase.repeatabilityMm} mm</div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onOpenIn3DStudio(useCase)}
                className="w-full h-11 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition shadow-sm"
              >
                <Box size={15} /> Open in 3D Studio Simulation
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
