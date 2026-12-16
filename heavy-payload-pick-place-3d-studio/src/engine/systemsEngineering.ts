import { jsPDF } from 'jspdf';
import { ExternalAxes, KinematicSpecs, Vec3 } from './kinematics';

export type UseCaseId =
  | 'PICK_PLACE_6AX'
  | 'ARCH_PAINT_8AX'
  | 'AUTO_PAINT_8AX'
  | 'STRUCT_FAB_9AX';

export function getRobotBaseOffset(useCaseId: UseCaseId, ext: ExternalAxes): Vec3 {
  switch (useCaseId) {
    case 'PICK_PLACE_6AX':
      return { x: 0, y: 0, z: 0 };
    case 'ARCH_PAINT_8AX':
      // J7: 0..8m X-travel centered around [-4, +4], J8: 0..2.5m Z-lift mast
      return { x: ext.j7 - 4.0, y: 0.25, z: ext.j8 };
    case 'AUTO_PAINT_8AX':
      // Elevated 7th-axis side rail at y = +1.85m, z = 1.65m
      return { x: ext.j7 - 3.75, y: 1.85, z: 1.65 };
    case 'STRUCT_FAB_9AX':
      // 7th-axis floor track at y = -1.75m
      return { x: ext.j7 - 3.25, y: -1.75, z: 0.22 };
  }
}

export interface SevenLayerRequirements {
  // Layer 1: Industry & Process Definition
  industry: 'Automotive' | 'Construction' | 'Foundry' | 'Aerospace';
  processName: string;
  applicationNotes: string;
  // Layer 2: Room & Layout Dimensions (mm)
  roomLengthMm: number;
  roomWidthMm: number;
  ceilingHeightMm: number;
  // Layer 3: Workload & Duty Cycle
  payloadKg: number;
  cogOffsetMm: number;
  gravityG: number;
  targetCycleSec: number;
  operatingHoursPerYear: number;
  // Layer 4: Engineering & Kinematic Specs
  axisCount: 6 | 8 | 9;
  d1Mm: number;
  a1Mm: number;
  a2Mm: number;
  d4Mm: number;
  d6Mm: number;
  j7TravelMm: number; // Linear track travel (mm)
  j8TravelMm: number; // Lift mast (mm) OR Door/Tilt angle (deg)
  j9TravelDeg: number; // Positioner rotation (deg)
  repeatabilityMm: number;
  // Layer 5: Operational & Reliability Specs
  mtbfHours: number;
  mttrHours: number;
  ingressRating: string;
  // Layer 6: Power & Utility Specs
  supplyVoltage: string;
  peakKva: number;
  continuousKw: number;
  utilityPressureBar: number;
  utilityMedium: string;
  // Layer 7: Safety Compliance Specs
  safetyStandard: string;
  eStopTimeMs: number;
  maxDriftLimitMm: number;
  safetyFenceClearanceMm: number;
}

export interface UseCasePreset {
  id: UseCaseId;
  shortTitle: string;
  fullTitle: string;
  badge: string;
  description: string;
  requirements: SevenLayerRequirements;
}

