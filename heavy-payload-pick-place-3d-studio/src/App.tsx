import { useCallback, useRef, useState } from 'react';
import { ArrowRight, ClipboardList, FileText } from 'lucide-react';
import { USE_CASE_REGISTRY, UseCaseSpec } from './data/useCaseRegistry';
import { MassUnit } from './engine/workcellConfig';
import { exportFourStagePdf } from './engine/pdfExporter';
import { Stage1Requirements } from './components/Stage1Requirements';
import { Stage2Architecture } from './components/Stage2Architecture';
import { Stage3TradeOff } from './components/Stage3TradeOff';
import { Stage4Verification } from './components/Stage4Verification';
import { EbomBoqModal } from './components/EbomBoqModal';

type EngineeringStage = 1 | 2 | 3 | 4;

export function App() {
  const [selectedUseCase, setSelectedUseCase] = useState<UseCaseSpec>(USE_CASE_REGISTRY[2]);
  const [activeStage, setActiveStage] = useState<EngineeringStage>(1);
  const [ebomModalOpen, setEbomModalOpen] = useState(false);

  const [roomDimsMm, setRoomDimsMm] = useState(selectedUseCase.roomDimsMm);
  const [payloadKg, setPayloadKg] = useState(selectedUseCase.payloadKg.default);
  const [massUnit, setMassUnit] = useState<MassUnit>('kg');
  const [gravityG, setGravityG] = useState(1.0);

  const verificationRef = useRef({
    peakJ2TorqueKnm: 0,
    peakBaseMomentKnm: 0,
    eStopDriftMm: 0,
    ceilingBreach: false,
    torqueOverload: false,
    batteryPct: 96,
  });

  const handleSelectUseCase = (uc: UseCaseSpec) => {
    setSelectedUseCase(uc);
    setRoomDimsMm({ ...uc.roomDimsMm });
    setPayloadKg(uc.payloadKg.default);
    setMassUnit(uc.payloadKg.default >= 1000 ? 'ton' : 'kg');
    setGravityG(1.0);
  };

  const handleTelemetrySync = useCallback(
    (t: {
      peakJ2TorqueKnm: number;
      peakBaseMomentKnm: number;
      eStopDriftMm: number;
      ceilingBreach: boolean;
      torqueOverload: boolean;
      batteryPct: number;
    }) => {
      verificationRef.current = {
        peakJ2TorqueKnm: Math.max(verificationRef.current.peakJ2TorqueKnm, t.peakJ2TorqueKnm),
        peakBaseMomentKnm: Math.max(verificationRef.current.peakBaseMomentKnm, t.peakBaseMomentKnm),
        eStopDriftMm: t.eStopDriftMm,
        ceilingBreach: t.ceilingBreach,
        torqueOverload: t.torqueOverload,
        batteryPct: t.batteryPct,
      };
    },
    []
  );

  const handleExportPdf = () => {
    exportFourStagePdf(
      selectedUseCase,
      roomDimsMm,
      payloadKg,
      gravityG,
      verificationRef.current
    );
  };

  const tabs: { id: EngineeringStage; label: string }[] = [
    { id: 1, label: '1. Requirements' },
    { id: 2, label: '2. Architecture' },
    { id: 3, label: '3. Trade-Offs' },
    { id: 4, label: '4. 3D Sim' },
  ];

  const nextLabel =
    activeStage === 1
      ? 'Next: Architecture'
      : activeStage === 2
      ? 'Next: Trade-Offs'
      : activeStage === 3
      ? 'Next: 3D Sim'
      : null;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#F8FAFC] text-[#0F172A]">
      {/* UNIFIED SINGLE-ROW TOP NAVIGATION BAR (HEIGHT: 56px) */}
      <header className="bg-white border-b border-slate-200 px-5 h-14 flex items-center justify-between gap-4 shrink-0 z-30">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EA580C] text-white font-bold text-xs tracking-wider">
            IN
          </div>
          <span className="font-bold text-sm tracking-tight text-slate-900">
            INDUS STUDIO
          </span>
        </div>

        <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200">
          {tabs.map((t) => {
            const active = activeStage === t.id;
            const completed = t.id < activeStage;
            return (
              <button
                key={t.id}
                onClick={() => setActiveStage(t.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                {completed && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                )}
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setEbomModalOpen(true)}
            className="h-9 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition"
          >
            <ClipboardList size={14} className="text-orange-600" />
            <span>EBOM & Site BOQ</span>
          </button>
          <button
            onClick={handleExportPdf}
            className="h-9 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition"
          >
            <FileText size={14} className="text-slate-600" />
            <span>Spec & BOM (PDF)</span>
          </button>
          {nextLabel && (
            <button
              onClick={() => setActiveStage((s) => Math.min(4, s + 1) as EngineeringStage)}
              className="h-9 flex items-center gap-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 px-4 text-xs font-medium text-white transition"
            >
              <span>{nextLabel}</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-hidden relative">
        {activeStage === 1 && (
          <Stage1Requirements
            selectedUseCase={selectedUseCase}
            onSelectUseCase={handleSelectUseCase}
            roomDimsMm={roomDimsMm}
            onRoomDimsChange={setRoomDimsMm}
            payloadKg={payloadKg}
            onPayloadKgChange={setPayloadKg}
            massUnit={massUnit}
            onMassUnitChange={setMassUnit}
            gravityG={gravityG}
            onGravityGChange={setGravityG}
          />
        )}
        {activeStage === 2 && (
          <Stage2Architecture
            selectedUseCase={selectedUseCase}
            onProceedToStage3={() => setActiveStage(3)}
          />
        )}
        {activeStage === 3 && (
          <Stage3TradeOff
            selectedUseCase={selectedUseCase}
            onProceedToStage4={() => setActiveStage(4)}
          />
        )}
        {activeStage === 4 && (
          <Stage4Verification
            selectedUseCase={selectedUseCase}
            roomDimsMm={roomDimsMm}
            payloadKg={payloadKg}
            gravityG={gravityG}
            onTelemetrySync={handleTelemetrySync}
          />
        )}
      </main>

      <EbomBoqModal
        isOpen={ebomModalOpen}
        onClose={() => setEbomModalOpen(false)}
        selectedUseCase={selectedUseCase}
        roomDimsMm={roomDimsMm}
        payloadKg={payloadKg}
        onExportPdf={handleExportPdf}
      />
    </div>
  );
}

export default App;
