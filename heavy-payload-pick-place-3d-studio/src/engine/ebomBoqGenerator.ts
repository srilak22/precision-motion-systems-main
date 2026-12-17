import { UseCaseSpec } from '../data/useCaseRegistry';

export type SourcingClass = 'Make' | 'Buy (COTS)' | 'Custom Cast' | 'Buy + Assy';

export interface EbomItem {
  level: string;
  partNumber: string;
  component: string;
  specification: string;
  qty: number;
  unit: 'Assy' | 'pcs' | 'Set' | 'Kit';
  unitMassKg: number;
  totalMassKg: number;
  sourcingClass: SourcingClass;
  subsystem: string;
  isParent?: boolean;
}

export interface SiteBoqItem {
  itemNo: string;
  trade: 'Civil' | 'Safety' | 'Electrical' | 'Pneumatics' | 'Rigging & Commissioning';
  description: string;
  unit: 'm³' | 'm²' | 'Rmt' | 'Nos' | 'Sets' | 'LS' | 'Man-Days';
  measuredQty: number | string;
  rate: 'Per Contractor Bid';
  remarks: string;
}

export function generateEBOM(uc: UseCaseSpec, payloadKg: number): {
  items: EbomItem[];
  totalDryMassKg: number;
  uniquePartCount: number;
  makePct: number;
  buyPct: number;
} {
  const isMobileOrDomestic =
    uc.archetype === 'MOBILE_AMR' || uc.archetype === 'EXOSKELETON' || uc.industry === 'Domestic';
  const dryMass = uc.selfWeightKg;

  // Allocate realistic mass breakdown across Parent Assemblies 1.0, 2.0, 3.0
  const mBase = Number((dryMass * 0.28).toFixed(1));
  const mArm = Number((dryMass * 0.36).toFixed(1));
  const mDrives = Number((dryMass * 0.14).toFixed(1));
  const mCb = uc.id === 'auto-engine-assembly' ? Number((dryMass * 0.08).toFixed(1)) : 0;
  const mCab = Number((dryMass * 0.08).toFixed(1));
  const mPlc = Number((dryMass * 0.02).toFixed(1));
  const mEoat = Number(Math.max(1.2, Math.min(150, payloadKg * 0.15)).toFixed(1));
  const mSensor = Number((dryMass * 0.02 + 1.5).toFixed(1));

  const items: EbomItem[] = [
    // 1.0 Parent Manipulator Assembly
    {
      level: '1.0',
      partNumber: `ASSY-${uc.archetype.slice(0, 4)}-MAIN`,
      component: `${uc.name} — Manipulator Mechanical Assembly`,
      specification: `${uc.dof}, ${uc.materials}, ±${uc.repeatabilityMm} mm`,
      qty: 1,
      unit: 'Assy',
      unitMassKg: Number((mBase + mArm + mDrives + mCb).toFixed(1)),
      totalMassKg: Number((mBase + mArm + mDrives + mCb).toFixed(1)),
      sourcingClass: 'Buy + Assy',
      subsystem: 'Manipulator',
      isParent: true,
    },
    {
      level: '1.1',
      partNumber: 'STR-BASE-01',
      component: isMobileOrDomestic ? 'Chassis / Subframe Base Structure' : 'Ribbed Pedestal / Portal Base',
      specification: `${uc.materials}, d1=${uc.linkSpecsMm.d1} mm`,
      qty: 1,
      unit: 'pcs',
      unitMassKg: mBase,
      totalMassKg: mBase,
      sourcingClass: isMobileOrDomestic ? 'Make' : 'Custom Cast',
      subsystem: 'Base',
    },
    {
      level: '1.2',
      partNumber: 'STR-LINK-02',
      component: 'Primary Structural Linkages & Wrist Housing',
      specification: `a2=${uc.linkSpecsMm.a2} mm, d4=${uc.linkSpecsMm.d4} mm, ${uc.safetyStandard.split('/')[0].trim()}`,
      qty: 1,
      unit: 'Set',
      unitMassKg: mArm,
      totalMassKg: mArm,
      sourcingClass: 'Make',
      subsystem: 'J1–J6',
    },
    {
      level: '1.3',
      partNumber: 'DRV-ACT-03',
      component: 'Servo Actuators & Precision Reducers',
      specification: `${uc.reducerType}, ${uc.powerArchitecture.peakPowerKw} kW Peak`,
      qty: uc.axisCount,
      unit: 'pcs',
      unitMassKg: Number((mDrives / uc.axisCount).toFixed(2)),
      totalMassKg: mDrives,
      sourcingClass: 'Buy (COTS)',
      subsystem: 'J1–J' + uc.axisCount,
    },
  ];

  if (mCb > 0) {
    items.push({
      level: '1.4',
      partNumber: 'HYD-CB-145B',
      component: 'Closed-Loop Hydropneumatic Counterbalance Cylinder',
      specification: '145 bar N2 Accumulator, 44.0 kNm Static Torque Relief',
      qty: 1,
      unit: 'Assy',
      unitMassKg: mCb,
      totalMassKg: mCb,
      sourcingClass: 'Buy + Assy',
      subsystem: 'J2 Counterbalance',
    });
  }

  // 2.0 Control Cabinet & Power Electronics
  items.push(
    {
      level: '2.0',
      partNumber: 'CTRL-CAB-200',
      component: 'Control Cabinet & Power Electronics Assembly',
      specification: `${uc.powerArchitecture.motorRail} | ${uc.powerArchitecture.fieldbus}`,
      qty: 1,
      unit: 'Assy',
      unitMassKg: Number((mCab + mPlc).toFixed(1)),
      totalMassKg: Number((mCab + mPlc).toFixed(1)),
      sourcingClass: 'Buy + Assy',
      subsystem: 'Control',
      isParent: true,
    },
    {
      level: '2.1',
      partNumber: 'PWR-BUS-560V',
      component: 'Multi-Axis Servo Drive Rack & Regen Module',
      specification: `${uc.powerArchitecture.motorRail}, ${uc.powerArchitecture.peakPowerKw} kW`,
      qty: 1,
      unit: 'Set',
      unitMassKg: mCab,
      totalMassKg: mCab,
      sourcingClass: 'Buy (COTS)',
      subsystem: 'Power Rail',
    },
    {
      level: '2.2',
      partNumber: 'SAF-PLC-24V',
      component: 'Safety PLC + Isolated 24V DC Clean Logic PSU',
      specification: `${uc.powerArchitecture.logicRail} (${uc.safetyStandard})`,
      qty: 1,
      unit: 'Kit',
      unitMassKg: mPlc,
      totalMassKg: mPlc,
      sourcingClass: 'Buy (COTS)',
      subsystem: 'Safety',
    },
    // 3.0 End-of-Arm Tooling (EOAT) & Sensors
    {
      level: '3.0',
      partNumber: 'EOAT-SYS-300',
      component: 'End-of-Arm Tooling (EOAT) & Sensing Package',
      specification: `Rated ${payloadKg.toFixed(0)} kg Payload, ${uc.safetyStandard}`,
      qty: 1,
      unit: 'Assy',
      unitMassKg: Number((mEoat + mSensor).toFixed(1)),
      totalMassKg: Number((mEoat + mSensor).toFixed(1)),
      sourcingClass: 'Buy + Assy',
      subsystem: 'EOAT',
      isParent: true,
    },
    {
      level: '3.1',
      partNumber: 'TL-EFF-01',
      component:
        uc.id === 'auto-painting'
          ? 'ATEX Electrostatic Rotary Bell Atomizer'
          : uc.archetype === 'MOBILE_AMR'
          ? 'Motorized Lift Deck / Payload Cradle'
          : 'Process EOAT (Clamp / Gripper / Torch / Pipette)',
      specification: `Rated ${payloadKg.toFixed(0)} kg, ISO 9409-1 Interface`,
      qty: 1,
      unit: 'Assy',
      unitMassKg: mEoat,
      totalMassKg: mEoat,
      sourcingClass: 'Make',
      subsystem: 'Tooling',
    },
    {
      level: '3.2',
      partNumber: 'SNS-PERC-02',
      component: '6-Axis F/T Sensor / LiDAR / Vision Feedback Kit',
      specification: `${uc.powerArchitecture.fieldbus} Deterministic Interface`,
      qty: 1,
      unit: 'Kit',
      unitMassKg: mSensor,
      totalMassKg: mSensor,
      sourcingClass: 'Buy (COTS)',
      subsystem: 'Sensing',
    }
  );

  const leafItems = items.filter((i) => !i.isParent);
  const makeCount = leafItems.filter(
    (i) => i.sourcingClass === 'Make' || i.sourcingClass === 'Custom Cast'
  ).length;
  const makePct = Math.round((makeCount / Math.max(1, leafItems.length)) * 100);
  const buyPct = 100 - makePct;
  const totalDryMassKg = Number(
    leafItems.reduce((acc, i) => acc + i.totalMassKg, 0).toFixed(1)
  );

  return {
    items,
    totalDryMassKg,
    uniquePartCount: leafItems.length,
    makePct,
    buyPct,
  };
}

