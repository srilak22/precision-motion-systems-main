import { jsPDF } from 'jspdf';
import { UseCaseSpec } from '../data/useCaseRegistry';
import { generateEBOM, generateSiteBOQ } from './ebomBoqGenerator';

export function exportFourStagePdf(
  uc: UseCaseSpec,
  roomDimsMm: { length: number; width: number; height: number },
  payloadKg: number,
  gravityG: number,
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
  const ebom = generateEBOM(uc, payloadKg);
  const boq = generateSiteBOQ(uc, roomDimsMm);
  let y = 16;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12.5);
  doc.setFont('helvetica', 'bold');
  doc.text('INDUS ROBOTICS · ENGINEERING SPEC, EBOM & UNPRICED SITE BOQ', 14, 12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${uc.industry.toUpperCase()} | ${uc.name} (${uc.archetype}, ${uc.dof}) | UNPRICED RFQ / TENDER PACKAGE`,
    14,
    19
  );

  y = 34;
  doc.setTextColor(15, 23, 42);

  const section = (title: string) => {
    if (y > 262) {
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
    doc.setFontSize(8.2);
  };

  const row = (label: string, val: string) => {
    if (y > 276) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.text(label, 16, y);
    doc.setFont('helvetica', 'normal');
    doc.text(val.slice(0, 82), 62, y);
    y += 4.8;
  };

  // SECTION 1 — SYSTEMS REQUIREMENTS & CONSTRAINTS
  section('SECTION 1 · SYSTEMS REQUIREMENTS & CONSTRAINTS');
  row('Use Case & Sector:', `${uc.name} (${uc.industry} · ${uc.archetype})`);
  row('DoF Rationale:', uc.dofRationale);
  row('Room Envelope:', `${roomDimsMm.length} × ${roomDimsMm.width} × ${roomDimsMm.height} mm`);
  row('Workload & Gravity:', `${payloadKg.toFixed(1)} kg Payload | ${uc.selfWeightKg} kg Dry Mass | ${gravityG.toFixed(2)}g`);
  row('Safety & Sim Status:', `${uc.safetyStandard} | Ceiling: ${verification.ceilingBreach ? 'BREACH' : 'PASS'} | SS1 Drift: ${verification.eStopDriftMm.toFixed(1)} mm`);

  y += 2;
  // SECTION 2 — ARCHITECTURE & TRADE-OFFS
  section('SECTION 2 · ARCHITECTURE & TRADE-OFFS');
  row('Logic Power Rail:', uc.powerArchitecture.logicRail);
  row('Actuator Bus:', `${uc.powerArchitecture.motorRail} (${uc.powerArchitecture.peakPowerKw} kW Peak)`);
  row('Fieldbus & Loop:', `${uc.powerArchitecture.fieldbus} | 4-Tier RT Control Stack`);
  row('Material & Reducer:', `${uc.materials} | ${uc.reducerType}`);

  y += 2;
  // SECTION 3 — UNPRICED ENGINEERING BOM (EBOM — HARDWARE ONLY)
  section('SECTION 3 · ENGINEERING BOM (EBOM — UNPRICED HARDWARE RECIPE)');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('LVL', 15, y);
  doc.text('PART NO.', 26, y);
  doc.text('COMPONENT / SUB-ASSEMBLY', 52, y);
  doc.text('QTY', 132, y);
  doc.text('MASS', 145, y);
  doc.text('SOURCING', 165, y);
  y += 4;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, y - 2, 196, y - 2);

  doc.setFont('helvetica', 'normal');
  ebom.items.forEach((b) => {
    if (y > 276) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', b.isParent ? 'bold' : 'normal');
    doc.text(b.level, 15, y);
    doc.text(b.partNumber, 26, y);
    doc.text(b.component.slice(0, 44), 52, y);
    doc.text(`${b.qty} ${b.unit}`, 132, y);
    doc.text(`${b.totalMassKg.toFixed(1)} kg`, 145, y);
    doc.text(b.sourcingClass, 165, y);
    y += 4.6;
  });

  y += 1.5;
  doc.setFont('helvetica', 'bold');
  doc.text(
    `EBOM SUMMARY: Dry Mass ${ebom.totalDryMassKg} kg | ${ebom.uniquePartCount} Unique Parts | ${ebom.makePct}% Make / ${ebom.buyPct}% Buy | Status: RELEASE FOR RFQ (UNPRICED)`,
    16,
    y
  );

  y += 7;
  // SECTION 4 — UNPRICED SITE EXECUTION BOQ
  section('SECTION 4 · UNPRICED SITE EXECUTION BOQ (TENDER / SITE WORKS)');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('ITEM', 15, y);
  doc.text('TRADE', 27, y);
  doc.text('WORK ITEM DESCRIPTION', 56, y);
  doc.text('QTY / UNIT', 142, y);
  doc.text('RATE', 168, y);
  y += 4;
  doc.line(14, y - 2, 196, y - 2);

  doc.setFont('helvetica', 'normal');
  boq.items.forEach((item) => {
    if (y > 276) {
      doc.addPage();
      y = 18;
    }
    doc.text(item.itemNo, 15, y);
    doc.text(item.trade.slice(0, 14), 27, y);
    doc.text(item.description.slice(0, 48), 56, y);
    doc.text(`${item.measuredQty} ${item.unit}`, 142, y);
    doc.text('Contractor Bid', 168, y);
    y += 4.6;
  });

  y += 1.5;
  doc.setFont('helvetica', 'bold');
  doc.text(
    `BOQ SUMMARY: ${boq.totalItems} Measured Items | ${boq.tradesCount} Active Trades | Status: ISSUED FOR TENDERING (UNPRICED)`,
    16,
    y
  );

  doc.save(`INDUS-${uc.id}-Engineering-EBOM-BOQ.pdf`);
}
