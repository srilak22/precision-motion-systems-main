import {
  DEFAULT_KINEMATIC_SPECS,
  JointAnglesDeg,
  KinematicSpecs,
  Vec3,
  computeJointSegmentDuration,
  evaluateSCurve,
  interpolateJointsSCurve,
  solveIK,
} from './kinematics';

export type MassUnit = 'g' | 'kg' | 'ton' | 'lbs';

export function massToKg(val: number, unit: MassUnit): number {
  switch (unit) {
    case 'g':
      return val / 1000;
    case 'kg':
      return val;
    case 'ton':
      return val * 1000;
    case 'lbs':
      return val * 0.45359237;
  }
}

export function kgToDisplayUnit(kg: number, unit: MassUnit): number {
  switch (unit) {
    case 'g':
      return kg * 1000;
    case 'kg':
      return kg;
    case 'ton':
      return kg / 1000;
    case 'lbs':
      return kg / 0.45359237;
  }
}

export function formatMassDisplay(kg: number, unit: MassUnit): string {
  const v = kgToDisplayUnit(kg, unit);
  if (unit === 'ton') return `${v.toFixed(2)} ton`;
  if (unit === 'g') return `${Math.round(v).toLocaleString()} g`;
  if (unit === 'lbs') return `${v.toFixed(0)} lbs`;
  return `${v.toFixed(0)} kg`;
}

export type PayloadPresetId = 'EV_BATTERY' | 'STEEL_BILLET' | 'AERO_PANEL';
export type EoatType = 'PARALLEL_CLAMP' | 'VACUUM_FRAME' | 'MAGNETIC_BEAM';

export interface PayloadPreset {
  id: PayloadPresetId;
  name: string;
  massKg: number;
  cogOffsetMm: number;
  dimensionsM: [number, number, number];
  recommendedEoat: EoatType;
}

export const PAYLOAD_PRESETS: Record<PayloadPresetId, PayloadPreset> = {
  EV_BATTERY: {
    id: 'EV_BATTERY',
    name: 'EV Battery Pack',
    massKg: 850,
    cogOffsetMm: 280,
    dimensionsM: [1.15, 0.72, 0.24],
    recommendedEoat: 'VACUUM_FRAME',
  },
  STEEL_BILLET: {
    id: 'STEEL_BILLET',
    name: 'Machined Steel Billet',
    massKg: 1000,
    cogOffsetMm: 220,
    dimensionsM: [0.95, 0.65, 0.28],
    recommendedEoat: 'PARALLEL_CLAMP',
  },
  AERO_PANEL: {
    id: 'AERO_PANEL',
    name: 'Aerospace Wing Panel',
    massKg: 450,
    cogOffsetMm: 420,
    dimensionsM: [1.45, 0.85, 0.14],
    recommendedEoat: 'VACUUM_FRAME',
  },
};

export const EOAT_LABELS: Record<EoatType, string> = {
  PARALLEL_CLAMP: 'Heavy Parallel Clamp',
  VACUUM_FRAME: 'Vacuum Suction Frame',
  MAGNETIC_BEAM: 'Electromagnetic Lifting Beam',
};

export type PickPlaceState =
  | 'HOME'
  | 'APPROACH_PICK'
  | 'DESCEND_PICK'
  | 'GRIP_ENGAGE'
  | 'RETRACT_LIFT'
  | 'TRANSIT_TRANSFER'
  | 'APPROACH_PLACE'
  | 'DESCEND_PLACE'
  | 'GRIP_RELEASE'
  | 'RETRACT_HOME';

export const DEFAULT_STATION_A: Vec3 = { x: 3.8, y: -1.9, z: 0.95 };
export const DEFAULT_STATION_B: Vec3 = { x: 3.6, y: 2.1, z: 1.35 };
export const HOME_JOINTS: JointAnglesDeg = [0, 12, -12, 0, 90, 0];