export const USE_CASE_PRESETS: Record<UseCaseId, UseCasePreset> = {
  PICK_PLACE_6AX: {
    id: 'PICK_PLACE_6AX',
    shortTitle: '1 · 6-Axis Heavy Pick & Place',
    fullTitle: '6-Axis Heavy Pick & Place (1,150 kg Flange Load / 5.35 m Reach)',
    badge: '6-AXIS · 1,150 kg FLANGE · 5,350 mm',
    description:
      'Fixed pedestal (d1=1,450mm), 145 bar hydropneumatic counterbalance (44 kNm relief), and 150 kg parallel clamp handling 1,000 kg payload.',
    requirements: {
      industry: 'Automotive',
      processName: 'Heavy EV Battery Tray Transfer',
      applicationNotes: '1,000 kg payload + 150 kg EOAT (1,150 kg flange load); 24 × M24 anchor bolts.',
      roomLengthMm: 12000,
      roomWidthMm: 10000,
      ceilingHeightMm: 6800,
      payloadKg: 1000,
      cogOffsetMm: 150,
      gravityG: 1.0,
      targetCycleSec: 18.0,
      operatingHoursPerYear: 6000,
      axisCount: 6,
      d1Mm: 1450,
      a1Mm: 450,
      a2Mm: 2400,
      d4Mm: 2150,
      d6Mm: 350,
      j7TravelMm: 0,
      j8TravelMm: 0,
      j9TravelDeg: 0,
      repeatabilityMm: 0.2,
      mtbfHours: 45000,
      mttrHours: 2.5,
      ingressRating: 'IP65 / IP67 Wrist',
      supplyVoltage: '415V 3-Phase AC (50/60 Hz)',
      peakKva: 48,
      continuousKw: 22.0,
      utilityPressureBar: 145,
      utilityMedium: '145 bar N2 Counterbalance + 6 bar Air',
      safetyStandard: 'ISO 13849-1 PLe / SIL 3',
      eStopTimeMs: 350,
      maxDriftLimitMm: 280,
      safetyFenceClearanceMm: 11000,
    },
  },
  ARCH_PAINT_8AX: {
    id: 'ARCH_PAINT_8AX',
    shortTitle: '2 · 8-Axis Wall Painting',
    fullTitle: '8-Axis Architectural Wall Painting (23 kg Spray Gun)',
    badge: '8-AXIS · 8 m TRACK + 2.5 m MAST',
    description:
      '7th-axis 8m floor track + 8th-axis 2.5m vertical lift mast + hollow-wrist spray gun coating an 8 m × 3.8 m wall.',
    requirements: {
      industry: 'Construction',
      processName: 'Automated Architectural Wall Coating',
      applicationNotes: '250 mm standoff & 90° normal spray tracking with door/window cutout avoidance.',
      roomLengthMm: 10000,
      roomWidthMm: 6000,
      ceilingHeightMm: 4200,
      payloadKg: 23,
      cogOffsetMm: 120,
      gravityG: 1.0,
      targetCycleSec: 42.0,
      operatingHoursPerYear: 4200,
      axisCount: 8,
      d1Mm: 850,
      a1Mm: 220,
      a2Mm: 1050,
      d4Mm: 980,
      d6Mm: 220,
      j7TravelMm: 8000,
      j8TravelMm: 2500,
      j9TravelDeg: 0,
      repeatabilityMm: 0.5,
      mtbfHours: 45000,
      mttrHours: 2.0,
      ingressRating: 'IP65 Sealed Spray Arm',
      supplyVoltage: '415V 3-Phase AC (50/60 Hz)',
      peakKva: 22,
      continuousKw: 8.5,
      utilityPressureBar: 4.5,
      utilityMedium: 'Airless Paint Manifold (4.5 bar)',
      safetyStandard: 'ISO 13849-1 PLe / SIL 3',
      eStopTimeMs: 350,
      maxDriftLimitMm: 140,
      safetyFenceClearanceMm: 10000,
    },
  },
  AUTO_PAINT_8AX: {
    id: 'AUTO_PAINT_8AX',
    shortTitle: '3 · 8-Axis Car Body Painting',
    fullTitle: '8-Axis Car Body Painting (23 kg ATEX Rotary Bell)',
    badge: '8-AXIS · ATEX BOOTH · DOOR OPENER',
    description:
      'Narrow booth (9.5 m × 4.8 m × 4.0 m) with elevated 7th-axis side rail, 23 kg ATEX rotary-bell sprayer, and 8th-axis door opener.',
    requirements: {
      industry: 'Automotive',
      processName: 'ATEX Class-A Car Body Clearcoat Booth',
      applicationNotes: 'Synchronized 8th-axis door opener actuator with electrostatic rotary bell atomizer.',
      roomLengthMm: 9500,
      roomWidthMm: 4800,
      ceilingHeightMm: 4000,
      payloadKg: 23,
      cogOffsetMm: 150,
      gravityG: 1.0,
      targetCycleSec: 36.0,
      operatingHoursPerYear: 6500,
      axisCount: 8,
      d1Mm: 750,
      a1Mm: 200,
      a2Mm: 1100,
      d4Mm: 1050,
      d6Mm: 240,
      j7TravelMm: 7500,
      j8TravelMm: 90,
      j9TravelDeg: 0,
      repeatabilityMm: 0.15,
      mtbfHours: 45000,
      mttrHours: 2.0,
      ingressRating: 'ATEX Zone 1 Ex d IIB T4',
      supplyVoltage: '415V 3-Phase AC (Purged Cabinet)',
      peakKva: 28,
      continuousKw: 11.2,
      utilityPressureBar: 6.5,
      utilityMedium: 'Dry N2 Purge + HV Paint Feed',
      safetyStandard: 'ISO 13849-1 PLe / ATEX EN 50050',
      eStopTimeMs: 350,
      maxDriftLimitMm: 120,
      safetyFenceClearanceMm: 9500,
    },
  },
  STRUCT_FAB_9AX: {
    id: 'STRUCT_FAB_9AX',
    shortTitle: 'D · 9-Axis Structural Fab',
    fullTitle: 'Use Case D — 9-Axis Heavy Structural Fabrication Cell',
    badge: '9-AXIS · TRACK + 2-DOF POSITIONER',
    description:
      '6-axis heavy arm on 7th-axis linear floor track coordinated with an 8th & 9th-axis 2-DOF Tilt/Rotate workpiece positioner.',
    requirements: {
      industry: 'Aerospace',
      processName: 'Multi-Axis Structural Frame Welding & Milling',
      applicationNotes: 'Coordinated 9-DOF kinematic chain for zero-reclamp structural frame access.',
      roomLengthMm: 11000,
      roomWidthMm: 7500,
      ceilingHeightMm: 5500,
      payloadKg: 350,
      cogOffsetMm: 260,
      gravityG: 1.0,
      targetCycleSec: 48.0,
      operatingHoursPerYear: 5800,
      axisCount: 9,
      d1Mm: 1100,
      a1Mm: 350,
      a2Mm: 1750,
      d4Mm: 1650,
      d6Mm: 300,
      j7TravelMm: 6500,
      j8TravelMm: 90,
      j9TravelDeg: 360,
      repeatabilityMm: 0.1,
      mtbfHours: 48000,
      mttrHours: 2.5,
      ingressRating: 'IP67 Foundry / Weld Spatter',
      supplyVoltage: '415V 3-Phase AC (50/60 Hz)',
      peakKva: 52,
      continuousKw: 19.5,
      utilityPressureBar: 6.0,
      utilityMedium: 'Shielding Gas + 6 bar Air',
      safetyStandard: 'ISO 13849-1 PLe / SIL 3',
      eStopTimeMs: 350,
      maxDriftLimitMm: 85,
      safetyFenceClearanceMm: 11000,
    },
  },
};

