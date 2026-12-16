import {
  DEFAULT_KINEMATIC_SPECS,
  FKResult,
  JointAnglesDeg,
  KinematicSpecs,
  Vec3,
  degToRad,
} from './kinematics';

export const EARTH_GRAVITY = 9.81; // m/s^2

export interface DynamicsTelemetry {
  j2GrossStaticTorqueNm: number;
  j2InertialTorqueNm: number;
  j2CounterbalanceTorqueNm: number;
  j2NetServoTorqueNm: number;
  j2ServoDutyCyclePct: number;
  torqueOverload: boolean;
  maxJ2TorqueKnm: number;
  baseOverturningMomentNm: number; // M_tilt
  foundationVerticalForceKn: number; // F_z (kN)
  uncompensatedDeflectionMm: number;
  compensatedDeflectionMm: number;
  payloadKg: number;
  cogOffsetMm: number;
  axialCogOffsetMm: number;
  gravityG: number;
  effectiveGravityMs2: number;
  horizontalReachM: number;
  shoulderLeverArmM: number;
  counterbalancePressureBar: number;
  counterbalanceActive: boolean;
}

export interface SafetyGuardResult {
  collisionDetected: boolean;
  reason: string | null;
}

const BASE_LINK_MASSES_KG = {
  base: 1250,
  turret: 1550,
  lowerArm: 680,
  forearm: 480,
  wristEoat: 150, // 150 kg EOAT + 1,000 kg payload = 1,150 kg total flange load
};

export interface RoomClearanceResult {
  collisionDetected: boolean;
  ceilingBreach: boolean;
  peakZMm: number;
  reason: string | null;
}

export function checkRoomClearance(
  fk: FKResult,
  roomLengthMm: number,
  roomWidthMm: number,
  ceilingHeightMm: number,
  baseOffset: Vec3 = { x: 0, y: 0, z: 0 }
): RoomClearanceResult {
  const halfL = roomLengthMm / 2000;
  const halfW = roomWidthMm / 2000;
  const maxAllowedH = (ceilingHeightMm - 300) / 1000; // Must leave >= 300 mm ceiling clearance

  let peakZ = 0;
  const points = [...fk.jointPositions, fk.tcp];
  for (const p of points) {
    const wz = p.z + baseOffset.z;
    if (wz > peakZ) peakZ = wz;
  }

  for (const p of points) {
    const wx = p.x + baseOffset.x;
    const wy = p.y + baseOffset.y;
    const wz = p.z + baseOffset.z;
    if (wz > maxAllowedH) {
      return {
        collisionDetected: true,
        ceilingBreach: true,
        peakZMm: peakZ * 1000,
        reason: `CEILING CLEARANCE BREACH (${(wz * 1000).toFixed(0)} > ${ceilingHeightMm - 300} mm limit)`,
      };
    }
    if (Math.abs(wx) > halfL || Math.abs(wy) > halfW) {
      return {
        collisionDetected: true,
        ceilingBreach: false,
        peakZMm: peakZ * 1000,
        reason: `WALL BOUNDARY BREACH (Room ${roomLengthMm}×${roomWidthMm} mm)`,
      };
    }
  }
  return { collisionDetected: false, ceilingBreach: false, peakZMm: peakZ * 1000, reason: null };
}

export function checkSafetyGuard(
  fk: FKResult,
  ikErrorMm = 0
): SafetyGuardResult {
  const rTcp = Math.hypot(fk.tcp.x, fk.tcp.y);
  if (fk.tcp.z < 0.22) {
    return { collisionDetected: true, reason: 'FLOOR STRIKE HAZARD (Z < 220 mm)' };
  }
  if (rTcp < 0.88 && fk.tcp.z < 1.25) {
    return { collisionDetected: true, reason: 'PEDESTAL DEAD-ZONE SELF-COLLISION' };
  }
  if (ikErrorMm > 25) {
    return { collisionDetected: true, reason: `OUT-OF-REACH IK ERROR (${ikErrorMm.toFixed(0)} mm)` };
  }
  return { collisionDetected: false, reason: null };
}