export function getWaypointJoints(
  pos: Vec3,
  seed?: JointAnglesDeg,
  specs: KinematicSpecs = DEFAULT_KINEMATIC_SPECS
): { joints: JointAnglesDeg; ikErrorMm: number; nearSingularity: boolean; limitHit: boolean } {
  const yawDeg = (Math.atan2(pos.y, pos.x) * 180) / Math.PI;
  const ik = solveIK(pos, { roll: 0, pitch: 90, yaw: yawDeg }, seed, 80, specs);
  return {
    joints: ik.joints,
    ikErrorMm: ik.positionErrorMm,
    nearSingularity: ik.nearSingularity,
    limitHit: ik.limitHit,
  };
}

export interface CycleSegmentContext {
  state: PickPlaceState;
  elapsedInState: number;
  durationInState: number;
  startJoints: JointAnglesDeg;
  targetJoints: JointAnglesDeg;
  startTcp: Vec3;
  targetTcp: Vec3;
  payloadAttached: boolean;
  gripperOpenRatio: number;
  payloadLocation: 'STATION_A' | 'TCP' | 'STATION_B' | 'CUSTOM';
  customDropPos: Vec3 | null;
  cycleTimeSec: number;
  lastCompletedCycleSec: number;
  completedCycles: number;
  ikErrorMm: number;
}

export function createInitialCycleContext(): CycleSegmentContext {
  return {
    state: 'HOME',
    elapsedInState: 0,
    durationInState: 0.5,
    startJoints: [...HOME_JOINTS],
    targetJoints: [...HOME_JOINTS],
    startTcp: { x: 2.8, y: 0, z: 2.8 },
    targetTcp: { x: 2.8, y: 0, z: 2.8 },
    payloadAttached: false,
    gripperOpenRatio: 1.0,
    payloadLocation: 'STATION_A',
    customDropPos: null,
    cycleTimeSec: 0,
    lastCompletedCycleSec: 0,
    completedCycles: 0,
    ikErrorMm: 0,
  };
}

export function estimateCycleMetrics(
  stationA: Vec3,
  stationB: Vec3,
  speedOverridePct: number,
  specs: KinematicSpecs = DEFAULT_KINEMATIC_SPECS
): { estimatedCycleSec: number; estimatedJph: number } {
  const scale = Math.max(0.1, Math.min(1.0, speedOverridePct / 100));
  const jApproachPick = getWaypointJoints(
    { x: stationA.x, y: stationA.y, z: stationA.z + 0.85 },
    HOME_JOINTS,
    specs
  ).joints;
  const jTransitEnd = getWaypointJoints(
    { x: stationB.x, y: stationB.y, z: stationB.z + 0.75 },
    jApproachPick,
    specs
  ).joints;

  const t1 = computeJointSegmentDuration(HOME_JOINTS, jApproachPick, speedOverridePct);
  const t2 = 1.35 / scale;
  const t3 = 0.65 / Math.max(0.4, scale);
  const t4 = 1.45 / scale;
  const t5 = computeJointSegmentDuration(jApproachPick, jTransitEnd, speedOverridePct);
  const t6 = 0.95 / scale;
  const t7 = 1.15 / scale;
  const t8 = 0.65 / Math.max(0.4, scale);
  const t9 = computeJointSegmentDuration(jTransitEnd, HOME_JOINTS, speedOverridePct);

  const total = t1 + t2 + t3 + t4 + t5 + t6 + t7 + t8 + t9;
  return {
    estimatedCycleSec: total,
    estimatedJph: total > 0 ? Math.round(3600 / total) : 0,
  };
}

const NEXT_STATE: Record<PickPlaceState, PickPlaceState> = {
  HOME: 'APPROACH_PICK',
  APPROACH_PICK: 'DESCEND_PICK',
  DESCEND_PICK: 'GRIP_ENGAGE',
  GRIP_ENGAGE: 'RETRACT_LIFT',
  RETRACT_LIFT: 'TRANSIT_TRANSFER',
  TRANSIT_TRANSFER: 'APPROACH_PLACE',
  APPROACH_PLACE: 'DESCEND_PLACE',
  DESCEND_PLACE: 'GRIP_RELEASE',
  GRIP_RELEASE: 'RETRACT_HOME',
  RETRACT_HOME: 'HOME',
};

