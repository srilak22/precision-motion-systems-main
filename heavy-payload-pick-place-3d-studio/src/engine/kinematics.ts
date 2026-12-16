/**
 * 6-DOF Heavy-Duty Industrial Robot Kinematics & S-Curve Trajectory Engine
 * Coordinate System: Robotics World Frame (+X forward, +Y left, +Z up, meters)
 * Default horizontal reach: a1 (450mm) + a2 (2150mm) + d4 (2050mm) + d6 (350mm) = 5,000 mm
 */

export type JointAnglesDeg = [number, number, number, number, number, number];

export interface ExternalAxes {
  j7: number; // Linear track travel (meters)
  j8: number; // Lift mast (meters) or Door/Tilt (deg)
  j9: number; // Positioner rotation (deg)
}

export interface JointSpec {
  name: string;
  label: string;
  minDeg: number;
  maxDeg: number;
  maxSpeedDegPerSec: number;
  maxAccelDegPerSec2: number;
}

export interface KinematicSpecs {
  d1: number; // Base height (m)
  a1: number; // Forward shoulder offset (m)
  a2: number; // Lower arm length (m)
  d4: number; // Combined upper arm + forearm length (m)
  d6: number; // Wrist-to-flange/TCP offset (m)
  maxReachM: number; // a1 + a2 + d4 + d6
  maxTcpSpeedMps: number;
}

export const DEFAULT_KINEMATIC_SPECS: KinematicSpecs = {
  d1: 1.100,
  a1: 0.450,
  a2: 2.150,
  d4: 2.050,
  d6: 0.350,
  maxReachM: 5.000,
  maxTcpSpeedMps: 2.2,
};

export const ROBOT_SPECS = {
  model: 'TITAN-1000X-5000',
  ...DEFAULT_KINEMATIC_SPECS,
  payloadCapacityKg: 1000,
  joints: [
    { name: 'J1', label: 'Waist (Z)', minDeg: -180, maxDeg: 180, maxSpeedDegPerSec: 45, maxAccelDegPerSec2: 90 },
    { name: 'J2', label: 'Shoulder (Y)', minDeg: -60, maxDeg: 75, maxSpeedDegPerSec: 40, maxAccelDegPerSec2: 80 },
    { name: 'J3', label: 'Elbow (Y)', minDeg: -110, maxDeg: 80, maxSpeedDegPerSec: 40, maxAccelDegPerSec2: 80 },
    { name: 'J4', label: 'Forearm (X)', minDeg: -360, maxDeg: 360, maxSpeedDegPerSec: 65, maxAccelDegPerSec2: 140 },
    { name: 'J5', label: 'Wrist Pitch (Y)', minDeg: -120, maxDeg: 120, maxSpeedDegPerSec: 60, maxAccelDegPerSec2: 130 },
    { name: 'J6', label: 'Flange Roll (X)', minDeg: -360, maxDeg: 360, maxSpeedDegPerSec: 85, maxAccelDegPerSec2: 180 },
  ] as JointSpec[],
};

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Mat4 {
  m: number[];
}

export interface FKResult {
  tcp: Vec3;
  rpyDeg: { roll: number; pitch: number; yaw: number };
  tcpRotation: number[];
  jointPositions: Vec3[];
  jointAxes: Vec3[];
  transforms: Mat4[];
}

export interface IKResult {
  joints: JointAnglesDeg;
  converged: boolean;
  positionErrorMm: number;
  orientationErrorDeg: number;
  nearSingularity: boolean;
  limitHit: boolean;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function degToRad(d: number): number {
  return d * DEG2RAD;
}

export function radToDeg(r: number): number {
  return r * RAD2DEG;
}

export function clampJoints(q: JointAnglesDeg): { joints: JointAnglesDeg; limitHit: boolean } {
  let limitHit = false;
  const out: JointAnglesDeg = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 6; i++) {
    const spec = ROBOT_SPECS.joints[i];
    if (q[i] < spec.minDeg) {
      out[i] = spec.minDeg;
      limitHit = true;
    } else if (q[i] > spec.maxDeg) {
      out[i] = spec.maxDeg;
      limitHit = true;
    } else {
      out[i] = q[i];
    }
  }
  return { joints: out, limitHit };
}

function mat4Identity(): Mat4 {
  return {
    m: [
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ],
  };
}

function mat4Mul(a: Mat4, b: Mat4): Mat4 {
  const out = new Array<number>(16).fill(0);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      out[r * 4 + c] =
        a.m[r * 4 + 0] * b.m[0 * 4 + c] +
        a.m[r * 4 + 1] * b.m[1 * 4 + c] +
        a.m[r * 4 + 2] * b.m[2 * 4 + c] +
        a.m[r * 4 + 3] * b.m[3 * 4 + c];
    }
  }
  return { m: out };
}