export function requirementsToKinematicSpecs(req: SevenLayerRequirements): KinematicSpecs {
  const d1 = Math.max(0.4, req.d1Mm / 1000);
  const a1 = Math.max(0.15, req.a1Mm / 1000);
  const a2 = Math.max(0.6, req.a2Mm / 1000);
  const d4 = Math.max(0.6, req.d4Mm / 1000);
  const d6 = Math.max(0.15, req.d6Mm / 1000);
  return {
    d1,
    a1,
    a2,
    d4,
    d6,
    maxReachM: a1 + a2 + d4 + d6,
    maxTcpSpeedMps: req.axisCount === 6 ? 2.2 : 1.8,
  };
}

export interface BomLineItem {
  itemNo: string;
  category: string;
  component: string;
  specification: string;
  qty: number;
  unitPriceInr: number;
}

export function generateBOM(
  req: SevenLayerRequirements,
  useCaseId: UseCaseId
): BomLineItem[] {
  const items: BomLineItem[] = [
    {
      itemNo: 'BOM-01',
      category: 'Mechanical Base',
      component: useCaseId === 'PICK_PLACE_6AX' ? 'Ribbed Ductile Cast-Iron Pedestal + 24×M24 Anchor Kit' : 'Precision Machined Turret Pedestal',
      specification: `d1=${req.d1Mm}mm, C30/37 Anchor Flange, ${req.ingressRating}`,
      qty: 1,
      unitPriceInr: useCaseId === 'PICK_PLACE_6AX' ? 1220000 : 690000,
    },
    {
      itemNo: 'BOM-02',
      category: '6-DOF Arm',
      component: 'Articulated 6-Axis Manipulator Casting & Dress Pack',
      specification: `a2=${req.a2Mm}mm, d4=${req.d4Mm}mm, d6=${req.d6Mm}mm, ±${req.repeatabilityMm}mm`,
      qty: 1,
      unitPriceInr: useCaseId === 'PICK_PLACE_6AX' ? 8250000 : 4540000,
    },
    {
      itemNo: 'BOM-03',
      category: 'Drive Train',
      component: 'High-Torque AC Servo Motors & Nabtesco RV Reducers',
      specification: `J1–J6 Closed-Loop Absolute Encoders (${req.supplyVoltage})`,
      qty: 6,
      unitPriceInr: useCaseId === 'PICK_PLACE_6AX' ? 570000 : 328000,
    },
  ];

  if (useCaseId === 'PICK_PLACE_6AX') {
    items.push({
      itemNo: 'BOM-04',
      category: 'Counterbalance',
      component: 'Closed-Loop Hydropneumatic Counterbalance + N2 Accumulator',
      specification: `145 bar N2 Charge (~44.0 kNm static torque relief)`,
      qty: 1,
      unitPriceInr: 965000,
    });
  }

  if (req.axisCount >= 8) {
    items.push({
      itemNo: 'BOM-05',
      category: 'Axis 7 Track',
      component: useCaseId === 'AUTO_PAINT_8AX' ? 'Elevated Side-Rail Linear Track (J7)' : 'Heavy-Duty Floor Linear Track (J7)',
      specification: `${req.j7TravelMm}mm Travel, Helical Rack & Pinion, Servo Driven`,
      qty: 1,
      unitPriceInr: 2225000,
    });
  }

  if (useCaseId === 'ARCH_PAINT_8AX') {
    items.push({
      itemNo: 'BOM-06',
      category: 'Axis 8 Mast',
      component: 'Vertical Telescopic Ball-Screw Lift Mast (J8)',
      specification: `${req.j8TravelMm}mm Z-Lift Travel, Dual Linear Guideways`,
      qty: 1,
      unitPriceInr: 1360000,
    });
  } else if (useCaseId === 'AUTO_PAINT_8AX') {
    items.push({
      itemNo: 'BOM-06',
      category: 'Axis 8 Opener',
      component: 'Synchronized ATEX Door & Hood Opener Arm (J8)',
      specification: `0–90° Pneumatic/Servo Actuation, Zone 1 Certified`,
      qty: 1,
      unitPriceInr: 1245000,
    });
  } else if (useCaseId === 'STRUCT_FAB_9AX') {
    items.push({
      itemNo: 'BOM-06',
      category: 'Axes 8 & 9',
      component: '2-DOF Tilt/Rotate Heavy Workpiece Positioner (J8/J9)',
      specification: `±90° Tilt (J8), ±360° Rotate (J9), 1,500 kg Fixture Capacity`,
      qty: 1,
      unitPriceInr: 2850000,
    });
  }

  items.push(
    {
      itemNo: 'BOM-07',
      category: 'EOAT & Sensing',
      component:
        useCaseId === 'PICK_PLACE_6AX'
          ? 'ISO 9409-1-A315 Parallel Clamp + 6-Axis F/T Sensor'
          : useCaseId === 'STRUCT_FAB_9AX'
          ? 'Heavy Welding/Milling Torch + Seam Tracker'
          : 'Hollow-Wrist Rotary Bell / Airless Spray Atomizer',
      specification: `${req.payloadKg} kg Rated Payload, ${req.utilityMedium}`,
      qty: 1,
      unitPriceInr: useCaseId === 'PICK_PLACE_6AX' ? 1550000 : 1040000,
    },
    {
      itemNo: 'BOM-08',
      category: 'Safety & Controls',
      component: 'Safety PLC + Dual-Channel Light Curtains & Perimeter Fence',
      specification: `${req.safetyStandard}, ${req.eStopTimeMs}ms Cat-1 E-Stop, ${req.safetyFenceClearanceMm}mm Cell`,
      qty: 1,
      unitPriceInr: 1660000,
    },
    {
      itemNo: 'BOM-09',
      category: 'Design Dossier',
      component: 'Systems Engineering Design Document & Validation Pack',
      specification: `7-Layer RTM, Kinematics/FEA, 24×M24 Civil Dwg, E-Plan, PLe/SIL-3 FMEA`,
      qty: 1,
      unitPriceInr: 385000,
    }
  );

  return items;
}

