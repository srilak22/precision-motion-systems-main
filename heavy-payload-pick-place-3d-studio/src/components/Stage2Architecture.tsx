import React from 'react';
import { ArrowRight, Cpu, Zap, Radio, Layers } from 'lucide-react';
import { UseCaseSpec } from '../data/useCaseRegistry';

interface Stage2ArchitectureProps {
  selectedUseCase: UseCaseSpec;
  onProceedToStage3: () => void;
}

export const Stage2Architecture: React.FC<Stage2ArchitectureProps> = ({
  selectedUseCase,
  onProceedToStage3,
}) => {
  const { powerArchitecture, safetyStandard, name, industry, dof } = selectedUseCase;

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 bg-[#F4F6F9]">
      <div className="hud-glass rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-bold uppercase text-[#EA580C]">
            Stage 2 · System Architecture & Electrical/Bus Topology
          </div>
          <h2 className="text-sm font-bold text-[#0F172A]">
            {industry} — {name} ({dof})
          </h2>
        </div>
        <button
          onClick={onProceedToStage3}
          className="flex items-center gap-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm"
        >
          Stage 3: Concept Trade-Off Matrix <ArrowRight size={14} />
        </button>
      </div>

      {/* Dynamic SVG Block Diagram */}
      <div className="hud-glass rounded-xl p-4">
        <svg viewBox="0 0 960 440" className="w-full h-auto rounded-lg bg-white border border-slate-200">
          {/* Clean Logic Power Rail */}
          <rect x="24" y="24" width="440" height="118" rx="10" fill="#F0F9FF" stroke="#0284C7" strokeWidth="2" />
          <text x="40" y="48" fontSize="13" fontWeight="700" fill="#0369A1">
            CLEAN LOGIC POWER RAIL (ISOLATED)
          </text>
          <text x="40" y="70" fontSize="11.5" fontFamily="monospace" fill="#0F172A">
            {powerArchitecture.logicRail}
          </text>
          <rect x="40" y="88" width="120" height="38" rx="6" fill="#FFFFFF" stroke="#BAE6FD" />
          <text x="100" y="111" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">Safety PLC ({safetyStandard.split(' ')[0]})</text>
          <rect x="176" y="88" width="128" height="38" rx="6" fill="#FFFFFF" stroke="#BAE6FD" />
          <text x="240" y="111" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">Abs. Encoders / IMU</text>
          <rect x="320" y="88" width="128" height="38" rx="6" fill="#FFFFFF" stroke="#BAE6FD" />
          <text x="384" y="111" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">LiDAR / F/T / Vision</text>

          {/* High-Power Actuator Rail */}
          <rect x="24" y="168" width="440" height="118" rx="10" fill="#FFF7ED" stroke="#EA580C" strokeWidth="2" />
          <text x="40" y="192" fontSize="13" fontWeight="700" fill="#C2410C">
            HIGH-POWER ACTUATOR RAIL ({powerArchitecture.peakPowerKw} kW PEAK)
          </text>
          <text x="40" y="214" fontSize="11.5" fontFamily="monospace" fill="#0F172A">
            {powerArchitecture.motorRail}
          </text>
          <rect x="40" y="232" width="130" height="38" rx="6" fill="#FFFFFF" stroke="#FED7AA" />
          <text x="105" y="255" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">Main Contactor / STO</text>
          <rect x="184" y="232" width="130" height="38" rx="6" fill="#FFFFFF" stroke="#FED7AA" />
          <text x="249" y="255" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">Servo / BLDC Drives</text>
          <rect x="328" y="232" width="120" height="38" rx="6" fill="#FFFFFF" stroke="#FED7AA" />
          <text x="388" y="255" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">Spring Brakes / Regen</text>

          {/* Communication Fieldbus Bridge */}
          <rect x="24" y="312" width="440" height="102" rx="10" fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
          <text x="40" y="336" fontSize="13" fontWeight="700" fill="#047857">
            REAL-TIME COMMUNICATION FIELDBUS
          </text>
          <text x="40" y="362" fontSize="12" fontWeight="700" fontFamily="monospace" fill="#0F172A">
            {powerArchitecture.fieldbus}
          </text>
          <text x="40" y="388" fontSize="11" fill="#334155">
            Deterministic cyclic sync · Dual-channel Safety over Bus · Zero-jitter PDO frames
          </text>

          {/* Arrows from Left to Software Stack */}
          <line x1="464" y1="83" x2="516" y2="83" stroke="#0284C7" strokeWidth="2.5" />
          <line x1="464" y1="227" x2="516" y2="227" stroke="#EA580C" strokeWidth="2.5" />
          <line x1="464" y1="363" x2="516" y2="363" stroke="#059669" strokeWidth="2.5" />

          {/* Software Control Layers */}
          <rect x="516" y="24" width="420" height="390" rx="10" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2" />
          <text x="536" y="50" fontSize="13" fontWeight="700" fill="#0F172A">
            SOFTWARE CONTROL STACK (4-TIER)
          </text>

          {[
            { y: 72, title: '1. HMI / Task Planner', desc: 'Recipe, Cycle State Machine, Alarms & Fleet UI', color: '#E0F2FE', border: '#0284C7' },
            { y: 156, title: '2. Kinematics & Dynamics Solver', desc: `DLS Jacobian IK, S-Curve Jerk Limiter, Sag Comp (${dof})`, color: '#FFEDD5', border: '#EA580C' },
            { y: 240, title: '3. 1 kHz Real-Time Deterministic Loop', desc: `Fieldbus Master (${powerArchitecture.fieldbus}) + Safety Watchdog`, color: '#D1FAE5', border: '#059669' },
            { y: 324, title: '4. Drive PID / FOC PWM Stage', desc: 'Current/Velocity/Position Cascaded Loops + Cat-1 SS1 Brake', color: '#EDE9FE', border: '#6D28D9' },
          ].map((tier) => (
            <g key={tier.title}>
              <rect x="536" y={tier.y} width="380" height="68" rx="8" fill={tier.color} stroke={tier.border} strokeWidth="1.5" />
              <text x="552" y={tier.y + 26} fontSize="12" fontWeight="700" fill="#0F172A">{tier.title}</text>
              <text x="552" y={tier.y + 46} fontSize="10.5" fontFamily="monospace" fill="#334155">{tier.desc}</text>
            </g>
          ))}
        </svg>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="hud-glass rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-sky-700 font-bold text-xs mb-1"><Cpu size={14} /> Logic Rail</div>
          <div className="text-[11px] font-mono-tech text-slate-700">{powerArchitecture.logicRail}</div>
        </div>
        <div className="hud-glass rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[#EA580C] font-bold text-xs mb-1"><Zap size={14} /> Actuator Bus</div>
          <div className="text-[11px] font-mono-tech text-slate-700">{powerArchitecture.motorRail}</div>
        </div>
        <div className="hud-glass rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[#059669] font-bold text-xs mb-1"><Radio size={14} /> Fieldbus</div>
          <div className="text-[11px] font-mono-tech text-slate-700">{powerArchitecture.fieldbus}</div>
        </div>
        <div className="hud-glass rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-indigo-700 font-bold text-xs mb-1"><Layers size={14} /> Safety Standard</div>
          <div className="text-[11px] font-mono-tech text-slate-700">{safetyStandard}</div>
        </div>
      </div>
    </div>
  );
};
