import React, { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import {
  Activity,
  ArrowRight,
  Box,
  ClipboardList,
  Cpu,
  Gamepad2,
  Layers,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  INDUSTRY_SECTORS,
  IndustrySector,
  USE_CASE_REGISTRY,
  UseCaseSpec,
} from '../data/useCaseRegistry';
import { DEFAULT_KINEMATIC_SPECS, JointAnglesDeg } from '../engine/kinematics';
import { ArticulatedArm } from '../robots/ArticulatedArm';
import { UseCaseVisual } from '../components/UseCaseVisual';
import { Reveal } from '../components/Reveal';
import { AppPage } from '../components/TopNav';

interface HomePageProps {
  onNavigate: (page: AppPage, sector?: 'All' | IndustrySector) => void;
  onSelectUseCaseDetail: (uc: UseCaseSpec) => void;
}

const StudioPreview3D: React.FC = () => {
  const [joints, setJoints] = useState<JointAnglesDeg>([15, 22, -18, 0, 48, 0]);
  const tRef = useRef(0);

  useFrame((_, delta) => {
    tRef.current += Math.min(0.05, delta);
    const t = tRef.current;
    setJoints([
      Math.sin(t * 0.45) * 42,
      24 + Math.sin(t * 0.7) * 18,
      -20 + Math.cos(t * 0.7) * 14,
      0,
      46 + Math.sin(t * 0.9) * 16,
      (t * 25) % 360,
    ]);
  });

  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.6, 0]}>
      <mesh receiveShadow position={[0, 0, -0.02]}>
        <boxGeometry args={[12, 12, 0.04]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.85} />
      </mesh>
      <gridHelper args={[10, 20, '#CBD5E1', '#E2E8F0']} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.002]} />
      <ArticulatedArm
        specs={DEFAULT_KINEMATIC_SPECS}
        jointsDeg={joints}
        hasCounterbalance
        gripperOpenRatio={0}
        payloadAttached
        collisionDetected={false}
        torqueOverload={false}
      />
    </group>
  );
};

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  onSelectUseCaseDetail,
}) => {
  const [sectorFilter, setSectorFilter] = useState<'All' | IndustrySector>('All');
  const visibleUseCases =
    sectorFilter === 'All'
      ? USE_CASE_REGISTRY
      : USE_CASE_REGISTRY.filter((u) => u.industry === sectorFilter);

  return (
    <div className="h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 page-enter">
      {/* ===================================================================== */}
      {/* SECTION 1: PHOTOREALISTIC HERO                                        */}
      {/* ===================================================================== */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-6 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-mono-tech font-bold text-[#EA580C]">
              INDUS-1000X · 5,350 mm REACH · 1,150 kg FLANGE LOAD
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
              Heavy Payload Pick & Place 3D Studio
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Industrial robotics visualization and systems engineering platform simulating 6-axis heavy articulated manipulators and multi-industry robotic cells with real-time 4×4 kinematics, Damped Least-Squares IK, hydropneumatic counterbalance dynamics, 7-layer architecture, and unpriced EBOM/BOQ generation.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onNavigate('USE_CASES', 'All')}
                className="h-11 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center gap-2 transition shadow-sm"
              >
                Explore Use Cases <ArrowRight size={16} />
              </button>
              <button
                onClick={() => onNavigate('STUDIO_3D')}
                className="h-11 px-6 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-semibold flex items-center gap-2 transition shadow-sm"
              >
                Explore 3D Studio <Box size={16} />
              </button>
            </div>
          </div>

          {/* Dominant Photorealistic Industrial Hero Visual */}
          <div className="lg:col-span-7 group relative rounded-2xl overflow-hidden border border-slate-200 shadow-md aspect-[16/10] bg-slate-900">
            <img
              src="/images/auto-engine-assembly.jpg"
              alt="INDUS-1000X Heavy Payload Industrial Robot in Factory"
              className="w-full h-full object-cover img-zoom"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-900/10 to-transparent" />
            <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3 text-white">
              <div>
                <div className="text-[10px] font-mono-tech uppercase tracking-widest text-orange-300 font-bold">
                  Industrial Installation · Automated Transfer Cell
                </div>
                <div className="text-lg font-bold tracking-tight">
                  1,000 kg Workpiece + 150 kg Parallel Clamp · 145 bar N₂ Counterbalance
                </div>
              </div>
              <span className="rounded-lg bg-white/15 backdrop-blur-md border border-white/25 px-3 py-1.5 text-xs font-mono-tech font-semibold">
                ISO 10218-1 PLe / SIL 3
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2: IMAGE-LED SYSTEM OVERVIEW                                  */}
      {/* ===================================================================== */}
      <section className="max-w-[1400px] mx-auto px-6 py-14 space-y-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
                System Overview
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                Core Manipulator & Workcell Specifications
              </h2>
            </div>
            <button
              onClick={() => onNavigate('SPECIFICATIONS')}
              className="text-xs font-semibold text-slate-700 hover:text-[#EA580C] flex items-center gap-1 transition"
            >
              View Full Specifications <ArrowRight size={14} />
            </button>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <Reveal className="lg:col-span-5">
            <div className="group h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative bg-slate-100">
              <img
                src="/images/overview-gripper.jpg"
                alt="Heavy-Duty End-of-Arm Tooling and Actuator"
                loading="lazy"
                className="w-full h-full object-cover img-zoom"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
              <div className="pointer-events-none absolute bottom-4 left-4 right-4 text-white">
                <div className="text-[10px] font-mono-tech uppercase tracking-wider text-orange-300 font-bold">
                  ISO 9409-1-A315 Interface
                </div>
                <div className="text-sm font-bold mt-0.5">
                  Heavy-Duty EOAT & Nabtesco RV Cycloidal Drive Train
                </div>
              </div>
            </div>
          </Reveal>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                label: 'Max Horizontal / Vertical Reach',
                value: '5,350 / 6,350 mm',
                sub: 'd1=1,450 · a1=450 · a2=2,400 · d4=2,150 · d6=350 mm',
              },
              {
                label: 'Payload & Flange Capacity',
                value: '1,000 kg / 1,150 kg',
                sub: '1,000 kg workpiece + 150 kg ISO 9409-1-A315 EOAT',
              },
              {
                label: 'Hydropneumatic Counterbalance',
                value: '145 bar · 44.0 kNm',
                sub: 'Closed-loop N₂ cylinder offsetting J2 static bending torque',
              },
              {
                label: 'Safety & Reliability',
                value: 'PLe / SIL 3 · 45,000 hr',
                sub: 'ISO 10218-1, 350 ms Cat-1 SS1 E-Stop, 24×M24 anchors',
              },
            ].map((card, i) => (
              <Reveal key={card.label} delayMs={i * 70}>
                <div className="studio-card h-full bg-white rounded-2xl border border-slate-200 p-5 space-y-2 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">{card.label}</div>
                  <div className="text-xl font-mono-tech font-bold text-slate-900 tabular-nums">
                    {card.value}
                  </div>
                  <div className="text-xs text-slate-600 leading-relaxed">{card.sub}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 3: USE CASE GALLERY (18 PHOTOREALISTIC CARDS)                 */}
      {/* ===================================================================== */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-[1400px] mx-auto px-6 space-y-7">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
                  Industrial Applications Gallery
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                  Explore Industrial Use Cases ({USE_CASE_REGISTRY.length})
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['All', ...INDUSTRY_SECTORS] as const).map((sec) => (
                  <button
                    key={sec}
                    onClick={() => setSectorFilter(sec)}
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
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleUseCases.map((uc, idx) => (
              <Reveal key={uc.id} delayMs={(idx % 6) * 55}>
                <div className="studio-card h-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between">
                  <div>
                    <UseCaseVisual useCase={uc} />
                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-mono-tech font-bold text-slate-500 uppercase">
                        <span>{uc.industry}</span>
                        <span className="text-[#EA580C]">{uc.dof}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{uc.name}</h3>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {uc.dofRationale}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 pb-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] font-mono-tech font-semibold text-slate-700 tabular-nums">
                      {uc.payloadKg.min}–{uc.payloadKg.max.toLocaleString()} kg
                    </span>
                    <button
                      onClick={() => onSelectUseCaseDetail(uc)}
                      className="text-xs font-semibold text-[#EA580C] hover:text-orange-700 flex items-center gap-1 transition"
                    >
                      Explore <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 4: LIVE INTERACTIVE 3D STUDIO PREVIEW                         */}
      {/* ===================================================================== */}
      <section className="max-w-[1400px] mx-auto px-6 py-14">
        <Reveal>
          <div className="bg-slate-900 rounded-3xl p-6 lg:p-10 text-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-lg">
            <div className="lg:col-span-5 space-y-5">
              <div className="text-xs font-bold uppercase tracking-widest text-orange-400">
                Interactive WebGL Digital Twin
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
                Explore the 3D Robotics Simulation Studio
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Interact directly with all 5 procedural robot archetypes inside live room clearance boundaries, run press-and-hold Teach Pendant jogging, and inject real-time faults including Payload Overload (+30%), Power Loss E-Stop, Ceiling Breach, and Duty/Battery Drain.
              </p>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {[
                  '5 Robot Archetypes',
                  'Room Clearance Guard',
                  'Fault-Injection Suite',
                  '6-DOF Jacobian IK',
                ].map((feat) => (
                  <div key={feat} className="rounded-lg bg-slate-800/90 border border-slate-700 px-3 py-2 font-semibold text-slate-200">
                    {feat}
                  </div>
                ))}
              </div>
              <button
                onClick={() => onNavigate('STUDIO_3D')}
                className="h-11 px-6 rounded-xl bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-2 transition shadow-sm"
              >
                Launch Full 3D Studio <ArrowRight size={15} />
              </button>
            </div>

            {/* Live Interactive 3D Simulation Viewport */}
            <div className="lg:col-span-7 h-[340px] sm:h-[400px] rounded-2xl overflow-hidden border border-slate-700 bg-[#F4F6F9] relative">
              <Canvas shadows dpr={[1, 2]} camera={{ position: [6.8, 3.4, 6.2], fov: 42 }}>
                <color attach="background" args={['#F4F6F9']} />
                <ambientLight intensity={0.7} />
                <hemisphereLight args={['#FFFFFF', '#CBD5E1', 0.6]} />
                <directionalLight position={[8, 12, 8]} intensity={1.3} castShadow />
                <StudioPreview3D />
                <OrbitControls enableZoom={false} enablePan={false} />
              </Canvas>
              <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-white/92 backdrop-blur border border-slate-200 px-3 py-1.5 text-[11px] font-mono-tech font-semibold text-slate-800">
                LIVE 3D SIMULATION · DRAG TO ORBIT
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 5: ENGINEERING & SYSTEM INFORMATION                           */}
      {/* ===================================================================== */}
      <section className="max-w-[1400px] mx-auto px-6 pb-14 space-y-6">
        <Reveal>
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
              Platform Modules
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Engineering & System Information
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              page: 'SPECIFICATIONS' as AppPage,
              icon: ShieldCheck,
              title: 'Engineering Specifications',
              desc: 'Link dimensions (d1–d6), joint limits & speeds (J1–J6), room envelope, and safety compliance.',
            },
            {
              page: 'ARCHITECTURE' as AppPage,
              icon: Cpu,
              title: 'Seven-Layer Architecture',
              desc: '7-layer systems engineering requirements, clean 24V logic vs. actuator power rails, and fieldbus.',
            },
            {
              page: 'PENDANT' as AppPage,
              icon: Gamepad2,
              title: 'Pendant Interface',
              desc: 'Press-and-hold J1–J6 manual teach pendant with continuous & step increments plus gripper control.',
            },
            {
              page: 'BOM' as AppPage,
              icon: ClipboardList,
              title: 'Bill of Materials (EBOM & BOQ)',
              desc: 'Unpriced hierarchical hardware EBOM and unpriced site execution BOQ with 4-section PDF export.',
            },
            {
              page: 'ROI' as AppPage,
              icon: TrendingUp,
              title: 'ROI Analysis',
              desc: 'Deterministic cycle-time (s) and hourly throughput (JPH) calculator based on station geometry.',
            },
            {
              page: 'TELEMETRY' as AppPage,
              icon: Activity,
              title: 'Live Telemetry',
              desc: 'Real-time J2 shoulder torque, base overturning moment (M_tilt), thermal duty, and E-Stop drift.',
            },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delayMs={i * 60}>
                <button
                  onClick={() => onNavigate(item.page)}
                  className="studio-card w-full h-full text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-orange-400 space-y-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center text-[#EA580C]">
                      <Icon size={18} />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900">{item.title}</h3>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                  <div className="text-xs font-semibold text-[#EA580C] flex items-center gap-1 pt-1">
                    Open Module <ArrowRight size={13} />
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 6: FOOTER                                                     */}
      {/* ===================================================================== */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-[1400px] mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Layers size={15} className="text-[#EA580C]" />
            <span>INDUS ROBOTICS · Heavy Payload Pick & Place 3D Studio</span>
          </div>
          <div className="flex flex-wrap gap-4 font-medium">
            {(
              [
                ['HOME', 'Home'],
                ['USE_CASES', 'Use Cases'],
                ['STUDIO_3D', '3D Studio'],
                ['SPECIFICATIONS', 'Specifications'],
                ['ARCHITECTURE', 'Architecture'],
                ['BOM', 'BOM'],
                ['ROI', 'ROI'],
                ['TELEMETRY', 'Telemetry'],
              ] as [AppPage, string][]
            ).map(([p, lbl]) => (
              <button key={p} onClick={() => onNavigate(p)} className="hover:text-slate-900 transition">
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