function mat4Translate(x: number, y: number, z: number): Mat4 {
  return {
    m: [
      1, 0, 0, x,
      0, 1, 0, y,
      0, 0, 1, z,
      0, 0, 0, 1,
    ],
  };
}

function mat4RotX(rad: number): Mat4 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    m: [
      1, 0, 0, 0,
      0, c, -s, 0,
      0, s, c, 0,
      0, 0, 0, 1,
    ],
  };
}

function mat4RotY(rad: number): Mat4 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    m: [
      c, 0, s, 0,
      0, 1, 0, 0,
      -s, 0, c, 0,
      0, 0, 0, 1,
    ],
  };
}

function mat4RotZ(rad: number): Mat4 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    m: [
      c, -s, 0, 0,
      s, c, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ],
  };
}

function getPos(t: Mat4): Vec3 {
  return { x: t.m[3], y: t.m[7], z: t.m[11] };
}

function getCol(t: Mat4, col: number): Vec3 {
  return { x: t.m[0 * 4 + col], y: t.m[1 * 4 + col], z: t.m[2 * 4 + col] };
}

export function eulerRPYToMat3(rollDeg: number, pitchDeg: number, yawDeg: number): number[] {
  const r = degToRad(rollDeg);
  const p = degToRad(pitchDeg);
  const y = degToRad(yawDeg);
  const cr = Math.cos(r), sr = Math.sin(r);
  const cp = Math.cos(p), sp = Math.sin(p);
  const cy = Math.cos(y), sy = Math.sin(y);

  return [
    cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr,
    sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr,
    -sp,     cp * sr,                cp * cr,
  ];
}

export function mat3ToEulerRPY(R: number[]): { roll: number; pitch: number; yaw: number } {
  const sy = -R[6];
  const cp = Math.sqrt(R[0] * R[0] + R[3] * R[3]);
  let roll = 0, pitch = 0, yaw = 0;

  if (cp > 1e-6) {
    roll = Math.atan2(R[7], R[8]);
    pitch = Math.atan2(sy, cp);
    yaw = Math.atan2(R[3], R[0]);
  } else {
    roll = Math.atan2(-R[5], R[4]);
    pitch = Math.atan2(sy, cp);
    yaw = 0;
  }

  return {
    roll: radToDeg(roll),
    pitch: radToDeg(pitch),
    yaw: radToDeg(yaw),
  };
}

/**
 * Exact 4x4 Homogeneous Transformation Forward Kinematics with dynamic link specs
 */
export function computeFK(
  jointsDeg: JointAnglesDeg,
  specs: KinematicSpecs = DEFAULT_KINEMATIC_SPECS
): FKResult {
  const q = jointsDeg.map(degToRad);
  const { d1, a1, a2, d4, d6 } = specs;

  const T1 = mat4Mul(mat4Translate(0, 0, d1), mat4RotZ(q[0]));
  const T2 = mat4Mul(T1, mat4Mul(mat4Translate(a1, 0, 0), mat4RotY(q[1])));
  const T3 = mat4Mul(T2, mat4Mul(mat4Translate(0, 0, a2), mat4RotY(q[2])));
  const T4 = mat4Mul(T3, mat4Mul(mat4Translate(d4, 0, 0), mat4RotX(q[3])));
  const T5 = mat4Mul(T4, mat4RotY(q[4]));
  const T6 = mat4Mul(T5, mat4Mul(mat4RotX(q[5]), mat4Translate(d6, 0, 0)));

  const transforms = [mat4Identity(), T1, T2, T3, T4, T5, T6];

  const jointPositions: Vec3[] = [
    getPos(T1),
    getPos(T2),
    getPos(T3),
    getPos(T4),
    getPos(T5),
    getPos(T6),
  ];

  const jointAxes: Vec3[] = [
    getCol(T1, 2),
    getCol(T2, 1),
    getCol(T3, 1),
    getCol(T4, 0),
    getCol(T5, 1),
    getCol(T6, 0),
  ];

  const tcpRotation = [
    T6.m[0], T6.m[1], T6.m[2],
    T6.m[4], T6.m[5], T6.m[6],
    T6.m[8], T6.m[9], T6.m[10],
  ];

  const tcp = getPos(T6);
  const rpyDeg = mat3ToEulerRPY(tcpRotation);

  return {
    tcp,
    rpyDeg,
    tcpRotation,
    jointPositions,
    jointAxes,
    transforms,
  };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function orientationError(Rcurr: number[], Rdes: number[]): Vec3 {
  const nc: Vec3 = { x: Rcurr[0], y: Rcurr[3], z: Rcurr[6] };
  const sc: Vec3 = { x: Rcurr[1], y: Rcurr[4], z: Rcurr[7] };
  const ac: Vec3 = { x: Rcurr[2], y: Rcurr[5], z: Rcurr[8] };

  const nd: Vec3 = { x: Rdes[0], y: Rdes[3], z: Rdes[6] };
  const sd: Vec3 = { x: Rdes[1], y: Rdes[4], z: Rdes[7] };
  const ad: Vec3 = { x: Rdes[2], y: Rdes[5], z: Rdes[8] };

  const c1 = cross(nc, nd);
  const c2 = cross(sc, sd);
  const c3 = cross(ac, ad);

  return {
    x: 0.5 * (c1.x + c2.x + c3.x),
    y: 0.5 * (c1.y + c2.y + c3.y),
    z: 0.5 * (c1.z + c2.z + c3.z),
  };
}

function solveLinear6x6(A: number[][], b: number[]): number[] {
  const n = 6;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        maxRow = r;
      }
    }
    if (maxRow !== col) {
      const tmp = M[col];
      M[col] = M[maxRow];
      M[maxRow] = tmp;
    }

    const pivot = M[col][col];
    if (Math.abs(pivot) < 1e-12) continue;

    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= M[r][c] * x[c];
    }
    x[r] = Math.abs(M[r][r]) > 1e-12 ? sum / M[r][r] : 0;
  }
  return x;
}

