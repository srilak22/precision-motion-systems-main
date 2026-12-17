import { jsPDF } from 'jspdf';
import { UseCaseSpec } from '../data/useCaseRegistry';

export function exportFourStagePdf(
  uc: UseCaseSpec,
  roomDimsMm: { length: number; width: number; height: number },
  payloadKg: number,
  gravityG: number,
  budgetCapInr: number,
  verification: {
    peakJ2TorqueKnm: number;
    peakBaseMomentKnm: number;
    eStopDriftMm: number;
    ceilingBreach: boolean;
    torqueOverload: boolean;
    batteryPct: number;
  }
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 16;

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('INDUS ROBOTICS · 4-STAGE SYSTEMS ENGINEERING & BOM REPORT', 14, 12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${uc.industry.toUpperCase()} | ${uc.name} (${uc.archetype}, ${uc.dof}) | ${new Date().toISOString().slice(0, 19)}Z`, 14, 19);

  y = 34;
  doc.setTextColor(15, 23, 42);

  const section = (title: string) => {
    if (y > 265) {
      doc.addPage();
      y = 18;
    }
    doc.setFillColor(241, 245, 249);
    doc.rect(14, y - 4.5, 182, 6.5, 'F');
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(234, 88, 12);
    doc.text(title, 16, y);
    y += 6;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
  };

  const row = (label: string, val: string) => {
    if (y > 276) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.text(label, 16, y);
    doc.setFont('helvetica', 'normal');
    doc.text(val.slice(0, 78), 66, y);
    y += 5;
  };

  // Stage 1
  section('STAGE 1 · SELECTED USE CASE & REQUIREMENTS SUMMARY');
  row('Use Case & Sector:', `${uc.name} (${uc.industry})`);
  row('Room Clearance:', `${roomDimsMm.length} × ${roomDimsMm.width} × ${roomDimsMm.height} mm`);
  row('Workload & Gravity:', `${payloadKg.toFixed(1)} kg payload | ${uc.selfWeightKg} kg self-wt | ${gravityG.toFixed(2)}g`);
  row('Safety & Budget Cap:', `${uc.safetyStandard} | Target Cap: INR ${budgetCapInr.toLocaleString('en-IN')}`);

  y += 2;
  // Stage 2
  section('STAGE 2 · POWER RAILS, FIELDBUS & SOFTWARE ARCHITECTURE');
  row('Clean Logic Rail:', uc.powerArchitecture.logicRail);
  row('High-Power Actuator:', `${uc.powerArchitecture.motorRail} (${uc.powerArchitecture.peakPowerKw} kW Peak)`);
  row('Comm. Fieldbus:', uc.powerArchitecture.fieldbus);
  row('Software Stack:', 'HMI/Planner -> IK/Dynamics Solver -> 1 kHz RT Loop -> Drive PID/FOC');

  y += 2;
  // Stage 3
  section('STAGE 3 · CONCEPT TRADE-OFF RATIONALE');
  row('Kinematics & DoF:', `${uc.archetype} (${uc.dof}) — ${uc.speedDesc}`);
  row('DoF Rationale:', uc.dofRationale);
  row('Materials & Reducer:', `${uc.materials} | ${uc.reducerType}`);

  y += 2;
  // Stage 4
  section('STAGE 4 · SIMULATION VERIFICATION & COSTED BOM (INR)');
  row('Ceiling & Boundary:', verification.ceilingBreach ? 'FAIL — CEILING/WALL BREACH' : 'PASS — CLEAR OF ROOM BOUNDARY');
  row('Peak J2 / M_tilt:', `${verification.peakJ2TorqueKnm.toFixed(2)} kNm J2 | ${verification.peakBaseMomentKnm.toFixed(2)} kNm Base | Overload: ${verification.torqueOverload ? 'YES' : 'NO'}`);
  row('E-Stop / Battery:', `SS1 Drift ${verification.eStopDriftMm.toFixed(1)} mm (Spring Brake Hold) | Battery ${verification.batteryPct.toFixed(0)}%`);

  y += 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('ITEM', 16, y);
  doc.text('COMPONENT', 34, y);
  doc.text('SPECIFICATION', 108, y);
  doc.text('QTY', 160, y);
  doc.text('EST. INR', 173, y);
  y += 4;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, y - 2, 196, y - 2);

  let total = 0;
  doc.setFont('helvetica', 'normal');
  uc.bomItems.forEach((b) => {
    if (y > 276) {
      doc.addPage();
      y = 18;
    }
    const lineTotal = b.qty * b.unitPriceInr;
    total += lineTotal;
    doc.text(b.itemNo, 16, y);
    doc.text(b.component.slice(0, 40), 34, y);
    doc.text(b.specification.slice(0, 32), 108, y);
    doc.text(String(b.qty), 162, y);
    doc.text(`Rs.${lineTotal.toLocaleString('en-IN')}`, 173, y);
    y += 5;
  });

  y += 2;
  doc.line(14, y - 3, 196, y - 3);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`TOTAL COSTED BOQ (EX-WORKS): INR ${total.toLocaleString('en-IN')}`, 98, y + 2);

  doc.save(`INDUS-${uc.id}-4Stage-Spec-BOM.pdf`);
}
