import { useCallback, useRef, useState } from 'react';
import {
  IndustrySector,
  USE_CASE_REGISTRY,
  UseCaseSpec,
} from './data/useCaseRegistry';
import { exportFourStagePdf } from './engine/pdfExporter';
import { AppPage, TopNav } from './components/TopNav';
import { HomePage } from './pages/HomePage';
import { UseCaseDetailPage, UseCasesPage } from './pages/UseCasesPage';
import {
  ArchitecturePage,
  BomPage,
  RoiPage,
  SpecificationsPage,
  Studio3DPage,
  TelemetryPage,
} from './pages/EngineeringPages';
import { Stage4Verification } from './components/Stage4Verification';

export function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('HOME');
  const [sectorFilter, setSectorFilter] = useState<'All' | IndustrySector>('All');
  const [selectedUseCase, setSelectedUseCase] = useState<UseCaseSpec>(USE_CASE_REGISTRY[2]);
  const [roomDimsMm, setRoomDimsMm] = useState(selectedUseCase.roomDimsMm);
  const [payloadKg, setPayloadKg] = useState(selectedUseCase.payloadKg.default);
  const [gravityG, setGravityG] = useState(1.0);

  const [telemetryState, setTelemetryState] = useState({
    peakJ2TorqueKnm: 30.5,
    peakBaseMomentKnm: 158.0,
    eStopDriftMm: 0,
    ceilingBreach: false,
    torqueOverload: false,
    batteryPct: 96,
  });

  const verificationRef = useRef(telemetryState);

  const handleSelectUseCase = (uc: UseCaseSpec) => {
    setSelectedUseCase(uc);
    setRoomDimsMm({ ...uc.roomDimsMm });
    setPayloadKg(uc.payloadKg.default);
    setGravityG(1.0);
  };

  const handleNavigate = (page: AppPage, sector?: 'All' | IndustrySector) => {
    if (sector !== undefined) setSectorFilter(sector);
    setCurrentPage(page);
  };

  const handleSelectUseCaseDetail = (uc: UseCaseSpec) => {
    handleSelectUseCase(uc);
    setCurrentPage('USE_CASE_DETAIL');
  };

  const handleOpenIn3DStudio = (uc: UseCaseSpec) => {
    handleSelectUseCase(uc);
    setCurrentPage('STUDIO_3D');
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
      const next = {
        peakJ2TorqueKnm: Math.max(verificationRef.current.peakJ2TorqueKnm, t.peakJ2TorqueKnm),
        peakBaseMomentKnm: Math.max(verificationRef.current.peakBaseMomentKnm, t.peakBaseMomentKnm),
        eStopDriftMm: t.eStopDriftMm,
        ceilingBreach: t.ceilingBreach,
        torqueOverload: t.torqueOverload,
        batteryPct: t.batteryPct,
      };
      verificationRef.current = next;
      setTelemetryState(next);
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

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#F8FAFC] text-[#0F172A]">
      <TopNav currentPage={currentPage} onNavigate={handleNavigate} />

      <main className="flex-1 min-h-0 overflow-hidden relative">
        {currentPage === 'HOME' && (
          <HomePage
            onNavigate={handleNavigate}
            onSelectUseCaseDetail={handleSelectUseCaseDetail}
          />
        )}

        {currentPage === 'USE_CASES' && (
          <UseCasesPage
            sectorFilter={sectorFilter}
            onSectorFilterChange={setSectorFilter}
            onSelectUseCaseDetail={handleSelectUseCaseDetail}
          />
        )}

        {currentPage === 'USE_CASE_DETAIL' && (
          <UseCaseDetailPage
            useCase={selectedUseCase}
            onBack={() => setCurrentPage('USE_CASES')}
            onOpenIn3DStudio={handleOpenIn3DStudio}
          />
        )}

        {currentPage === 'STUDIO_3D' && (
          <Studio3DPage
            selectedUseCase={selectedUseCase}
            onSelectUseCase={handleSelectUseCase}
            roomDimsMm={roomDimsMm}
            payloadKg={payloadKg}
            gravityG={gravityG}
            onTelemetrySync={handleTelemetrySync}
          />
        )}

        {currentPage === 'SPECIFICATIONS' && (
          <SpecificationsPage
            selectedUseCase={selectedUseCase}
            roomDimsMm={roomDimsMm}
            payloadKg={payloadKg}
            gravityG={gravityG}
            onExportPdf={handleExportPdf}
          />
        )}

        {currentPage === 'ARCHITECTURE' && (
          <ArchitecturePage
            selectedUseCase={selectedUseCase}
            roomDimsMm={roomDimsMm}
            payloadKg={payloadKg}
            gravityG={gravityG}
            onOpen3DStudio={() => setCurrentPage('STUDIO_3D')}
          />
        )}

        {currentPage === 'PENDANT' && (
          <Stage4Verification
            selectedUseCase={selectedUseCase}
            roomDimsMm={roomDimsMm}
            payloadKg={payloadKg}
            gravityG={gravityG}
            onTelemetrySync={handleTelemetrySync}
          />
        )}

        {currentPage === 'BOM' && (
          <BomPage
            selectedUseCase={selectedUseCase}
            roomDimsMm={roomDimsMm}
            payloadKg={payloadKg}
            onExportPdf={handleExportPdf}
          />
        )}

        {currentPage === 'ROI' && <RoiPage selectedUseCase={selectedUseCase} />}

        {currentPage === 'TELEMETRY' && (
          <TelemetryPage
            selectedUseCase={selectedUseCase}
            telemetry={telemetryState}
            onOpen3DStudio={() => setCurrentPage('STUDIO_3D')}
          />
        )}
      </main>
    </div>
  );
}

export default App;
