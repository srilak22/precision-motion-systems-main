import { useCallback, useRef, useState } from 'react';
import { FileText, Layers, Cpu, GitCompare, Box } from 'lucide-react';
import { USE_CASE_REGISTRY, UseCaseSpec } from './data/useCaseRegistry';
import { MassUnit } from './engine/workcellConfig';
import { exportFourStagePdf } from './engine/pdfExporter';
import { Stage1Requirements } from './components/Stage1Requirements';
import { Stage2Architecture } from './components/Stage2Architecture';
import { Stage3TradeOff } from './components/Stage3TradeOff';
import { Stage4Verification } from './components/Stage4Verification';

type EngineeringStage = 1 | 2 | 3 | 4;

export function App() {
  // Default to Heavy 1,000 kg Engine/Battery Pick & Place (index 2)
  const [selectedUseCase, setSelectedUseCase] = useState<UseCaseSpec>(USE_CASE_REGISTRY[2]);
  const [activeStage, setActiveStage] = useState<EngineeringStage>(1);

  // Editable Stage 1 Requirements State
  const [roomDimsMm, setRoomDimsMm] = useState(selectedUseCase.roomDimsMm);
  const [payloadKg, setPayloadKg] = useState(selectedUseCase.payloadKg.default);
  const [massUnit, setMassUnit] = useState<MassUnit>('kg');
  const [gravityG, setGravityG] = useState(1.0);
  const [budgetCapInr, setBudgetCapInr] = useState(15000000);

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
    const bomTotal = uc.bomItems.reduce((s, b) => s + b.qty * b.unitPriceInr, 0);
    setBudgetCapInr(Math.round(bomTotal * 1.15));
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
      budgetCapInr,
      verificationRef.current
    );
  };

  const tabs: { id: EngineeringStage; label: string; icon: typeof Layers }[] = [
    { id: 1, label: '1. Requirements & Problem', icon: Layers },
    { id: 2, label: '2. Power & Bus Architecture', icon: Cpu },
    { id: 3, label: '3. Concept & Trade-Offs', icon: GitCompare },
    { id: 4, label: '4. 3D Verification & Faults', icon: Box },
  ];

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#F4F6F9] text-[#0F172A]">
      {/* TOP-LEVEL 4-STAGE SYSTEMS ENGINEERING HEADER */}
      <header className="hud-glass z-30 flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 px-2.5 items-center justify-center rounded-lg bg-[#EA580C] text-white font-bold text-xs tracking-wider shadow-sm">
            INDUS
          </div>
          <div>
            <div className="font-bold text-sm tracking-tight text-[#0F172A]">
              INDUS ROBOTICS · 4-STAGE SYSTEMS ENGINEERING STUDIO
            </div>
            <div className="text-[10px] font-mono-tech text-slate-500">
              {selectedUseCase.industry} · {selectedUseCase.name} ({selectedUseCase.archetype} · {selectedUseCase.dof})
            </div>
          </div>
        </div>

        {/* 4-Stage Navigation Tabs */}
        <nav className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeStage === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveStage(t.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-white text-[#EA580C] shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon size={13} />
                {t.label}
              </button>
            );
          })}
        </nav>

        {/* Export 4-Stage Spec & BOM PDF */}
        <button
          onClick={handleExportPdf}
          className="flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition"
        >
          <FileText size={14} />
          Spec & BOM (PDF)
        </button>
      </header>

      {/* ACTIVE STAGE VIEWPORT */}
      <main className="flex-1 overflow-hidden relative">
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
            budgetCapInr={budgetCapInr}
            onBudgetCapChange={setBudgetCapInr}
            onProceedToStage2={() => setActiveStage(2)}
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
    </div>
  );
}

export default App;
