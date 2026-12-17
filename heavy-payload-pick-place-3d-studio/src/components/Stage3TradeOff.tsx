import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { UseCaseSpec } from '../data/useCaseRegistry';

interface Stage3TradeOffProps {
  selectedUseCase: UseCaseSpec;
  onProceedToStage4: () => void;
}

export const Stage3TradeOff: React.FC<Stage3TradeOffProps> = ({
  selectedUseCase,
  onProceedToStage4,
}) => {
  const rows = [
    {
      criterion: 'Kinematics / DoF',
      selected: `${selectedUseCase.archetype} (${selectedUseCase.dof})`,
      alt1: '6-Axis Articulated (General)',
      alt2: '3-Axis Cartesian / SCARA',
      rationale: selectedUseCase.dofRationale,
    },
    {
      criterion: 'Transmission / Reducer',
      selected: selectedUseCase.reducerType,
      alt1: 'Spur / Timing Belt',
      alt2: 'Leadscrew / Worm Gear',
      rationale: `Selected for ±${selectedUseCase.repeatabilityMm} mm repeatability, zero-backlash stiffness, and shock-load survival.`,
    },
    {
      criterion: 'Structural Material',
      selected: selectedUseCase.materials,
      alt1: 'Mild Welded Steel',
      alt2: 'Full Carbon Composite',
      rationale: `Balances stiffness-to-inertia ratio (${selectedUseCase.payloadKg.default} kg payload vs ${selectedUseCase.selfWeightKg} kg self-weight) & cost.`,
    },
    {
      criterion: 'Safety & Compliance',
      selected: selectedUseCase.safetyStandard,
      alt1: 'Basic E-Stop Relay (PLb)',
      alt2: 'Full Physical Caging Only',
      rationale: `Meets mandatory regulatory certification for ${selectedUseCase.industry} (${selectedUseCase.name}).`,
    },
  ];

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#F4F6F9]">
      <div className="hud-glass rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-bold uppercase text-[#EA580C]">
            Stage 3 · Concept Design & Trade-Off Matrix
          </div>
          <h2 className="text-sm font-bold text-[#0F172A]">
            {selectedUseCase.name} — Architecture Selection Justification
          </h2>
        </div>
        <button
          onClick={onProceedToStage4}
          className="flex items-center gap-1.5 rounded-lg bg-[#059669] hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm"
        >
          Stage 4: Launch 3D Verification & Fault Tests <ArrowRight size={14} />
        </button>
      </div>

      <div className="hud-glass rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-900 text-white">
              <th className="p-3 font-bold">Engineering Dimension</th>
              <th className="p-3 font-bold text-emerald-300">Selected Baseline (Optimal)</th>
              <th className="p-3 font-semibold text-slate-300">Alternative A</th>
              <th className="p-3 font-semibold text-slate-300">Alternative B</th>
              <th className="p-3 font-bold">Trade-Off Rationale</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {rows.map((r) => (
              <tr key={r.criterion} className="hover:bg-slate-50/80">
                <td className="p-3 font-bold text-[#0F172A]">{r.criterion}</td>
                <td className="p-3 font-mono-tech font-bold text-[#059669] bg-emerald-50/40">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 size={13} /> {r.selected}
                  </span>
                </td>
                <td className="p-3 text-slate-500">{r.alt1}</td>
                <td className="p-3 text-slate-500">{r.alt2}</td>
                <td className="p-3 text-slate-700 leading-relaxed">{r.rationale}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
