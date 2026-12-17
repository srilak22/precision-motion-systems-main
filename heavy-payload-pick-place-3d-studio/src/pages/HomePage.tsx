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
import { AppPage } from '../components/TopNav';

interface HomePageProps {
  onNavigate: (page: AppPage, sector?: 'All' | IndustrySector) => void;
  onSelectUseCaseDetail: (uc: UseCaseSpec) => void;
}

const HeroRobotPreview: React.FC = () => {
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
    <div className="h-full overflow-y-auto bg-[#F8FAFC] text-slate-900">
      {/* ===================================================================== */}
      {/* SECTION 1: HERO                                                       */}
      {/* ===================================================================== */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-mono-tech font-bold text-[#EA580C]">
              INDUS-1000X · 5,350 mm REACH · 1,150 kg FLANGE LOAD
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
              Heavy Payload Pick & Place 3D Studio
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              An industrial robotics systems engineering platform simulating 6-axis heavy articulated manipulators and multi-industry robotic cells with real-time 4×4 kinematics, Damped Least-Squares IK, hydropneumatic counterbalance dynamics, 7-layer architecture, and unpriced EBOM/BOQ generation.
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
                Open 3D Studio <Box size={16} />
              </button>
            </div>
          </div>

          {/* Live 3D Simulation Hero Viewport */}
          <div className="lg:col-span-6 h-[360px] sm:h-[430px] rounded-2xl border border-slate-200 bg-[#F4F6F9] overflow-hidden shadow-sm relative">
            <Canvas shadows dpr={[1, 2]} camera={{ position: [6.8, 3.4, 6.2], fov: 42 }}>
              <color attach="background" args={['#F4F6F9']} />
              <ambientLight intensity={0.7} />
              <hemisphereLight args={['#FFFFFF', '#CBD5E1', 0.6]} />
              <directionalLight position={[8, 12, 8]} intensity={1.3} castShadow />
              <HeroRobotPreview />
              <OrbitControls enableZoom={false} enablePan={false} />
            </Canvas>
            <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-white/90 backdrop-blur border border-slate-200 px-3 py-1.5 text-[11px] font-mono-tech text-slate-700">
              LIVE 3D DIGITAL TWIN · DRAG TO ORBIT
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2: SYSTEM OVERVIEW                                            */}
      {/* ===================================================================== */}
      <section className="max-w-[1360px] mx-auto px-6 py-12 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
              System Overview
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              Core Manipulator & Workcell Specifications
            </h2>
          </div>
          <button
            onClick={() => onNavigate('SPECIFICATIONS')}
            className="text-xs font-semibold text-slate-700 hover:text-[#EA580C] flex items-center gap-1"
          >
            View Full Specifications <ArrowRight size={14} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              sub: 'Closed-loop N2 cylinder offsetting J2 static bending torque',
            },
            {
              label: 'Safety & Reliability',
              value: 'PLe / SIL 3 · 45,000 hr',
              sub: 'ISO 10218-1, 350 ms Cat-1 SS1 E-Stop, 24×M24 anchors',
            },
          ].map((card) => (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 shadow-sm">
              <div className="text-xs font-semibold text-slate-500">{card.label}</div>
              <div className="text-lg font-mono-tech font-bold text-slate-900 tabular-nums">
                {card.value}
              </div>
              <div className="text-xs text-slate-600 leading-relaxed">{card.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 3: EXPLORE USE CASES (18 IMAGE-BASED CARDS)                   */}
      {/* ===================================================================== */}
      <section className="bg-white border-y border-slate-200 py-12">
        <div className="max-w-[1360px] mx-auto px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
                Applications Across 6 Sectors
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mt-1">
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
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleUseCases.map((uc) => (
              <div
                key={uc.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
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
                <div className="px-5 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-mono-tech font-semibold text-slate-700 tabular-nums">
                    {uc.payloadKg.min}–{uc.payloadKg.max.toLocaleString()} kg
                  </span>
                  <button
                    onClick={() => onSelectUseCaseDetail(uc)}
                    className="text-xs font-semibold text-[#EA580C] hover:text-orange-700 flex items-center gap-1"
                  >
                    Explore <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 4: EXPLORE THE 3D STUDIO                                      */}
      {/* ===================================================================== */}
      <section className="max-w-[1360px] mx-auto px-6 py-12 space-y-6">
        <div className="bg-slate-900 rounded-2xl p-8 text-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-bold uppercase tracking-widest text-orange-400">
              Interactive WebGL Digital Twin
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Explore the 3D Robotics Simulation Studio
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
              Test all 5 procedural robot archetypes inside live room clearance boundaries, run press-and-hold Teach Pendant jogging, and inject real-time faults including Payload Overload (+30%), Power Loss E-Stop, Ceiling Breach, and Duty/Battery Drain.
            </p>
            <button
              onClick={() => onNavigate('STUDIO_3D')}
              className="h-10 px-5 rounded-xl bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-2 transition"
            >
              Launch 3D Studio <ArrowRight size={14} />
            </button>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-xs">
            {[
              { title: '5 Robot Archetypes', desc: 'Articulated, Delta, SCARA, Gantry & Mobile AMR / Exoskeleton' },
              { title: 'Room Clearance Guard', desc: 'Live L × W × H wireframe & ceiling breach alerts' },
              { title: 'Fault-Injection Suite', desc: 'Overload, Power Loss Brake Hold & Battery Drain' },
              { title: '6-DOF Jacobian IK', desc: 'Real-time 4×4 FK, DLS IK & S-Curve profiling' },
            ].map((m) => (
              <div key={m.title} className="rounded-xl bg-slate-800/80 border border-slate-700 p-3.5 space-y-1">
                <div className="font-bold text-white">{m.title}</div>
                <div className="text-[11px] text-slate-300">{m.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 5: ENGINEERING & SYSTEM INFORMATION                           */}
      {/* ===================================================================== */}
      <section className="max-w-[1360px] mx-auto px-6 pb-14 space-y-6">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
            Platform Modules
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Engineering & System Information
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                onClick={() => onNavigate(item.page)}
                className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-orange-400 hover:shadow-md transition space-y-2.5"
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
            );
          })}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 6: FOOTER                                                     */}
      {/* ===================================================================== */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-[1360px] mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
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
              <button key={p} onClick={() => onNavigate(p)} className="hover:text-slate-900">
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