export function exportEngineeringPdf(
  req: SevenLayerRequirements,
  useCaseId: UseCaseId,
  bom: BomLineItem[],
  telemetry: {
    peakJ2TorqueKnm: number;
    peakBaseMomentKnm: number;
    foundationFzKn: number;
    estimatedCycleSec: number;
    estimatedJph: number;
    eStopDriftMm: number;
    areaCoatedM2?: number;
    filmUniformityPct?: number;
    roomCollision: boolean;
  }
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const preset = USE_CASE_PRESETS[useCaseId];
  let y = 16;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('INDUS ROBOTICS · SYSTEMS ENGINEERING & BOM SPECIFICATION', 14, 12);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${preset.fullTitle}  |  Generated: ${new Date().toISOString().slice(0, 19)}Z`, 14, 19);

  y = 35;
  doc.setTextColor(15, 23, 42);

  const addSectionTitle = (title: string) => {
    if (y > 265) {
      doc.addPage();
      y = 18;
    }
    doc.setFillColor(241, 245, 249);
    doc.rect(14, y - 4.5, 182, 6.5, 'F');
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(234, 88, 12);
    doc.text(title, 16, y);
    y += 6;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
  };

  const addRow = (label: string, value: string) => {
    if (y > 278) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.text(label, 16, y);
    doc.setFont('helvetica', 'normal');
    doc.text(value, 74, y);
    y += 5;
  };

  // Section 1: 7-Layer Requirements
  addSectionTitle('1. 7-LAYER SYSTEMS ENGINEERING REQUIREMENTS');
  addRow('L1 · Industry & Process:', `${req.industry} — ${req.processName}`);
  addRow('L2 · Room Envelope:', `${req.roomLengthMm} mm (L) × ${req.roomWidthMm} mm (W) × ${req.ceilingHeightMm} mm (H)`);
  addRow('L3 · Workload & Duty:', `${req.payloadKg} kg @ ${req.cogOffsetMm} mm CoG | ${req.gravityG.toFixed(2)}g | ${req.operatingHoursPerYear} hrs/yr`);
  addRow('L4 · Kinematics:', `${req.axisCount}-Axis | d1=${req.d1Mm}, a1=${req.a1Mm}, a2=${req.a2Mm}, d4=${req.d4Mm}, d6=${req.d6Mm} mm | ±${req.repeatabilityMm} mm`);
  addRow('L5 · Reliability:', `MTBF ${req.mtbfHours.toLocaleString()} hrs | MTTR ${req.mttrHours} hrs | ${req.ingressRating}`);
  addRow('L6 · Power & Utilities:', `${req.supplyVoltage} | Peak ${req.peakKva} kVA / ${req.continuousKw} kW | ${req.utilityMedium}`);
  addRow('L7 · Safety Compliance:', `${req.safetyStandard} | E-Stop ${req.eStopTimeMs} ms (Drift Limit ${req.maxDriftLimitMm} mm)`);

  y += 3;
  addSectionTitle('2. LIVE SIMULATION & CIVIL VALIDATION SUMMARY');
  addRow('Cycle Time & Output:', `${telemetry.estimatedCycleSec.toFixed(2)} s/cycle (${telemetry.estimatedJph} JPH)`);
  addRow('Peak J2 Net Torque:', `${telemetry.peakJ2TorqueKnm.toFixed(2)} kNm`);
  addRow('Base Overturning (M_tilt):', `${telemetry.peakBaseMomentKnm.toFixed(2)} kNm | Vertical Force F_z: ${telemetry.foundationFzKn.toFixed(2)} kN`);
  addRow('Cat-1 E-Stop Drift:', `${telemetry.eStopDriftMm.toFixed(2)} mm (Limit: ${req.maxDriftLimitMm} mm)`);
  if (useCaseId === 'ARCH_PAINT_8AX' && telemetry.areaCoatedM2 !== undefined) {
    addRow('Coating Performance:', `${telemetry.areaCoatedM2.toFixed(2)} m² Coated | ${telemetry.filmUniformityPct?.toFixed(1)}% Uniformity`);
  }
  addRow('Envelope & Safety Check:', telemetry.roomCollision ? 'FAIL — ROOM CLEARANCE / COLLISION ALERT' : 'PASS — CLEAR OF WALLS & CEILING');

  y += 3;
  addSectionTitle('3. BILL OF MATERIALS (BOM / BOQ)');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('ITEM', 16, y);
  doc.text('COMPONENT', 34, y);
  doc.text('SPECIFICATION', 108, y);
  doc.text('QTY', 160, y);
  doc.text('EST. INR', 173, y);
  y += 4.5;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, y - 2.5, 196, y - 2.5);

  let totalCost = 0;
  doc.setFont('helvetica', 'normal');
  bom.forEach((b) => {
    if (y > 276) {
      doc.addPage();
      y = 18;
    }
    const lineTotal = b.qty * b.unitPriceInr;
    totalCost += lineTotal;
    doc.text(b.itemNo, 16, y);
    doc.text(b.component.slice(0, 42), 34, y);
    doc.text(b.specification.slice(0, 32), 108, y);
    doc.text(String(b.qty), 162, y);
    doc.text(`Rs.${lineTotal.toLocaleString('en-IN')}`, 173, y);
    y += 5;
  });

  y += 2;
  doc.line(14, y - 3, 196, y - 3);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`TOTAL ESTIMATED CAPEX (EX-WORKS): INR ${totalCost.toLocaleString('en-IN')}`, 96, y + 2);

  y += 10;
  addSectionTitle('4. SYSTEMS ENGINEERING DESIGN DOCUMENT');
  addRow('Architecture & Chain:', `${req.axisCount}-DOF Articulated Manipulator (${req.d1Mm}/${req.a1Mm}/${req.a2Mm}/${req.d4Mm}/${req.d6Mm} mm)`);
  addRow('Reach & Envelope:', `Horiz. ${req.a1Mm + req.a2Mm + req.d4Mm + req.d6Mm} mm | Vert. ${req.d1Mm + req.a2Mm + req.d4Mm + req.d6Mm} mm | Room ${req.roomLengthMm}×${req.roomWidthMm}×${req.ceilingHeightMm} mm`);
  addRow('Dynamics & Relief:', `tau_static = sum(m*g*r); 145 bar N2 Counterbalance (44.0 kNm static relief)`);
  addRow('Elastostatic Comp:', `Real-time TCP sag compensation <= 0.20 mm; Repeatability ±${req.repeatabilityMm} mm`);
  addRow('Civil & Anchor Spec:', `C30/37 Reinforced Pad (3.5m×3.5m×0.8m) | 24×M24 Grade 8.8 Chemical Anchors`);
  addRow('Electrical & Utility:', `${req.supplyVoltage} | ${req.peakKva} kVA Peak / ${req.continuousKw} kW Cont. | ${req.utilityMedium}`);
  addRow('Safety & Sign-Off:', `${req.safetyStandard} | SS1 Cat-1 E-Stop (${req.eStopTimeMs} ms) | Drift <= ${req.maxDriftLimitMm} mm`);

  doc.save(`INDUS-${useCaseId}-Engineering-BOM.pdf`);
}