export function generateSiteBOQ(
  uc: UseCaseSpec,
  roomDimsMm: { length: number; width: number; height: number }
): {
  items: SiteBoqItem[];
  totalItems: number;
  tradesCount: number;
} {
  const isMobileOrDomestic =
    uc.archetype === 'MOBILE_AMR' || uc.archetype === 'EXOSKELETON' || uc.industry === 'Domestic';

  const roomLM = roomDimsMm.length / 1000;
  const roomWM = roomDimsMm.width / 1000;
  const fencePerimeterRmt = Math.round(2 * (Math.min(11, roomLM) + Math.min(11, roomWM)));
  const cableTrayRmt = Math.round(roomLM + roomWM * 0.6 + 6);
  const anchorCount = isMobileOrDomestic ? 0 : uc.selfWeightKg > 1500 ? 24 : 12;

  const items: SiteBoqItem[] = [
    // 1. Civil Works
    {
      itemNo: '1.1',
      trade: 'Civil',
      description: 'Foundation pit excavation, dewatering & compacted sub-base preparation',
      unit: 'm³',
      measuredQty: isMobileOrDomestic ? 0 : uc.selfWeightKg > 1500 ? 12.5 : 4.2,
      rate: 'Per Contractor Bid',
      remarks: isMobileOrDomestic ? 'N/A (Mobile/Wearable)' : 'IS 1200 Earthwork',
    },
    {
      itemNo: '1.2',
      trade: 'Civil',
      description: 'M35 reinforced concrete machine foundation pad with TMT steel rebar mesh',
      unit: 'm³',
      measuredQty: isMobileOrDomestic ? 0 : uc.selfWeightKg > 1500 ? 9.8 : 3.2,
      rate: 'Per Contractor Bid',
      remarks: isMobileOrDomestic ? 'N/A (Floor Running)' : 'M35 Grade (3.5×3.5×0.8m)',
    },
    {
      itemNo: '1.3',
      trade: 'Civil',
      description: 'Precision core drilling, epoxy chemical anchor bolt installation & non-shrink grouting',
      unit: 'Nos',
      measuredQty: anchorCount,
      rate: 'Per Contractor Bid',
      remarks: isMobileOrDomestic ? 'N/A' : `${anchorCount}×M24 Grade 8.8`,
    },
    // 2. Safety & Perimeter
    {
      itemNo: '2.1',
      trade: 'Safety',
      description: '2.2 m high powder-coated steel wire-mesh safety perimeter fencing with floor posts',
      unit: 'Rmt',
      measuredQty: uc.industry === 'Domestic' ? 0 : fencePerimeterRmt,
      rate: 'Per Contractor Bid',
      remarks: uc.safetyStandard,
    },
    {
      itemNo: '2.2',
      trade: 'Safety',
      description: 'Type-4 safety light curtains, interlocked access gates & dual-channel E-Stop stations',
      unit: 'Sets',
      measuredQty: uc.industry === 'Domestic' ? 0 : 2,
      rate: 'Per Contractor Bid',
      remarks: 'ISO 13849-1 PLe / SIL 3',
    },
    // 3. Electrical & Utilities
    {
      itemNo: '3.1',
      trade: 'Electrical',
      description: `Armored ${uc.powerArchitecture.motorRail.split(' ')[0]} power cable & galvanized overhead cable tray run`,
      unit: 'Rmt',
      measuredQty: cableTrayRmt,
      rate: 'Per Contractor Bid',
      remarks: `IP65 Conduit (${uc.powerArchitecture.peakPowerKw} kW)`,
    },
    {
      itemNo: '3.2',
      trade: 'Electrical',
      description: 'Isolated 24V DC clean logic power drop, shielded EtherCAT/CAN trunk & dedicated earthing pit',
      unit: 'LS',
      measuredQty: 1,
      rate: 'Per Contractor Bid',
      remarks: '< 1 Ohm Earth Pit',
    },
    // 4. Pneumatics
    {
      itemNo: '4.1',
      trade: 'Pneumatics',
      description: '6.5 bar compressed air / N2 utility header piping with FRL, shutoff & pressure switch',
      unit: 'Rmt',
      measuredQty: isMobileOrDomestic ? 0 : Math.round(roomLM + 8),
      rate: 'Per Contractor Bid',
      remarks: isMobileOrDomestic ? 'N/A' : 'SS304 / Anodized Al Header',
    },
    // 5. Rigging & Commissioning
    {
      itemNo: '5.1',
      trade: 'Rigging & Commissioning',
      description: 'Heavy crane/forklift rigging, pedestal laser leveling & mechanical torque verification',
      unit: 'LS',
      measuredQty: 1,
      rate: 'Per Contractor Bid',
      remarks: 'Calibrated Torque Wrench',
    },
    {
      itemNo: '5.2',
      trade: 'Rigging & Commissioning',
      description: 'PLC/Fieldbus loop check, Cat-1 SS1 E-Stop drift test, cycle proof & operator handover',
      unit: 'Man-Days',
      measuredQty: uc.selfWeightKg > 1000 ? 6 : 3,
      rate: 'Per Contractor Bid',
      remarks: 'SAT Sign-Off Protocol',
    },
  ];

  const trades = new Set(items.filter((i) => Number(i.measuredQty) > 0).map((i) => i.trade));
  return {
    items,
    totalItems: items.length,
    tradesCount: trades.size,
  };
}