function analyticalSeed(
  targetTcp: Vec3,
  targetR: number[],
  specs: KinematicSpecs
): JointAnglesDeg {
  const { d1, a1, a2, d4, d6 } = specs;
  const ax = targetR[0];
  const ay = targetR[3];
  const az = targetR[6];

  const wx = targetTcp.x - d6 * ax;
  const wy = targetTcp.y - d6 * ay;
  const wz = targetTcp.z - d6 * az;

  const j1 = radToDeg(Math.atan2(wy, wx));
  const r = Math.sqrt(wx * wx + wy * wy) - a1;
  const z = wz - d1;
  const L = Math.min(Math.max(Math.sqrt(r * r + z * z), 0.3), a2 + d4 - 0.01);

  const cosAlpha = Math.min(1, Math.max(-1, (a2 * a2 + L * L - d4 * d4) / (2 * a2 * L)));
  const alpha = Math.acos(cosAlpha);
  const phi = Math.atan2(z, r);
  const j2 = radToDeg(Math.PI / 2 - (phi + alpha));

  const cosBeta = Math.min(1, Math.max(-1, (a2 * a2 + d4 * d4 - L * L) / (2 * a2 * d4)));
  const beta = Math.acos(cosBeta);
  const j3 = radToDeg(Math.PI / 2 - beta);

  const j5 = radToDeg(Math.asin(Math.min(1, Math.max(-1, -az)))) - (j2 + j3);

  return clampJoints([j1, j2, j3, 0, j5, 0]).joints;
}

/**
 * 6-DOF Damped Least-Squares (Levenberg-Marquardt) Jacobian Inverse Kinematics
 */