export function computeDynamics(
  fk: FKResult,
  jointsDeg: JointAnglesDeg,
  _jointVelDegPerSec: JointAnglesDeg,
  jointAccelDegPerSec2: JointAnglesDeg,
  payloadAttached: boolean,
  customPayloadKg: number,
  cogOffsetMm: number,
  deflectionCompensationEnabled: boolean,
  counterbalanceActive = true,
  gravityG = 1.0,
  axialCogOffsetMm = 140,
  maxJ2TorqueKnm = 55,
  specs: KinematicSpecs = DEFAULT_KINEMATIC_SPECS
): DynamicsTelemetry {
  const payloadKg = payloadAttached ? customPayloadKg : 0;
  const effectiveGravityMs2 = gravityG * EARTH_GRAVITY;

  // Scale arm masses proportionally when custom link lengths are configured
  const lowerArmMass = BASE_LINK_MASSES_KG.lowerArm * (specs.a2 / DEFAULT_KINEMATIC_SPECS.a2);
  const forearmMass = BASE_LINK_MASSES_KG.forearm * (specs.d4 / DEFAULT_KINEMATIC_SPECS.d4);

  const q1Rad = degToRad(jointsDeg[0]);
  const ux = Math.cos(q1Rad);
  const uy = Math.sin(q1Rad);
  const projectRadial = (p: Vec3) => p.x * ux + p.y * uy;

  const pJ2 = fk.jointPositions[1];
  const pJ3 = fk.jointPositions[2];
  const pJ5 = fk.jointPositions[4];
  const pTcp = fk.tcp;

  const rJ2 = projectRadial(pJ2);
  const rJ3 = projectRadial(pJ3);
  const rJ5 = projectRadial(pJ5);
  const rTcp = projectRadial(pTcp);

  const radialCogM = cogOffsetMm / 1000;
  const axialCogM = axialCogOffsetMm / 1000;

  const rCoM2 = rJ2 + 0.45 * (rJ3 - rJ2);
  const rCoM3 = rJ3 + 0.44 * (rJ5 - rJ3);
  const rCoMWrist = rJ5 + 0.50 * (rTcp - rJ5);
  const rPayloadEff = rTcp + (payloadAttached ? radialCogM * 0.65 : 0);

  const lever2 = rCoM2 - rJ2;
  const lever3 = rCoM3 - rJ2;
  const leverWrist = rCoMWrist - rJ2;
  const leverPayload = rPayloadEff - rJ2;

  const j2StaticArmNm =
    lowerArmMass * effectiveGravityMs2 * lever2 +
    forearmMass * effectiveGravityMs2 * lever3 +
    BASE_LINK_MASSES_KG.wristEoat * effectiveGravityMs2 * leverWrist;

  const j2StaticPayloadNm = payloadKg * effectiveGravityMs2 * leverPayload;
  const j2GrossStaticTorqueNm = j2StaticArmNm + j2StaticPayloadNm;

  const d2 = Math.hypot(rCoM2 - rJ2, pJ3.z - pJ2.z) * 0.45;
  const d3 = Math.hypot(rCoM3 - rJ2, (pJ3.z + pJ5.z) * 0.5 - pJ2.z);
  const dW = Math.hypot(rCoMWrist - rJ2, pJ5.z - pJ2.z);
  const dP = Math.hypot(rPayloadEff - rJ2, pTcp.z - axialCogM - pJ2.z);

  const I_eff_J2 =
    lowerArmMass * d2 * d2 +
    forearmMass * d3 * d3 +
    BASE_LINK_MASSES_KG.wristEoat * dW * dW +
    payloadKg * dP * dP;

  const q2AccRad = degToRad(jointAccelDegPerSec2[1]);
  const q3AccRad = degToRad(jointAccelDegPerSec2[2]);
  const j2InertialTorqueNm = I_eff_J2 * (q2AccRad + 0.45 * q3AccRad);

  // Hydropneumatic Counterbalance: 145 bar N2 charge offsetting up to 44.0 kNm static torque
  const q2Rad = degToRad(jointsDeg[1]);
  const nominalCbNm = 44000 * Math.min(1, Math.max(0.25, Math.abs(Math.sin(q2Rad)) * 1.15));
  const j2CounterbalanceTorqueNm = counterbalanceActive
    ? Math.min(Math.max(0, j2GrossStaticTorqueNm), nominalCbNm)
    : 0;

  const j2NetServoTorqueNm =
    j2GrossStaticTorqueNm + j2InertialTorqueNm - j2CounterbalanceTorqueNm;

  const maxTorqueNm = Math.max(1000, maxJ2TorqueKnm * 1000);
  const j2ServoDutyCyclePct = (Math.abs(j2NetServoTorqueNm) / maxTorqueNm) * 100;
  const torqueOverload = Math.abs(j2NetServoTorqueNm) > maxTorqueNm;

  const baseOverturningMomentNm =
    BASE_LINK_MASSES_KG.turret * effectiveGravityMs2 * 0.12 +
    lowerArmMass * effectiveGravityMs2 * rCoM2 +
    forearmMass * effectiveGravityMs2 * rCoM3 +
    BASE_LINK_MASSES_KG.wristEoat * effectiveGravityMs2 * rCoMWrist +
    payloadKg * effectiveGravityMs2 * rPayloadEff +
    j2InertialTorqueNm;

  const totalMassKg =
    BASE_LINK_MASSES_KG.base +
    BASE_LINK_MASSES_KG.turret +
    lowerArmMass +
    forearmMass +
    BASE_LINK_MASSES_KG.wristEoat +
    payloadKg;
  const verticalDynamicAccel = Math.abs(q2AccRad) * 0.35;
  const foundationVerticalForceKn = (totalMassKg * (effectiveGravityMs2 + verticalDynamicAccel)) / 1000;

  const counterbalancePressureBar = counterbalanceActive
    ? (145 + 18 * Math.sin(q2Rad) + (payloadAttached ? (payloadKg / 1000) * 6 : 0)) * Math.max(0.25, gravityG)
    : 0;

  const reachRatio = Math.max(0, rTcp / Math.max(1.0, specs.maxReachM));
  const stiffnessFactor = 4.20 / 85000;
  const uncompensatedDeflectionMm = Math.max(
    0.05,
    Math.abs(j2GrossStaticTorqueNm) * stiffnessFactor * (0.45 + 0.55 * reachRatio)
  );
  const compensatedDeflectionMm = deflectionCompensationEnabled
    ? Math.min(0.18, uncompensatedDeflectionMm * 0.038)
    : uncompensatedDeflectionMm;

  return {
    j2GrossStaticTorqueNm,
    j2InertialTorqueNm,
    j2CounterbalanceTorqueNm,
    j2NetServoTorqueNm,
    j2ServoDutyCyclePct,
    torqueOverload,
    maxJ2TorqueKnm,
    baseOverturningMomentNm,
    foundationVerticalForceKn,
    uncompensatedDeflectionMm,
    compensatedDeflectionMm,
    payloadKg,
    cogOffsetMm,
    axialCogOffsetMm,
    gravityG,
    effectiveGravityMs2,
    horizontalReachM: Math.hypot(pTcp.x, pTcp.y),
    shoulderLeverArmM: Math.max(0, leverPayload),
    counterbalancePressureBar,
    counterbalanceActive,
  };
}
