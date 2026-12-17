import React, { useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { INDUSTRY_SECTORS, IndustrySector } from '../data/useCaseRegistry';

export type AppPage =
  | 'HOME'
  | 'USE_CASES'
  | 'USE_CASE_DETAIL'
  | 'STUDIO_3D'
  | 'SPECIFICATIONS'
  | 'ARCHITECTURE'
  | 'PENDANT'
  | 'BOM'
  | 'ROI'
  | 'TELEMETRY';

interface TopNavProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage, sectorFilter?: 'All' | IndustrySector) => void;
}

export const TopNav: React.FC<TopNavProps> = ({ currentPage, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const navLinkClass = (active: boolean) =>
    `px-3 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap flex items-center gap-1 ${
      active
        ? 'bg-slate-900 text-white'
        : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shrink-0">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          onClick={() => onNavigate('HOME')}
          className="flex items-center gap-2.5 text-left shrink-0"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EA580C] text-white font-bold text-xs tracking-wider shadow-sm">
            IN
          </div>
          <div>
            <div className="font-bold text-sm tracking-tight text-slate-900 leading-none">
              INDUS ROBOTICS
            </div>
            <div className="text-[10px] font-mono-tech text-slate-500 mt-0.5">
              HEAVY PAYLOAD 3D STUDIO
            </div>
          </div>
        </button>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1">
          <button onClick={() => onNavigate('HOME')} className={navLinkClass(currentPage === 'HOME')}>
            Home
          </button>

          {/* Use Cases Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown('USE_CASES')}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              onClick={() => onNavigate('USE_CASES', 'All')}
              className={navLinkClass(currentPage === 'USE_CASES' || currentPage === 'USE_CASE_DETAIL')}
            >
              Use Cases <ChevronDown size={13} />
            </button>
            {openDropdown === 'USE_CASES' && (
              <div className="absolute left-0 top-full pt-1 w-52 z-50">
                <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-1.5 space-y-0.5">
                  <button
                    onClick={() => {
                      onNavigate('USE_CASES', 'All');
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-100"
                  >
                    All 18 Use Cases
                  </button>
                  <div className="border-t border-slate-100 my-1" />
                  {INDUSTRY_SECTORS.map((sec) => (
                    <button
                      key={sec}
                      onClick={() => {
                        onNavigate('USE_CASES', sec);
                        setOpenDropdown(null);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    >
                      {sec}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => onNavigate('STUDIO_3D')}
            className={navLinkClass(currentPage === 'STUDIO_3D')}
          >
            3D Studio
          </button>

          <button
            onClick={() => onNavigate('SPECIFICATIONS')}
            className={navLinkClass(currentPage === 'SPECIFICATIONS')}
          >
            Engineering Specifications
          </button>

          {/* System Architecture Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown('ARCH')}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              onClick={() => onNavigate('ARCHITECTURE')}
              className={navLinkClass(currentPage === 'ARCHITECTURE' || currentPage === 'PENDANT')}
            >
              System Architecture <ChevronDown size={13} />
            </button>
            {openDropdown === 'ARCH' && (
              <div className="absolute left-0 top-full pt-1 w-52 z-50">
                <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-1.5 space-y-0.5">
                  <button
                    onClick={() => {
                      onNavigate('ARCHITECTURE');
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-100"
                  >
                    7-Layer & Power/Bus Architecture
                  </button>
                  <button
                    onClick={() => {
                      onNavigate('PENDANT');
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  >
                    Manual Teach Pendant
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* BOM & ROI Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown('BOM_ROI')}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              onClick={() => onNavigate('BOM')}
              className={navLinkClass(currentPage === 'BOM' || currentPage === 'ROI')}
            >
              BOM & ROI <ChevronDown size={13} />
            </button>
            {openDropdown === 'BOM_ROI' && (
              <div className="absolute left-0 top-full pt-1 w-52 z-50">
                <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-1.5 space-y-0.5">
                  <button
                    onClick={() => {
                      onNavigate('BOM');
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-100"
                  >
                    Bill of Materials (EBOM & BOQ)
                  </button>
                  <button
                    onClick={() => {
                      onNavigate('ROI');
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  >
                    ROI & Cycle-Time Analysis
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => onNavigate('TELEMETRY')}
            className={navLinkClass(currentPage === 'TELEMETRY')}
          >
            Telemetry
          </button>
        </nav>

        {/* Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onNavigate('STUDIO_3D')}
            className="h-10 px-4 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-semibold shadow-sm transition whitespace-nowrap"
          >
            Explore 3D Studio
          </button>
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden h-10 w-10 flex items-center justify-center rounded-lg border border-slate-200 text-slate-700"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {(
            [
              { id: 'HOME', label: 'Home' },
              { id: 'USE_CASES', label: 'Use Cases (18)' },
              { id: 'STUDIO_3D', label: '3D Studio' },
              { id: 'SPECIFICATIONS', label: 'Engineering Specifications' },
              { id: 'ARCHITECTURE', label: 'System Architecture' },
              { id: 'PENDANT', label: 'Pendant Interface' },
              { id: 'BOM', label: 'Bill of Materials (BOM)' },
              { id: 'ROI', label: 'ROI Analysis' },
              { id: 'TELEMETRY', label: 'Telemetry' },
            ] as { id: AppPage; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id);
                setMobileOpen(false);
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold ${
                currentPage === item.id ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