export function solveIK(
  targetTcp: Vec3,
  targetRpyDeg: { roll: number; pitch: number; yaw: number },
  seedJoints?: JointAnglesDeg,
  maxIterations = 60,
  specs: KinematicSpecs = DEFAULT_KINEMATIC_SPECS
): IKResult {
  const targetR = eulerRPYToMat3(targetRpyDeg.roll, targetRpyDeg.pitch, targetRpyDeg.yaw);
  let q: JointAnglesDeg = seedJoints ? [...seedJoints] : analyticalSeed(targetTcp, targetR, specs);
  let limitHit = false;
  let nearSingularity = false;

  for (let iter = 0; iter < maxIterations; iter++) {
    const fk = computeFK(q, specs);
    const ep: Vec3 = {
      x: targetTcp.x - fk.tcp.x,
      y: targetTcp.y - fk.tcp.y,
      z: targetTcp.z - fk.tcp.z,
    };
    const eo = orientationError(fk.tcpRotation, targetR);

    const posErr = Math.sqrt(ep.x * ep.x + ep.y * ep.y + ep.z * ep.z);
    const rotErr = Math.sqrt(eo.x * eo.x + eo.y * eo.y + eo.z * eo.z);

    if (posErr < 0.0002 && rotErr < 0.0005) {
      return {
        joints: q,
        converged: true,
        positionErrorMm: posErr * 1000,
        orientationErrorDeg: radToDeg(rotErr),
        nearSingularity: Math.abs(q[4]) < 3.0,
        limitHit,
      };
    }

    const J: number[][] = Array.from({ length: 6 }, () => new Array<number>(6).fill(0));
    for (let i = 0; i < 6; i++) {
      const axis = fk.jointAxes[i];
      const pi = fk.jointPositions[i];
      const rVec: Vec3 = {
        x: fk.tcp.x - pi.x,
        y: fk.tcp.y - pi.y,
        z: fk.tcp.z - pi.z,
      };
      const jv = cross(axis, rVec);
      J[0][i] = jv.x;
      J[1][i] = jv.y;
      J[2][i] = jv.z;
      J[3][i] = axis.x;
      J[4][i] = axis.y;
      J[5][i] = axis.z;
    }

    nearSingularity = Math.abs(q[4]) < 3.5;
    const lambda = nearSingularity ? 0.14 : 0.04;
    const lambda2 = lambda * lambda;
    const err = [ep.x, ep.y, ep.z, eo.x * 0.85, eo.y * 0.85, eo.z * 0.85];

    const JTJ: number[][] = Array.from({ length: 6 }, () => new Array<number>(6).fill(0));
    const JTe = new Array<number>(6).fill(0);

    for (let i = 0; i < 6; i++) {
      for (let k = 0; k < 6; k++) {
        JTe[i] += J[k][i] * err[k];
      }
      for (let j = 0; j < 6; j++) {
        let sum = 0;
        for (let k = 0; k < 6; k++) {
          sum += J[k][i] * J[k][j];
        }
        JTJ[i][j] = sum + (i === j ? lambda2 : 0);
      }
    }

    const dqRad = solveLinear6x6(JTJ, JTe);
    const stepScale = 0.85;
    const nextQ: JointAnglesDeg = [
      q[0] + radToDeg(dqRad[0]) * stepScale,
      q[1] + radToDeg(dqRad[1]) * stepScale,
      q[2] + radToDeg(dqRad[2]) * stepScale,
      q[3] + radToDeg(dqRad[3]) * stepScale,
      q[4] + radToDeg(dqRad[4]) * stepScale,
      q[5] + radToDeg(dqRad[5]) * stepScale,
    ];

    const clamped = clampJoints(nextQ);
    q = clamped.joints;
    if (clamped.limitHit) limitHit = true;
  }

  const finalFk = computeFK(q, specs);
  const posErr = Math.sqrt(
    (targetTcp.x - finalFk.tcp.x) ** 2 +
    (targetTcp.y - finalFk.tcp.y) ** 2 +
    (targetTcp.z - finalFk.tcp.z) ** 2
  );
  const eo = orientationError(finalFk.tcpRotation, targetR);
  const rotErr = Math.sqrt(eo.x * eo.x + eo.y * eo.y + eo.z * eo.z);

  return {
    joints: q,
    converged: posErr < 0.005 && rotErr < 0.02,
    positionErrorMm: posErr * 1000,
    orientationErrorDeg: radToDeg(rotErr),
    nearSingularity: Math.abs(q[4]) < 3.5,
    limitHit,
  };
}

export function evaluateSCurve(u: number): { s: number; ds: number; d2s: number } {
  const t = Math.min(1, Math.max(0, u));
  const t2 = t * t;
  const t3 = t2 * t;
  const t4 = t3 * t;
  const t5 = t4 * t;
  return {
    s: 10 * t3 - 15 * t4 + 6 * t5,
    ds: 30 * t2 - 60 * t3 + 30 * t4,
    d2s: 60 * t - 180 * t2 + 120 * t3,
  };
}

export function computeJointSegmentDuration(
  from: JointAnglesDeg,
  to: JointAnglesDeg,
  speedOverridePct: number
): number {
  const scale = Math.max(0.1, Math.min(1.0, speedOverridePct / 100));
  let maxT = 0.35;
  for (let i = 0; i < 6; i++) {
    const delta = Math.abs(to[i] - from[i]);
    const vMax = ROBOT_SPECS.joints[i].maxSpeedDegPerSec * scale;
    const tNeeded = (1.875 * delta) / vMax;
    if (tNeeded > maxT) maxT = tNeeded;
  }
  return maxT;
}

export function interpolateJointsSCurve(
  from: JointAnglesDeg,
  to: JointAnglesDeg,
  u: number
): JointAnglesDeg {
  const { s } = evaluateSCurve(u);
  return [
    from[0] + (to[0] - from[0]) * s,
    from[1] + (to[1] - from[1]) * s,
    from[2] + (to[2] - from[2]) * s,
    from[3] + (to[3] - from[3]) * s,
    from[4] + (to[4] - from[4]) * s,
    from[5] + (to[5] - from[5]) * s,
  ];
}
