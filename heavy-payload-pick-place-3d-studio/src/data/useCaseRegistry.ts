export type IndustrySector =
  | 'Automotive'
  | 'Warehousing'
  | 'Healthcare'
  | 'Pharma'
  | 'Textile'
  | 'Domestic';

export type RobotArchetype =
  | 'ARTICULATED'
  | 'DELTA'
  | 'SCARA'
  | 'GANTRY'
  | 'MOBILE_AMR'
  | 'EXOSKELETON';

export type EdgeCaseTestId =
  | 'PAYLOAD_OVERLOAD'
  | 'POWER_LOSS_ESTOP'
  | 'CEILING_BREACH'
  | 'DUTY_BATTERY_DRAIN';

export interface UseCaseSpec {
  id: string;
  industry: IndustrySector;
  name: string;
  archetype: RobotArchetype;
  dof: string;
  axisCount: number;
  payloadKg: { min: number; max: number; default: number };
  selfWeightKg: number;
  speedDesc: string;
  repeatabilityMm: number;
  roomDimsMm: { length: number; width: number; height: number };
  powerArchitecture: {
    logicRail: string;
    motorRail: string;
    fieldbus: string;
    peakPowerKw: number;
  };
  safetyStandard: string;
  dofRationale: string;
  materials: string;
  reducerType: string;
  edgeCaseTests: EdgeCaseTestId[];
  targetCycleSec: number;
  linkSpecsMm: { d1: number; a1: number; a2: number; d4: number; d6: number };
}

export const INDUSTRY_SECTORS: IndustrySector[] = [
  'Automotive',
  'Warehousing',
  'Healthcare',
  'Pharma',
  'Textile',
  'Domestic',
];