export function setupStateTransition(
  ctx: CycleSegmentContext,
  nextState: PickPlaceState,
  currentJoints: JointAnglesDeg,
  speedOverridePct: number,
  stationA: Vec3,
  stationB: Vec3,
  specs: KinematicSpecs = DEFAULT_KINEMATIC_SPECS
): CycleSegmentContext {
  const scale = Math.max(0.1, Math.min(1.0, speedOverridePct / 100));
  const out: CycleSegmentContext = {
    ...ctx,
    state: nextState,
    elapsedInState: 0,
    startJoints: [...currentJoints],
    ikErrorMm: 0,
  };

  switch (nextState) {
    case 'HOME': {
      out.targetJoints = [...HOME_JOINTS];
      out.durationInState = Math.max(0.5, computeJointSegmentDuration(currentJoints, HOME_JOINTS, speedOverridePct));
      out.payloadAttached = false;
      out.payloadLocation = 'STATION_A';
      out.customDropPos = null;
      out.gripperOpenRatio = 1.0;
      break;
    }
    case 'APPROACH_PICK': {
      out.payloadAttached = false;
      out.payloadLocation = 'STATION_A';
      out.customDropPos = null;
      out.gripperOpenRatio = 1.0;
      const p: Vec3 = { x: stationA.x, y: stationA.y, z: stationA.z + 0.85 };
      const wp = getWaypointJoints(p, currentJoints, specs);
      out.targetTcp = p;
      out.targetJoints = wp.joints;
      out.ikErrorMm = wp.ikErrorMm;
      out.durationInState = computeJointSegmentDuration(currentJoints, out.targetJoints, speedOverridePct);
      break;
    }
    case 'DESCEND_PICK': {
      out.startTcp = { x: stationA.x, y: stationA.y, z: stationA.z + 0.85 };
      out.targetTcp = { ...stationA };
      const wp = getWaypointJoints(out.targetTcp, currentJoints, specs);
      out.targetJoints = wp.joints;
      out.ikErrorMm = wp.ikErrorMm;
      out.durationInState = 1.35 / scale;
      break;
    }
    case 'GRIP_ENGAGE': {
      out.targetJoints = [...currentJoints];
      out.durationInState = 0.65 / Math.max(0.4, scale);
      break;
    }
    case 'RETRACT_LIFT': {
      out.payloadAttached = true;
      out.payloadLocation = 'TCP';
      out.gripperOpenRatio = 0.0;
      out.startTcp = { ...stationA };
      out.targetTcp = { x: stationA.x, y: stationA.y, z: stationA.z + 0.95 };
      const wp = getWaypointJoints(out.targetTcp, currentJoints, specs);
      out.targetJoints = wp.joints;
      out.ikErrorMm = wp.ikErrorMm;
      out.durationInState = 1.45 / scale;
      break;
    }
    case 'TRANSIT_TRANSFER': {
      const p: Vec3 = { x: stationB.x, y: stationB.y, z: stationB.z + 0.75 };
      const wp = getWaypointJoints(p, currentJoints, specs);
      out.targetTcp = p;
      out.targetJoints = wp.joints;
      out.ikErrorMm = wp.ikErrorMm;
      out.durationInState = computeJointSegmentDuration(currentJoints, out.targetJoints, speedOverridePct);
      break;
    }
    case 'APPROACH_PLACE': {
      out.startTcp = { x: stationB.x, y: stationB.y, z: stationB.z + 0.75 };
      out.targetTcp = { x: stationB.x, y: stationB.y, z: stationB.z + 0.35 };
      const wp = getWaypointJoints(out.targetTcp, currentJoints, specs);
      out.targetJoints = wp.joints;
      out.ikErrorMm = wp.ikErrorMm;
      out.durationInState = 0.95 / scale;
      break;
    }
    case 'DESCEND_PLACE': {
      out.startTcp = { x: stationB.x, y: stationB.y, z: stationB.z + 0.35 };
      out.targetTcp = { ...stationB };
      const wp = getWaypointJoints(out.targetTcp, currentJoints, specs);
      out.targetJoints = wp.joints;
      out.ikErrorMm = wp.ikErrorMm;
      out.durationInState = 1.15 / scale;
      break;
    }
    case 'GRIP_RELEASE': {
      out.targetJoints = [...currentJoints];
      out.durationInState = 0.65 / Math.max(0.4, scale);
      break;
    }
    case 'RETRACT_HOME': {
      out.payloadAttached = false;
      out.payloadLocation = 'STATION_B';
      out.gripperOpenRatio = 1.0;
      out.targetJoints = [...HOME_JOINTS];
      out.durationInState = computeJointSegmentDuration(currentJoints, HOME_JOINTS, speedOverridePct);
      break;
    }
  }

  return out;
}

