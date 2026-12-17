import React from 'react';
import { UseCaseSpec } from '../data/useCaseRegistry';

interface UseCaseVisualProps {
  useCase: UseCaseSpec;
  className?: string;
}

/**
 * Precision CAD-style technical SVG visual tailored to each of the 18 use cases & 6 archetypes.
 * Guarantees 100% relevant, crisp, zero-broken-link industrial visuals.
 */
export const UseCaseVisual: React.FC<UseCaseVisualProps> = ({ useCase, className = '' }) => {
  const { archetype, id, industry } = useCase;

  const accent =
    archetype === 'ARTICULATED'
      ? '#EA580C'
      : archetype === 'DELTA'
      ? '#0284C7'
      : archetype === 'SCARA'
      ? '#0D9488'
      : archetype === 'GANTRY'
      ? '#7C3AED'
      : archetype === 'MOBILE_AMR'
      ? '#059669'
      : '#4F46E5';

  return (
    <div className={`relative w-full aspect-[16/10] bg-slate-50 overflow-hidden border-b border-slate-200 ${className}`}>
      <svg viewBox="0 0 400 250" className="w-full h-full">
        {/* Subtle CAD Grid Background */}
        <defs>
          <pattern id={`grid-${id}`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E2E8F0" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="400" height="250" fill="#F8FAFC" />
        <rect width="400" height="250" fill={`url(#grid-${id})`} />

        {/* Floor Datum Line */}
        <line x1="20" y1="215" x2="380" y2="215" stroke="#CBD5E1" strokeWidth="2" />

        {archetype === 'ARTICULATED' && (
          <g>
            {/* Heavy Pedestal */}
            <rect x="85" y="165" width="44" height="50" rx="3" fill="#1E293B" />
            <rect x="75" y="205" width="64" height="10" rx="2" fill="#334155" />
            {/* Turret & Shoulder */}
            <rect x="88" y="138" width="38" height="28" rx="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            {/* Counterbalance for Heavy 1000kg */}
            {id === 'auto-engine-assembly' && (
              <line x1="78" y1="155" x2="132" y2="108" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
            )}
            {/* Lower Arm */}
            <line x1="112" y1="145" x2="165" y2="75" stroke={accent} strokeWidth="14" strokeLinecap="round" />
            <line x1="112" y1="145" x2="165" y2="75" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
            {/* Upper Arm / Forearm */}
            <line x1="165" y1="75" x2="268" y2="96" stroke="#1E293B" strokeWidth="11" strokeLinecap="round" />
            <circle cx="112" cy="145" r="9" fill="#1E293B" />
            <circle cx="165" cy="75" r="8" fill={accent} />
            <circle cx="268" cy="96" r="6" fill="#1E293B" />

            {/* Application-specific EOAT & Workpiece */}
            {id === 'auto-welding' && (
              <g>
                <path d="M 272 96 L 294 118 L 286 122" stroke="#1E293B" strokeWidth="4" fill="none" />
                <circle cx="294" cy="122" r="7" fill="#F59E0B" opacity="0.7" />
                <line x1="282" y1="115" x2="306" y2="128" stroke="#EA580C" strokeWidth="2" />
                <rect x="275" y="130" width="85" height="85" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
              </g>
            )}
            {id === 'auto-painting' && (
              <g>
                <polygon points="274,96 318,78 318,114" fill="#0EA5E9" opacity="0.35" />
                <rect x="315" y="60" width="60" height="155" rx="4" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
                <rect x="315" y="75" width="8" height="45" fill="#0284C7" opacity="0.6" />
              </g>
            )}
            {id === 'auto-engine-assembly' && (
              <g>
                <rect x="255" y="114" width="64" height="32" rx="3" fill="#475569" stroke="#1E293B" strokeWidth="1.5" />
                <rect x="265" y="165" width="90" height="50" rx="3" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
              </g>
            )}
            {(id === 'wh-palletizing' || id === 'hc-surgery' || id === 'tx-sewing-arm' || id === 'dom-cobot') && (
              <g>
                <rect x="262" y="112" width="48" height="32" rx="3" fill={accent} opacity="0.25" stroke={accent} strokeWidth="1.5" />
                <rect x="250" y="165" width="95" height="50" rx="3" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
              </g>
            )}
          </g>
        )}

        {archetype === 'DELTA' && (
          <g>
            {/* Overhead Portal */}
            <rect x="90" y="38" width="220" height="14" rx="3" fill="#1E293B" />
            <line x1="100" y1="52" x2="100" y2="215" stroke="#64748B" strokeWidth="4" />
            <line x1="300" y1="52" x2="300" y2="215" stroke="#64748B" strokeWidth="4" />
            {/* 3 Parallel Rods */}
            <line x1="145" y1="52" x2="185" y2="145" stroke={accent} strokeWidth="3.5" />
            <line x1="200" y1="52" x2="200" y2="145" stroke="#1E293B" strokeWidth="3.5" />
            <line x1="255" y1="52" x2="215" y2="145" stroke={accent} strokeWidth="3.5" />
            {/* Effector */}
            <rect x="178" y="145" width="44" height="12" rx="3" fill={accent} />
            {/* Conveyor */}
            <rect x="115" y="182" width="170" height="24" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
            <rect x="155" y="170" width="22" height="12" rx="2" fill="#0284C7" />
            <rect x="215" y="170" width="22" height="12" rx="2" fill="#0284C7" />
          </g>
        )}

        {archetype === 'SCARA' && (
          <g>
            <rect x="95" y="115" width="38" height="100" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
            <rect x="102" y="95" width="110" height="22" rx="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            <rect x="195" y="78" width="95" height="20" rx="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            <circle cx="205" cy="96" r="8" fill={accent} />
            <line x1="278" y1="68" x2="278" y2="148" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
            {/* Vial Tray */}
            <rect x="240" y="165" width="100" height="50" rx="3" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
            <rect x="256" y="150" width="12" height="15" rx="2" fill={accent} opacity="0.7" />
            <rect x="276" y="150" width="12" height="15" rx="2" fill={accent} opacity="0.7" />
            <rect x="296" y="150" width="12" height="15" rx="2" fill={accent} opacity="0.7" />
          </g>
        )}

        {archetype === 'GANTRY' && (
          <g>
            {/* Overhead Bridge */}
            <rect x="65" y="155" width="270" height="60" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
            <line x1="75" y1="65" x2="75" y2="155" stroke="#1E293B" strokeWidth="6" />
            <line x1="325" y1="65" x2="325" y2="155" stroke="#1E293B" strokeWidth="6" />
            <rect x="65" y="58" width="270" height="14" rx="2" fill="#1E293B" />
            {/* Carriage & Z-Quill */}
            <rect x="175" y="52" width="44" height="28" rx="4" fill={accent} />
            <line x1="197" y1="80" x2="197" y2="142" stroke="#64748B" strokeWidth="6" />
            <circle cx="197" cy="146" r="5" fill={accent} />
          </g>
        )}

        {archetype === 'MOBILE_AMR' && (
          <g>
            {id === 'dom-vacuum' ? (
              <g>
                <ellipse cx="200" cy="195" rx="58" ry="18" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
                <circle cx="200" cy="182" r="10" fill={accent} />
              </g>
            ) : (
              <g>
                <rect x="125" y="156" width="150" height="40" rx="8" fill="#1E293B" />
                <rect x="135" y="146" width="130" height="12" rx="3" fill={accent} />
                <circle cx="155" cy="202" r="13" fill="#475569" stroke="#0F172A" strokeWidth="2" />
                <circle cx="245" cy="202" r="13" fill="#475569" stroke="#0F172A" strokeWidth="2" />
                <rect x="150" y="96" width="100" height="50" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
                <circle cx="258" cy="140" r="6" fill="#0284C7" />
              </g>
            )}
          </g>
        )}

        {archetype === 'EXOSKELETON' && (
          <g>
            <rect x="175" y="65" width="50" height="22" rx="4" fill="#1E293B" />
            <line x1="185" y1="87" x2="175" y2="145" stroke={accent} strokeWidth="9" strokeLinecap="round" />
            <line x1="175" y1="145" x2="182" y2="205" stroke="#64748B" strokeWidth="7" strokeLinecap="round" />
            <line x1="215" y1="87" x2="225" y2="145" stroke={accent} strokeWidth="9" strokeLinecap="round" />
            <line x1="225" y1="145" x2="218" y2="205" stroke="#64748B" strokeWidth="7" strokeLinecap="round" />
            <circle cx="175" cy="145" r="7" fill="#1E293B" />
            <circle cx="225" cy="145" r="7" fill="#1E293B" />
          </g>
        )}

        {/* Corner Technical Tag */}
        <rect x="14" y="14" width="110" height="22" rx="5" fill="#FFFFFF" stroke="#E2E8F0" />
        <text x="24" y="29" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#334155">
          {industry.toUpperCase()}
        </text>
      </svg>
    </div>
  );
};
