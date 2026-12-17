import React, { useMemo, useState } from 'react';
import { FileText, Hammer, Package, X } from 'lucide-react';
import { UseCaseSpec } from '../data/useCaseRegistry';
import { generateEBOM, generateSiteBOQ } from '../engine/ebomBoqGenerator';

interface EbomBoqModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedUseCase: UseCaseSpec;
  roomDimsMm: { length: number; width: number; height: number };
  payloadKg: number;
  onExportPdf: () => void;
}

export const EbomBoqModal: React.FC<EbomBoqModalProps> = ({
  isOpen,
  onClose,
  selectedUseCase,
  roomDimsMm,
  payloadKg,
  onExportPdf,
}) => {
  const [activeTab, setActiveTab] = useState<'EBOM' | 'BOQ'>('EBOM');

  const ebom = useMemo(
    () => generateEBOM(selectedUseCase, payloadKg),
    [selectedUseCase, payloadKg]
  );
  const boq = useMemo(
    () => generateSiteBOQ(selectedUseCase, roomDimsMm),
    [selectedUseCase, roomDimsMm]
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-orange-600">
              {selectedUseCase.industry} · {selectedUseCase.name}
            </div>
            <h2 className="text-base font-bold text-slate-900">
              Unpriced Engineering BOM (EBOM) & Site Execution BOQ
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab Switcher */}
            <div className="flex rounded-lg bg-slate-200/70 p-0.5 border border-slate-200">
              <button
                onClick={() => setActiveTab('EBOM')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'EBOM'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Package size={13} />
                Tab A: Engineering BOM (EBOM)
              </button>
              <button
                onClick={() => setActiveTab('BOQ')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'BOQ'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Hammer size={13} />
                Tab B: Site Execution BOQ
              </button>
            </div>

            <button
              onClick={onExportPdf}
              className="h-9 flex items-center gap-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 px-3.5 text-xs font-semibold text-white transition"
            >
              <FileText size={13} />
              Download 4-Section PDF
            </button>

            <button
              onClick={onClose}
              className="h-9 w-9 flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-auto p-4">
          {activeTab === 'EBOM' ? (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-900 text-white">
                <tr>
                  <th className="p-2.5 font-semibold">Level</th>
                  <th className="p-2.5 font-semibold">Part Number</th>
                  <th className="p-2.5 font-semibold">Component / Sub-Assembly</th>
                  <th className="p-2.5 font-semibold">Material / Technical Spec</th>
                  <th className="p-2.5 font-semibold text-right">Qty</th>
                  <th className="p-2.5 font-semibold">Unit</th>
                  <th className="p-2.5 font-semibold text-right">Unit Mass</th>
                  <th className="p-2.5 font-semibold text-right">Total Mass</th>
                  <th className="p-2.5 font-semibold">Sourcing</th>
                  <th className="p-2.5 font-semibold">Subsystem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {ebom.items.map((item) => (
                  <tr
                    key={item.level}
                    className={
                      item.isParent
                        ? 'bg-slate-100/80 font-semibold text-slate-900'
                        : 'bg-white hover:bg-slate-50 text-slate-700'
                    }
                  >
                    <td className="p-2.5 font-mono-tech font-bold text-slate-900 tabular-nums">
                      {item.level}
                    </td>
                    <td className="p-2.5 font-mono-tech text-[11px] text-orange-700 whitespace-nowrap">
                      {item.partNumber}
                    </td>
                    <td className="p-2.5">{item.component}</td>
                    <td className="p-2.5 font-mono-tech text-[11px] text-slate-600">
                      {item.specification}
                    </td>
                    <td className="p-2.5 font-mono-tech text-right tabular-nums">{item.qty}</td>
                    <td className="p-2.5 text-slate-600">{item.unit}</td>
                    <td className="p-2.5 font-mono-tech text-right tabular-nums whitespace-nowrap">
                      {item.unitMassKg.toFixed(1)} kg
                    </td>
                    <td className="p-2.5 font-mono-tech font-semibold text-right tabular-nums whitespace-nowrap">
                      {item.totalMassKg.toFixed(1)} kg
                    </td>
                    <td className="p-2.5">
                      <span className="rounded px-2 py-0.5 text-[10px] font-mono-tech font-semibold bg-slate-100 border border-slate-200 text-slate-700 whitespace-nowrap">
                        {item.sourcingClass}
                      </span>
                    </td>
                    <td className="p-2.5 text-[11px] text-slate-600 whitespace-nowrap">
                      {item.subsystem}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-900 text-white">
                <tr>
                  <th className="p-2.5 font-semibold">Item #</th>
                  <th className="p-2.5 font-semibold">Trade</th>
                  <th className="p-2.5 font-semibold">
                    Work Item Description (Incl. Material, Labor & Equipment Scope)
                  </th>
                  <th className="p-2.5 font-semibold">Unit</th>
                  <th className="p-2.5 font-semibold text-right">Measured Qty</th>
                  <th className="p-2.5 font-semibold">Rate</th>
                  <th className="p-2.5 font-semibold">Remarks / Standard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {boq.items.map((item) => (
                  <tr key={item.itemNo} className="hover:bg-slate-50 text-slate-700">
                    <td className="p-2.5 font-mono-tech font-bold text-slate-900 tabular-nums">
                      {item.itemNo}
                    </td>
                    <td className="p-2.5">
                      <span className="rounded px-2 py-0.5 text-[10px] font-semibold bg-sky-50 text-sky-800 border border-sky-200 whitespace-nowrap">
                        {item.trade}
                      </span>
                    </td>
                    <td className="p-2.5 text-slate-800">{item.description}</td>
                    <td className="p-2.5 font-mono-tech text-slate-600">{item.unit}</td>
                    <td className="p-2.5 font-mono-tech font-bold text-right text-slate-900 tabular-nums">
                      {item.measuredQty}
                    </td>
                    <td className="p-2.5">
                      <span className="rounded px-2 py-0.5 text-[10px] font-mono-tech bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap">
                        {item.rate}
                      </span>
                    </td>
                    <td className="p-2.5 font-mono-tech text-[11px] text-slate-600">
                      {item.remarks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Engineering Summary Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4 text-xs font-mono-tech">
          {activeTab === 'EBOM' ? (
            <>
              <div className="flex flex-wrap items-center gap-5 text-slate-700 tabular-nums">
                <span>
                  Total Dry Mass: <strong className="text-slate-900">{ebom.totalDryMassKg} kg</strong>
                </span>
                <span>
                  Unique Parts: <strong className="text-slate-900">{ebom.uniquePartCount}</strong>
                </span>
                <span>
                  Make vs. Buy:{' '}
                  <strong className="text-slate-900">
                    {ebom.makePct}% Make / {ebom.buyPct}% Buy
                  </strong>
                </span>
              </div>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-700">
                BOM Status: Release for RFQ / Engineering Review (Unpriced)
              </span>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-5 text-slate-700 tabular-nums">
                <span>
                  Total Measured Items: <strong className="text-slate-900">{boq.totalItems}</strong>
                </span>
                <span>
                  Trades Involved: <strong className="text-slate-900">{boq.tradesCount}</strong>
                </span>
              </div>
              <span className="rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-[11px] font-bold text-sky-800">
                BOQ Status: Issued for Tendering (Unpriced)
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