export function stepPickPlaceCycle(
  ctx: CycleSegmentContext,
  dt: number,
  currentJoints: JointAnglesDeg,
  speedOverridePct: number,
  stationA: Vec3,
  stationB: Vec3,
  specs: KinematicSpecs = DEFAULT_KINEMATIC_SPECS
): { ctx: CycleSegmentContext; joints: JointAnglesDeg } {
  const nextCtx: CycleSegmentContext = {
    ...ctx,
    elapsedInState: ctx.elapsedInState + dt,
    cycleTimeSec: ctx.state === 'HOME' ? ctx.cycleTimeSec : ctx.cycleTimeSec + dt,
  };

  const u = Math.min(1, nextCtx.elapsedInState / Math.max(0.05, nextCtx.durationInState));
  const { s } = evaluateSCurve(u);

  let nextJoints: JointAnglesDeg = [...currentJoints];

  if (
    nextCtx.state === 'DESCEND_PICK' ||
    nextCtx.state === 'RETRACT_LIFT' ||
    nextCtx.state === 'APPROACH_PLACE' ||
    nextCtx.state === 'DESCEND_PLACE'
  ) {
    const p: Vec3 = {
      x: nextCtx.startTcp.x + (nextCtx.targetTcp.x - nextCtx.startTcp.x) * s,
      y: nextCtx.startTcp.y + (nextCtx.targetTcp.y - nextCtx.startTcp.y) * s,
      z: nextCtx.startTcp.z + (nextCtx.targetTcp.z - nextCtx.startTcp.z) * s,
    };
    const yawDeg = (Math.atan2(p.y, p.x) * 180) / Math.PI;
    const ik = solveIK(p, { roll: 0, pitch: 90, yaw: yawDeg }, currentJoints, 28, specs);
    nextJoints = ik.joints;
    nextCtx.ikErrorMm = ik.positionErrorMm;
  } else if (nextCtx.state === 'GRIP_ENGAGE') {
    nextCtx.gripperOpenRatio = 1.0 - s;
    if (u >= 0.85) {
      nextCtx.payloadAttached = true;
      nextCtx.payloadLocation = 'TCP';
    }
  } else if (nextCtx.state === 'GRIP_RELEASE') {
    nextCtx.gripperOpenRatio = s;
    if (u >= 0.35) {
      nextCtx.payloadAttached = false;
      nextCtx.payloadLocation = 'STATION_B';
    }
  } else {
    nextJoints = interpolateJointsSCurve(nextCtx.startJoints, nextCtx.targetJoints, u);
  }

  if (u >= 1.0) {
    const nextState = NEXT_STATE[nextCtx.state];
    const transitioned = setupStateTransition(
      nextCtx,
      nextState,
      nextJoints,
      speedOverridePct,
      stationA,
      stationB,
      specs
    );
    if (nextState === 'HOME') {
      transitioned.lastCompletedCycleSec = nextCtx.cycleTimeSec;
      transitioned.completedCycles = nextCtx.completedCycles + 1;
      transitioned.cycleTimeSec = 0;
    }
    return { ctx: transitioned, joints: nextJoints };
  }

  return { ctx: nextCtx, joints: nextJoints };
}