export const USE_CASE_REGISTRY: UseCaseSpec[] = [
  // =========================================================================
  // 1. AUTOMOTIVE (3)
  // =========================================================================
  {
    id: 'auto-welding',
    industry: 'Automotive',
    name: 'Spot & Arc Welding',
    archetype: 'ARTICULATED',
    dof: '6 DoF',
    axisCount: 6,
    payloadKg: { min: 150, max: 250, default: 200 },
    selfWeightKg: 1450,
    speedDesc: '180°/s wrist, 2.2 m/s TCP',
    repeatabilityMm: 0.08,
    roomDimsMm: { length: 10000, width: 8000, height: 5500 },
    powerArchitecture: {
      logicRail: '24V DC Isolated PSU → Safety PLC + Encoders + Weld Controller',
      motorRail: '400V AC → 560V DC Shared Bus + Regen Resistor',
      fieldbus: 'EtherCAT 1 kHz + FSoE',
      peakPowerKw: 26,
    },
    safetyStandard: 'ISO 10218-1 PLe / SIL 3',
    dofRationale:
      '6-DoF spherical wrist provides full 3D torch/gun orientation around complex BIW car body seams without re-fixturing.',
    materials: 'Ductile Cast Iron Base + Cast Aluminum Forearm',
    reducerType: 'Nabtesco RV Cycloidal (J1–J3) + Harmonic (J4–J6)',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 14.0,
    linkSpecsMm: { d1: 1100, a1: 350, a2: 1650, d4: 1550, d6: 280 },
  },
  {
    id: 'auto-painting',
    industry: 'Automotive',
    name: 'Spray Painting & Sealing',
    archetype: 'ARTICULATED',
    dof: '6–7 DoF (Hollow Wrist)',
    axisCount: 7,
    payloadKg: { min: 10, max: 25, default: 23 },
    selfWeightKg: 780,
    speedDesc: '2.0 m/s constant path speed',
    repeatabilityMm: 0.15,
    roomDimsMm: { length: 9500, width: 4800, height: 4000 },
    powerArchitecture: {
      logicRail: '24V DC Purged Ex-p Cabinet → Safety PLC + Flow Sensors',
      motorRail: '400V AC → 560V DC Bus (ATEX Zone 1 Purged Motors)',
      fieldbus: 'EtherCAT 1 kHz + FSoE',
      peakPowerKw: 14,
    },
    safetyStandard: 'ATEX Zone 1 Ex d IIB T4 / PLe',
    dofRationale:
      '7-DoF (6-axis hollow-wrist + 7th-axis side rail) maintains 90° spray normal and constant 250 mm standoff across full 4.5 m vehicle length.',
    materials: 'ATEX Anodized Aluminum + Conductive Carbon Shroud',
    reducerType: 'Sealed Zero-Backlash RV Cycloidal + Hollow Wrist',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 36.0,
    linkSpecsMm: { d1: 750, a1: 200, a2: 1100, d4: 1050, d6: 240 },
  },
  {
    id: 'auto-engine-assembly',
    industry: 'Automotive',
    name: 'Engine & Transmission Assembly',
    archetype: 'ARTICULATED',
    dof: '6 DoF (Heavy 1,000 kg)',
    axisCount: 6,
    payloadKg: { min: 50, max: 1000, default: 1000 },
    selfWeightKg: 4110,
    speedDesc: '45°/s J1, 2.2 m/s TCP',
    repeatabilityMm: 0.2,
    roomDimsMm: { length: 12000, width: 10000, height: 6800 },
    powerArchitecture: {
      logicRail: '24V DC Isolated PSU → Safety PLC + 6-Axis F/T Sensor',
      motorRail: '415V 3-Phase AC → 560V DC Bus + 145 bar N2 Counterbalance',
      fieldbus: 'EtherCAT 1 kHz + FSoE',
      peakPowerKw: 48,
    },
    safetyStandard: 'ISO 10218-1 PLe / SIL 3',
    dofRationale:
      'High-rigidity 6-DoF articulated arm with 145 bar hydropneumatic counterbalance (44 kNm relief) handles 1,000 kg EV/engine blocks at 5,350 mm reach.',
    materials: 'Ductile Cast Iron Pedestal + Ribbed Steel Linkages',
    reducerType: 'Heavy-Duty Nabtesco RV Cycloidal (All Axes)',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 18.0,
    linkSpecsMm: { d1: 1450, a1: 450, a2: 2400, d4: 2150, d6: 350 },
  },

  // =========================================================================
  // 2. WAREHOUSING (3)
  // =========================================================================
  {
    id: 'wh-amr',
    industry: 'Warehousing',
    name: 'Goods-to-Person AMR',
    archetype: 'MOBILE_AMR',
    dof: '2–3 DoF (Diff Drive + Lift)',
    axisCount: 3,
    payloadKg: { min: 100, max: 1500, default: 1000 },
    selfWeightKg: 260,
    speedDesc: '2.0 m/s cruise, 0.5 s lift',
    repeatabilityMm: 5.0,
    roomDimsMm: { length: 14000, width: 10000, height: 4500 },
    powerArchitecture: {
      logicRail: '24V DC DC-DC → Jetson/PLC + Dual Safety LiDAR + IMU',
      motorRail: '48V LiFePO4 Battery (60 Ah) → BLDC Traction + Lift',
      fieldbus: 'CANopen + ROS 2 DDS',
      peakPowerKw: 4.8,
    },
    safetyStandard: 'ISO 3691-4 PLd / SIL 2',
    dofRationale:
      'Non-holonomic differential drive (2 DoF) + vertical rack lift (1 DoF) maximizes payload-to-weight ratio (3.8:1) and floor-space agility.',
    materials: 'Welded High-Strength Steel Chassis + Polyurethane Wheels',
    reducerType: 'In-Wheel Planetary Hub Gearbox + Ball-Screw Lift',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 22.0,
    linkSpecsMm: { d1: 350, a1: 0, a2: 0, d4: 0, d6: 0 },
  },
  {
    id: 'wh-delta',
    industry: 'Warehousing',
    name: 'High-Speed E-Commerce Delta',
    archetype: 'DELTA',
    dof: '3–4 DoF (Parallel Spider)',
    axisCount: 4,
    payloadKg: { min: 0.5, max: 6, default: 3 },
    selfWeightKg: 145,
    speedDesc: '120–150 picks/min, 10G peak',
    repeatabilityMm: 0.1,
    roomDimsMm: { length: 6000, width: 4500, height: 3500 },
    powerArchitecture: {
      logicRail: '24V DC PSU → Vision Camera + Conveyor Encoder + PLC',
      motorRail: '400V AC → 560V DC Bus (3× Base Servo + 1× Z-Theta)',
      fieldbus: 'EtherCAT 2 kHz + FSoE',
      peakPowerKw: 6.5,
    },
    safetyStandard: 'ISO 10218-1 PLe / SIL 3',
    dofRationale:
      'Parallel 3-arm kinematics keeps heavy motors stationary on the overhead frame, cutting moving inertia by 80% for 150 picks/min sorting.',
    materials: 'Carbon-Fiber Parallel Rods + CNC Aluminum Spider',
    reducerType: 'Zero-Backlash Planetary Servo Gearheads',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 0.5,
    linkSpecsMm: { d1: 2400, a1: 300, a2: 650, d4: 1150, d6: 120 },
  },
  {
    id: 'wh-palletizing',
    industry: 'Warehousing',
    name: 'Box Palletizing & Depalletizing',
    archetype: 'ARTICULATED',
    dof: '4–5 DoF (4-Axis Parallelogram)',
    axisCount: 5,
    payloadKg: { min: 50, max: 700, default: 350 },
    selfWeightKg: 1950,
    speedDesc: '1,200 cycles/hr, 3.2 m reach',
    repeatabilityMm: 0.25,
    roomDimsMm: { length: 9000, width: 7500, height: 5200 },
    powerArchitecture: {
      logicRail: '24V DC PSU → Safety PLC + Vacuum Pressure Switch',
      motorRail: '400V AC → 560V DC Bus + Regen Unit',
      fieldbus: 'EtherCAT 1 kHz + FSoE',
      peakPowerKw: 22,
    },
    safetyStandard: 'ISO 10218-1 PLe / SIL 3',
    dofRationale:
      '4/5-DoF parallelogram linkage keeps the EOAT passively level with the pallet floor, eliminating wrist pitch torque and boosting cycle rate.',
    materials: 'Cast Iron Pedestal + Tubular Steel Parallelogram',
    reducerType: 'High-Speed RV Cycloidal Gearboxes',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 3.0,
    linkSpecsMm: { d1: 950, a1: 320, a2: 1450, d4: 1350, d6: 260 },
  },

  // =========================================================================
  // 3. HEALTHCARE (3)
  // =========================================================================
  {
    id: 'hc-surgery',
    industry: 'Healthcare',
    name: 'Minimally Invasive Surgery Micro-Arm',
    archetype: 'ARTICULATED',
    dof: '7 DoF (Redundant RCM)',
    axisCount: 7,
    payloadKg: { min: 0.5, max: 2, default: 1.5 },
    selfWeightKg: 28,
    speedDesc: '0.3 m/s precision micro-motion',
    repeatabilityMm: 0.02,
    roomDimsMm: { length: 6500, width: 5500, height: 3200 },
    powerArchitecture: {
      logicRail: '24V DC Medical Isolated (IEC 60601-1 2×MOPP)',
      motorRail: '48V DC Ultra-Low-Noise Coreless Servo Bus',
      fieldbus: 'EtherCAT 4 kHz Real-Time',
      peakPowerKw: 0.85,
    },
    safetyStandard: 'IEC 60601-1 / ISO 13485',
    dofRationale:
      '7-DoF redundant kinematics enforces a Remote Center of Motion (RCM) pivot at the trocar incision point while avoiding collisions outside.',
    materials: 'Medical-Grade 316L Stainless + Titanium + Carbon',
    reducerType: 'Zero-Backlash Strain-Wave Harmonic Drives',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 8.0,
    linkSpecsMm: { d1: 650, a1: 120, a2: 520, d4: 480, d6: 180 },
  },
  {
    id: 'hc-exoskeleton',
    industry: 'Healthcare',
    name: 'Rehabilitation Wearable Exoskeleton',
    archetype: 'EXOSKELETON',
    dof: '4–6 DoF (Hip/Knee/Ankle)',
    axisCount: 6,
    payloadKg: { min: 80, max: 115, default: 95 },
    selfWeightKg: 14,
    speedDesc: '1.2 m/s natural gait cycle',
    repeatabilityMm: 1.0,
    roomDimsMm: { length: 8000, width: 4500, height: 3000 },
    powerArchitecture: {
      logicRail: '12V/24V DC Isolated → IMU + EMG + Foot Pressure',
      motorRail: '48V Li-Ion Wearable Pack → Quasi-Direct Drive',
      fieldbus: 'CAN-FD 1 kHz',
      peakPowerKw: 0.65,
    },
    safetyStandard: 'IEC 60601-1 / ISO 13482',
    dofRationale:
      'Sagittal-plane powered Hip & Knee (4 active DoF) + passive/compliant Ankle (2 DoF) matches human biomechanics with minimal wearable mass.',
    materials: '7075-T6 Aerospace Aluminum + Carbon Fiber Struts',
    reducerType: 'Quasi-Direct Drive (6:1–9:1 Planetary, Backdrivable)',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 2.2,
    linkSpecsMm: { d1: 950, a1: 0, a2: 430, d4: 420, d6: 100 },
  },
  {
    id: 'hc-hospital-amr',
    industry: 'Healthcare',
    name: 'Hospital Medication & Lab AMR',
    archetype: 'MOBILE_AMR',
    dof: '2–3 DoF (Omnidirectional / Diff)',
    axisCount: 3,
    payloadKg: { min: 30, max: 100, default: 65 },
    selfWeightKg: 58,
    speedDesc: '1.2 m/s corridor-safe',
    repeatabilityMm: 10.0,
    roomDimsMm: { length: 12000, width: 6000, height: 3200 },
    powerArchitecture: {
      logicRail: '24V DC → Navigation PC + Biometric Lock + LiDAR',
      motorRail: '24V/48V LiFePO4 → Silent Brushless Hub Motors',
      fieldbus: 'CANopen + ROS 2 DDS',
      peakPowerKw: 0.75,
    },
    safetyStandard: 'IEC 60601-1-2 EMC / ISO 3691-4',
    dofRationale:
      '2-DoF planar navigation + 1-DoF automated elevator/drawer lock provides whisper-quiet (<45 dB) autonomous delivery in crowded hospital corridors.',
    materials: 'Antimicrobial ABS Shroud + Aluminum Subframe',
    reducerType: 'Direct-Drive Low-Noise Brushless Hubs',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 45.0,
    linkSpecsMm: { d1: 1100, a1: 0, a2: 0, d4: 0, d6: 0 },
  },

  // =========================================================================
  // 4. PHARMA (3)
  // =========================================================================
  {
    id: 'ph-scara',
    industry: 'Pharma',
    name: 'Sterile Vial Filling & Capping SCARA',
    archetype: 'SCARA',
    dof: '4 DoF (R-R-Z-Theta)',
    axisCount: 4,
    payloadKg: { min: 2, max: 10, default: 5 },
    selfWeightKg: 42,
    speedDesc: '0.35 s cycle, 120 vials/min',
    repeatabilityMm: 0.015,
    roomDimsMm: { length: 4500, width: 3500, height: 3000 },
    powerArchitecture: {
      logicRail: '24V DC Cleanroom PSU → PLC + Vision + Torque Control',
      motorRail: '230V AC → 320V DC Servo Bus (Washdown Sealed)',
      fieldbus: 'EtherCAT 1 kHz',
      peakPowerKw: 2.4,
    },
    safetyStandard: 'ISO 14644-1 Class 5 / GMP Annex 1',
    dofRationale:
      '4-DoF SCARA provides high vertical stiffness for press-fit vial capping while minimizing particle-shedding joints inside laminar-flow isolators.',
    materials: 'Electropolished 316L Stainless + PTFE Seals',
    reducerType: 'Cleanroom-Greased Harmonic + Precision Ballscrew',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 0.5,
    linkSpecsMm: { d1: 600, a1: 350, a2: 300, d4: 250, d6: 100 },
  },
  {
    id: 'ph-gantry',
    industry: 'Pharma',
    name: 'High-Throughput Lab Screening Gantry',
    archetype: 'GANTRY',
    dof: '3–4 DoF (X-Y-Z-Theta)',
    axisCount: 4,
    payloadKg: { min: 1, max: 5, default: 2.5 },
    selfWeightKg: 110,
    speedDesc: '1.8 m/s X-Y, 96-well pipetting',
    repeatabilityMm: 0.02,
    roomDimsMm: { length: 4000, width: 3200, height: 2800 },
    powerArchitecture: {
      logicRail: '24V DC → LIMS PC + Barcode Scanner + Liquid Level',
      motorRail: '48V/320V DC Linear Motor & Ballscrew Drives',
      fieldbus: 'EtherCAT 1 kHz',
      peakPowerKw: 1.8,
    },
    safetyStandard: 'ISO Class 5 / UL 61010-1',
    dofRationale:
      'Cartesian X-Y-Z gantry aligns natively with rectangular 96/384-well microplate grids, eliminating kinematic singularities across the entire deck.',
    materials: 'Hard-Anodized Extruded Aluminum + Stainless Rails',
    reducerType: 'Direct-Drive Linear Motor / Precision Ballscrew',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 1.2,
    linkSpecsMm: { d1: 1200, a1: 2400, a2: 1800, d4: 800, d6: 100 },
  },
  {
    id: 'ph-delta',
    industry: 'Pharma',
    name: 'Blister Pill Packaging Delta',
    archetype: 'DELTA',
    dof: '3–4 DoF (Cleanroom Spider)',
    axisCount: 4,
    payloadKg: { min: 0.5, max: 3, default: 1.5 },
    selfWeightKg: 115,
    speedDesc: '140 picks/min blister loading',
    repeatabilityMm: 0.08,
    roomDimsMm: { length: 5000, width: 3800, height: 3200 },
    powerArchitecture: {
      logicRail: '24V DC → Vision Inspection + Reject Gate + PLC',
      motorRail: '400V AC → 560V DC Servo Bus',
      fieldbus: 'EtherCAT 2 kHz + FSoE',
      peakPowerKw: 4.5,
    },
    safetyStandard: 'ISO Class 5 / GMP / PLe',
    dofRationale:
      'High-speed parallel Delta achieves 140 picks/min blister loading with sealed stainless joints suitable for pharmaceutical washdown.',
    materials: '316L Stainless Base + Sealed Carbon Rods',
    reducerType: 'Food/Pharma-Grade Planetary Servo Gearheads',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 0.45,
    linkSpecsMm: { d1: 2200, a1: 280, a2: 550, d4: 950, d6: 100 },
  },

  // =========================================================================
  // 5. TEXTILE (3)
  // =========================================================================
  {
    id: 'tx-gantry-cut',
    industry: 'Textile',
    name: 'Fabric Laser / Knife Cutting CNC Gantry',
    archetype: 'GANTRY',
    dof: '2–3 DoF (X-Y-Theta)',
    axisCount: 3,
    payloadKg: { min: 5, max: 20, default: 12 },
    selfWeightKg: 620,
    speedDesc: '1.5 m/s contour cutting',
    repeatabilityMm: 0.1,
    roomDimsMm: { length: 8000, width: 4500, height: 3200 },
    powerArchitecture: {
      logicRail: '24V DC → CNC Motion Controller + Nesting Vision',
      motorRail: '400V AC → 560V DC Dual-Gantry Servo + Vacuum Bed',
      fieldbus: 'EtherCAT 1 kHz',
      peakPowerKw: 11.5,
    },
    safetyStandard: 'ISO 10218-1 PLd / Class 1 Laser',
    dofRationale:
      'Dual-driven X-Y gantry + tangential knife/laser Theta axis spans wide 3.2 m fabric rolls with uniform cutting tension and zero deflection.',
    materials: 'Extruded Aluminum Bridge + Steel Vacuum Table',
    reducerType: 'Helical Rack & Pinion + Timing Belt',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 12.0,
    linkSpecsMm: { d1: 1000, a1: 5000, a2: 2600, d4: 500, d6: 100 },
  },
  {
    id: 'tx-sewing-arm',
    industry: 'Textile',
    name: 'Automated Sewing & Hemming Arm',
    archetype: 'ARTICULATED',
    dof: '6 DoF (Compliant Cobot)',
    axisCount: 6,
    payloadKg: { min: 3, max: 10, default: 6 },
    selfWeightKg: 24,
    speedDesc: '1.0 m/s synchronized stitch feed',
    repeatabilityMm: 0.05,
    roomDimsMm: { length: 5000, width: 4000, height: 3000 },
    powerArchitecture: {
      logicRail: '24V DC → Safety PLC + Stitch Vision + F/T Sensor',
      motorRail: '48V DC Integrated Joint Servos',
      fieldbus: 'EtherCAT 1 kHz',
      peakPowerKw: 1.2,
    },
    safetyStandard: 'ISO/TS 15066 (Collaborative)',
    dofRationale:
      '6-DoF force-controlled arm guides flexible fabric through curved 3D seams while synchronizing feed velocity with the sewing needle encoder.',
    materials: 'Die-Cast Aluminum + Polymer Covers',
    reducerType: 'Harmonic Strain-Wave Gearboxes (Joint Torque Sensors)',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 9.5,
    linkSpecsMm: { d1: 420, a1: 120, a2: 550, d4: 520, d6: 140 },
  },
  {
    id: 'tx-roll-agv',
    industry: 'Textile',
    name: 'Heavy Fabric & Yarn Roll AGV',
    archetype: 'MOBILE_AMR',
    dof: '2–3 DoF (Heavy Tugger/Cradle)',
    axisCount: 3,
    payloadKg: { min: 500, max: 2000, default: 1500 },
    selfWeightKg: 420,
    speedDesc: '1.5 m/s loaded, 2,000 kg cradle',
    repeatabilityMm: 8.0,
    roomDimsMm: { length: 15000, width: 9000, height: 4500 },
    powerArchitecture: {
      logicRail: '24V DC → Safety PLC + Dual LiDAR + Loom Dock IR',
      motorRail: '48V LiFePO4 (100 Ah) → High-Torque AC/BLDC',
      fieldbus: 'CANopen + Modbus TCP',
      peakPowerKw: 6.2,
    },
    safetyStandard: 'ISO 3691-4 PLd',
    dofRationale:
      'Low-profile 2-DoF heavy AGV + 1-DoF hydraulic V-cradle lifts 2,000 kg warp beams directly into weaving looms in narrow textile aisles.',
    materials: 'Heavy Welded Steel Plate + Vulkollan Drive Tires',
    reducerType: 'Heavy Planetary Drive Axle + Hydraulic Lift',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 32.0,
    linkSpecsMm: { d1: 400, a1: 0, a2: 0, d4: 0, d6: 0 },
  },

  // =========================================================================
  // 6. DOMESTIC (3)
  // =========================================================================
  {
    id: 'dom-vacuum',
    industry: 'Domestic',
    name: 'Autonomous Floor Cleaning Disc AMR',
    archetype: 'MOBILE_AMR',
    dof: '2 DoF (Diff Drive + Brush)',
    axisCount: 2,
    payloadKg: { min: 0.5, max: 2, default: 1 },
    selfWeightKg: 3.8,
    speedDesc: '0.45 m/s SLAM coverage',
    repeatabilityMm: 15.0,
    roomDimsMm: { length: 8000, width: 6000, height: 2800 },
    powerArchitecture: {
      logicRail: '5V / 12V DC → ARM SoC + ToF LiDAR + Cliff IR',
      motorRail: '14.4V Li-Ion (5.2 Ah) → Wheel + Vacuum Turbine',
      fieldbus: 'UART / I2C / ROS 2',
      peakPowerKw: 0.09,
    },
    safetyStandard: 'IEC 60335-2-2 / UL 1017',
    dofRationale:
      'Ultra-compact 2-DoF circular differential drive clears under-furniture 95 mm gaps while spinning in place for 100% corner coverage.',
    materials: 'Polycarbonate-ABS Injection Molded Shell',
    reducerType: 'Spur-Gear Micro DC Wheel Motors',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 60.0,
    linkSpecsMm: { d1: 95, a1: 0, a2: 0, d4: 0, d6: 0 },
  },
  {
    id: 'dom-mower',
    industry: 'Domestic',
    name: 'Autonomous Lawn Mowing Rover',
    archetype: 'MOBILE_AMR',
    dof: '2–3 DoF (All-Terrain Rover)',
    axisCount: 3,
    payloadKg: { min: 1, max: 3, default: 2 },
    selfWeightKg: 11.5,
    speedDesc: '0.6 m/s up to 45% slope',
    repeatabilityMm: 20.0,
    roomDimsMm: { length: 12000, width: 10000, height: 3000 },
    powerArchitecture: {
      logicRail: '12V DC → RTK-GPS + Vision + Lift/Tilt Safety',
      motorRail: '25.2V Li-Ion (7.5 Ah) → Traction + Blade Disc',
      fieldbus: 'CAN Bus',
      peakPowerKw: 0.28,
    },
    safetyStandard: 'IEC 60335-2-107 (Outdoor IPX5)',
    dofRationale:
      'High-traction 2-DoF rear-wheel drive + 1-DoF electric cutting-height adjuster handles wet grass slopes up to 45% with instant blade-stop safety.',
    materials: 'UV-Stabilized ASA Polymer + Stainless Blades',
    reducerType: 'Sealed Planetary Wheel Drives + Direct Blade',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 60.0,
    linkSpecsMm: { d1: 240, a1: 0, a2: 0, d4: 0, d6: 0 },
  },
  {
    id: 'dom-cobot',
    industry: 'Domestic',
    name: 'Kitchen & Elderly Fetch Cobot',
    archetype: 'ARTICULATED',
    dof: '6 DoF (Power/Force Limited)',
    axisCount: 6,
    payloadKg: { min: 2, max: 5, default: 3.5 },
    selfWeightKg: 18,
    speedDesc: '0.8 m/s human-safe motion',
    repeatabilityMm: 0.1,
    roomDimsMm: { length: 5000, width: 4500, height: 2800 },
    powerArchitecture: {
      logicRail: '24V DC → Edge AI Vision + Voice + Torque Sensors',
      motorRail: '48V DC Quiet Integrated Joint Servos',
      fieldbus: 'EtherCAT 1 kHz / ROS 2',
      peakPowerKw: 0.55,
    },
    safetyStandard: 'ISO/TS 15066 / ISO 13482',
    dofRationale:
      '6-DoF lightweight compliant arm reaches high kitchen cabinets and table surfaces safely around elderly users with <50 N contact force limiting.',
    materials: 'Anodized Aluminum + Soft-Touch Silicone Sleeves',
    reducerType: 'Backdrivable Harmonic Drives with Joint Torque Sensing',
    edgeCaseTests: ['PAYLOAD_OVERLOAD', 'POWER_LOSS_ESTOP', 'CEILING_BREACH', 'DUTY_BATTERY_DRAIN'],
    targetCycleSec: 12.0,
    linkSpecsMm: { d1: 360, a1: 100, a2: 450, d4: 420, d6: 120 },
  },
];

export function getUseCaseById(id: string): UseCaseSpec {
  return USE_CASE_REGISTRY.find((u) => u.id === id) || USE_CASE_REGISTRY[2]; // Default to Heavy 1,000 kg Engine/Battery Pick & Place
}
