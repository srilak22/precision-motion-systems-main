import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { TransformControls } from '@react-three/drei';
import * as THREE from 'three';
import { JointAnglesDeg, KinematicSpecs, Vec3, degToRad } from '../engine/kinematics';
import { EoatType, PAYLOAD_PRESETS, PayloadPresetId } from '../engine/workcellConfig';

export interface TrailPoint {
  pos: Vec3;
  speedMps: number;
}

export const AxesGizmo: React.FC<{ size?: number }> = ({ size = 0.45 }) => (
  <group>
    <mesh position={[size / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
      <cylinderGeometry args={[0.011, 0.011, size, 10]} />
      <meshStandardMaterial color="#DC2626" />
    </mesh>
    <mesh position={[size, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
      <coneGeometry args={[0.028, 0.075, 12]} />
      <meshStandardMaterial color="#DC2626" />
    </mesh>
    <mesh position={[0, size / 2, 0]}>
      <cylinderGeometry args={[0.011, 0.011, size, 10]} />
      <meshStandardMaterial color="#059669" />
    </mesh>
    <mesh position={[0, size, 0]}>
      <coneGeometry args={[0.028, 0.075, 12]} />
      <meshStandardMaterial color="#059669" />
    </mesh>
    <mesh position={[0, 0, size / 2]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.011, 0.011, size, 10]} />
      <meshStandardMaterial color="#2563EB" />
    </mesh>
    <mesh position={[0, 0, size]} rotation={[Math.PI / 2, 0, 0]}>
      <coneGeometry args={[0.028, 0.075, 12]} />
      <meshStandardMaterial color="#2563EB" />
    </mesh>
  </group>
);

export const PayloadWorkpiece: React.FC<{
  presetId: PayloadPresetId;
  attached?: boolean;
  collisionDetected?: boolean;
}> = ({ presetId, attached = false, collisionDetected = false }) => {
  const preset = PAYLOAD_PRESETS[presetId];
  const [lx, ly, lz] = preset.dimensionsM;

  const baseColor = collisionDetected
    ? '#DC2626'
    : presetId === 'EV_BATTERY'
    ? '#334155'
    : presetId === 'AERO_PANEL'
    ? '#94A3B8'
    : '#475569';

  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0, lz / 2]}>
        <boxGeometry args={[lx, ly, lz]} />
        <meshStandardMaterial
          color={baseColor}
          metalness={presetId === 'AERO_PANEL' ? 0.72 : 0.82}
          roughness={0.28}
        />
      </mesh>
      {/* Top stiffening ribs / cells */}
      {[-0.3 * lx, 0, 0.3 * lx].map((x, idx) => (
        <mesh key={idx} castShadow position={[x, 0, lz + 0.012]}>
          <boxGeometry args={[0.12 * lx, ly * 0.88, 0.024]} />
          <meshStandardMaterial
            color={collisionDetected ? '#EF4444' : '#64748B'}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>
      ))}
      {/* Status / Hazard identification band */}
      <mesh position={[0, ly / 2 + 0.004, lz / 2]}>
        <boxGeometry args={[lx * 0.92, 0.008, lz * 0.25]} />
        <meshStandardMaterial
          color={collisionDetected ? '#DC2626' : attached ? '#059669' : '#D97706'}
        />
      </mesh>
      <mesh position={[0, -(ly / 2 + 0.004), lz / 2]}>
        <boxGeometry args={[lx * 0.92, 0.008, lz * 0.25]} />
        <meshStandardMaterial
          color={collisionDetected ? '#DC2626' : attached ? '#059669' : '#D97706'}
        />
      </mesh>
    </group>
  );
};

interface RobotSceneProps {
  specs: KinematicSpecs;
  jointsDeg: JointAnglesDeg;
  gripperOpenRatio: number;
  payloadAttached: boolean;
  payloadLocation: 'STATION_A' | 'STATION_B' | 'TCP' | 'CUSTOM';
  customDropPos: Vec3 | null;
  payloadPresetId: PayloadPresetId;
  eoatType: EoatType;
  stationA: Vec3;
  stationB: Vec3;
  eStopActive: boolean;
  collisionDetected: boolean;
  torqueOverload: boolean;
  showEnvelope: boolean;
  showSafetyFence: boolean;
  showTrail: boolean;
  showAxes: boolean;
  trailPoints: TrailPoint[];
  deflectionMm: number;
  teachMode: boolean;
  ikTargetPos: Vec3;
  onIkTargetDrag: (newPos: Vec3) => void;
  onGizmoDraggingChange: (dragging: boolean) => void;
}

function speedToColorLight(speedMps: number): THREE.Color {
  const t = Math.min(1, Math.max(0, speedMps / 2.2));
  const color = new THREE.Color();
  if (t < 0.35) {
    color.setRGB(0.01, 0.52, 0.78); // Deep Cyan/Blue
  } else if (t < 0.7) {
    color.setRGB(0.02, 0.59, 0.41); // Emerald
  } else {
    color.setRGB(0.92, 0.35, 0.05); // Safety Orange
  }
  return color;
}

export const RobotScene: React.FC<RobotSceneProps> = ({
  specs,
  jointsDeg,
  gripperOpenRatio,
  payloadAttached,
  payloadLocation,
  customDropPos,
  payloadPresetId,
  eoatType,
  stationA,
  stationB,
  eStopActive,
  collisionDetected,
  torqueOverload,
  showEnvelope,
  showSafetyFence,
  showTrail,
  showAxes,
  trailPoints,
  deflectionMm,
  teachMode,
  ikTargetPos,
  onIkTargetDrag,
  onGizmoDraggingChange,
}) => {
  const { d1, a1, a2, d4, d6, maxReachM } = specs;

  // Daylight PBR Studio Material Palette
  const materials = useMemo(() => {
    return {
      satinWhite: new THREE.MeshStandardMaterial({
        color: collisionDetected ? '#FCA5A5' : '#F8FAFC',
        metalness: 0.22,
        roughness: 0.32,
      }),
      anthracite: new THREE.MeshStandardMaterial({
        color: collisionDetected ? '#991B1B' : '#1E293B',
        metalness: 0.68,
        roughness: 0.42,
      }),
      safetyOrange: new THREE.MeshStandardMaterial({
        color: collisionDetected ? '#DC2626' : '#EA580C',
        metalness: 0.3,
        roughness: 0.34,
      }),
      chromeSteel: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.94,
        roughness: 0.12,
      }),
      anodizedAluminum: new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        metalness: 0.8,
        roughness: 0.28,
      }),
      copperCoil: new THREE.MeshStandardMaterial({
        color: '#B45309',
        metalness: 0.82,
        roughness: 0.26,
      }),
      j2Overload: new THREE.MeshStandardMaterial({
        color: torqueOverload ? '#DC2626' : '#1E293B',
        emissive: torqueOverload ? '#D97706' : '#000000',
        emissiveIntensity: torqueOverload ? 0.55 : 0,
        metalness: 0.65,
        roughness: 0.35,
      }),
    };
  }, [collisionDetected, torqueOverload]);

  const cbCylinderRef = useRef<THREE.Group>(null);
  const cbRodRef = useRef<THREE.Group>(null);
  const tieRodRef = useRef<THREE.Group>(null);

  const q1 = degToRad(jointsDeg[0]);
  const q2 = degToRad(jointsDeg[1]);
  const q3 = degToRad(jointsDeg[2]);
  const q4 = degToRad(jointsDeg[3]);
  const q5 = degToRad(jointsDeg[4]);
  const q6 = degToRad(jointsDeg[5]);

  useFrame(() => {
    // Closed-loop hydropneumatic counterbalance cylinder
    const ax = -0.52;
    const az = -0.35;
    const bx = a1 + 0.85 * Math.sin(q2) - 0.22 * Math.cos(q2);
    const bz = 0.85 * Math.cos(q2) + 0.22 * Math.sin(q2);
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    if (cbCylinderRef.current) {
      cbCylinderRef.current.position.set(ax, 0, az);
      cbCylinderRef.current.rotation.set(0, angle, 0);
    }
    if (cbRodRef.current) {
      cbRodRef.current.position.set(bx, 0, bz);
      cbRodRef.current.rotation.set(0, angle + Math.PI, 0);
      cbRodRef.current.scale.set(1, 1, Math.max(0.5, len * 0.75));
    }

    // Four-bar parallelogram tie-rod linkage
    const p1x = a1 - 0.34;
    const p1z = 0.08;
    const j3x = a1 + a2 * Math.sin(q2);
    const j3z = a2 * Math.cos(q2);
    const totalPitch = q2 + q3;
    const p2x = j3x - 0.34 * Math.cos(totalPitch);
    const p2z = j3z + 0.34 * Math.sin(totalPitch);
    const rdx = p2x - p1x;
    const rdz = p2z - p1z;
    const rLen = Math.hypot(rdx, rdz);
    const rAngle = Math.atan2(rdx, rdz);

    if (tieRodRef.current) {
      tieRodRef.current.position.set(p1x, 0, p1z);
      tieRodRef.current.rotation.set(0, rAngle, 0);
      tieRodRef.current.scale.set(1, 1, rLen);
    }
  });

  const trailLine = useMemo(() => {
    if (!showTrail || trailPoints.length < 2) return null;
    const positions = new Float32Array(trailPoints.length * 3);
    const colors = new Float32Array(trailPoints.length * 3);
    for (let i = 0; i < trailPoints.length; i++) {
      const pt = trailPoints[i];
      positions[i * 3 + 0] = pt.pos.x;
      positions[i * 3 + 1] = pt.pos.y;
      positions[i * 3 + 2] = pt.pos.z;
      const c = speedToColorLight(pt.speedMps);
      colors[i * 3 + 0] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.LineBasicMaterial({ vertexColors: true });
    return new THREE.Line(geo, mat);
  }, [trailPoints, showTrail]);

  const jawOffset = 0.14 + gripperOpenRatio * 0.14;
  const ledColor = eStopActive || collisionDetected
    ? '#DC2626'
    : payloadAttached
    ? '#059669'
    : gripperOpenRatio < 0.9
    ? '#D97706'
    : '#0284C7';
  const sagM = -(deflectionMm / 1000) * 2.5;
  const payloadHeight = PAYLOAD_PRESETS[payloadPresetId].dimensionsM[2];

  return (
    <group>
      {/* ===================================================================== */}
      {/* ARCHITECTURAL STUDIO FLOOR & CALIBRATED METRIC GRID                   */}
      {/* ===================================================================== */}
      <mesh receiveShadow position={[1.5, 0, -0.02]}>
        <boxGeometry args={[22, 22, 0.04]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.82} metalness={0.05} />
      </mesh>
      {/* Minor 0.25m subdivisions (#E2E8F0) */}
      <gridHelper args={[16, 64, '#E2E8F0', '#E2E8F0']} rotation={[Math.PI / 2, 0, 0]} position={[1.5, 0, 0.002]} />
      {/* Major 1.0m lines (#CBD5E1) */}
      <gridHelper args={[16, 16, '#94A3B8', '#CBD5E1']} rotation={[Math.PI / 2, 0, 0]} position={[1.5, 0, 0.004]} />

      {/* Reinforced C30/37 Concrete Pad (3.5m x 3.5m x 0.8m indicator) */}
      <mesh receiveShadow position={[0, 0, -0.395]}>
        <boxGeometry args={[3.5, 3.5, 0.8]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.75} metalness={0.08} />
      </mesh>
      {/* High-visibility yellow/black hazard safety perimeter border */}
      {[
        [0, 1.75, 3.54, 0.08],
        [0, -1.75, 3.54, 0.08],
        [1.75, 0, 0.08, 3.54],
        [-1.75, 0, 0.08, 3.54],
      ].map(([x, y, w, h], idx) => (
        <mesh key={idx} position={[x, y, 0.012]}>
          <boxGeometry args={[w, h, 0.01]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.4} />
        </mesh>
      ))}

      {/* ===================================================================== */}
      {/* 6-DOF ARTICULATED MANIPULATOR                                         */}
      {/* ===================================================================== */}
      <group name="base_link">
        <mesh castShadow receiveShadow position={[0, 0, 0.06]} material={materials.anthracite}>
          <cylinderGeometry args={[0.78, 0.86, 0.12, 16]} />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => {
          const ang = (i / 12) * Math.PI * 2;
          return (
            <mesh
              key={i}
              castShadow
              position={[Math.cos(ang) * 0.72, Math.sin(ang) * 0.72, 0.13]}
              rotation={[Math.PI / 2, 0, 0]}
              material={materials.chromeSteel}
            >
              <cylinderGeometry args={[0.025, 0.025, 0.05, 6]} />
            </mesh>
          );
        })}
        <mesh castShadow receiveShadow position={[0, 0, 0.42]} rotation={[Math.PI / 2, 0, 0]} material={materials.anthracite}>
          <cylinderGeometry args={[0.52, 0.64, 0.62, 24]} />
        </mesh>
        {Array.from({ length: 6 }).map((_, i) => {
          const ang = (i / 6) * Math.PI * 2;
          return (
            <mesh
              key={i}
              castShadow
              position={[Math.cos(ang) * 0.54, Math.sin(ang) * 0.54, 0.34]}
              rotation={[0, 0, ang]}
              material={materials.anthracite}
            >
              <boxGeometry args={[0.24, 0.07, 0.48]} />
            </mesh>
          );
        })}
        <mesh castShadow receiveShadow position={[0, 0, 0.76]} rotation={[Math.PI / 2, 0, 0]} material={materials.safetyOrange}>
          <cylinderGeometry args={[0.56, 0.56, 0.1, 32]} />
        </mesh>
        {showAxes && <AxesGizmo size={0.65} />}
      </group>

      {/* AXIS J1 - WAIST */}
      <group position={[0, 0, d1]} rotation={[0, 0, q1]} name="joint_1">
        <mesh castShadow receiveShadow position={[0.05, 0, -0.14]} material={materials.satinWhite}>
          <boxGeometry args={[0.88, 0.78, 0.38]} />
        </mesh>
        <mesh castShadow receiveShadow position={[0.24, 0.31, 0.02]} material={materials.satinWhite}>
          <boxGeometry args={[0.68, 0.14, 0.52]} />
        </mesh>
        <mesh castShadow receiveShadow position={[0.24, -0.31, 0.02]} material={materials.satinWhite}>
          <boxGeometry args={[0.68, 0.14, 0.52]} />
        </mesh>
        <mesh castShadow receiveShadow position={[-0.48, 0, -0.15]} material={materials.anthracite}>
          <boxGeometry args={[0.44, 0.72, 0.54]} />
        </mesh>
        <mesh castShadow position={[-0.68, 0.22, -0.05]} rotation={[Math.PI / 2, 0, 0]} material={materials.safetyOrange}>
          <cylinderGeometry args={[0.11, 0.11, 0.52, 16]} />
        </mesh>
        <mesh castShadow position={[-0.68, -0.22, -0.05]} rotation={[Math.PI / 2, 0, 0]} material={materials.safetyOrange}>
          <cylinderGeometry args={[0.11, 0.11, 0.52, 16]} />
        </mesh>
        <mesh castShadow position={[-0.22, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]} material={materials.anthracite}>
          <cylinderGeometry args={[0.16, 0.16, 0.32, 20]} />
        </mesh>

        {/* Hydropneumatic Counterbalance Cylinder */}
        <group ref={cbCylinderRef}>
          <mesh castShadow position={[0, 0, 0.38]} rotation={[Math.PI / 2, 0, 0]} material={materials.anthracite}>
            <cylinderGeometry args={[0.095, 0.095, 0.76, 18]} />
          </mesh>
          <mesh position={[0, 0, 0]} material={materials.anodizedAluminum}>
            <cylinderGeometry args={[0.06, 0.06, 0.28, 12]} />
          </mesh>
        </group>
        <group ref={cbRodRef}>
          <mesh castShadow position={[0, 0, 0.42]} rotation={[Math.PI / 2, 0, 0]} material={materials.chromeSteel}>
            <cylinderGeometry args={[0.048, 0.048, 0.84, 16]} />
          </mesh>
        </group>

        {/* Four-bar Parallelogram Tie-Rod Linkage */}
        <group ref={tieRodRef}>
          <mesh castShadow position={[0, 0.36, 0.5]} rotation={[Math.PI / 2, 0, 0]} material={materials.safetyOrange}>
            <cylinderGeometry args={[0.036, 0.036, 1.0, 14]} />
          </mesh>
          <mesh castShadow position={[0, -0.36, 0.5]} rotation={[Math.PI / 2, 0, 0]} material={materials.safetyOrange}>
            <cylinderGeometry args={[0.036, 0.036, 1.0, 14]} />
          </mesh>
        </group>

        {/* AXIS J2 - SHOULDER */}
        <group position={[a1, 0, 0]} rotation={[0, q2, 0]} name="joint_2">
          <mesh castShadow material={materials.j2Overload}>
            <cylinderGeometry args={[0.28, 0.28, 0.82, 24]} />
          </mesh>
          <mesh castShadow position={[0, -0.52, 0]} material={materials.j2Overload}>
            <cylinderGeometry args={[0.17, 0.17, 0.34, 20]} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.16, a2 / 2]} material={materials.satinWhite}>
            <boxGeometry args={[0.38, 0.12, a2]} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, -0.16, a2 / 2]} material={materials.satinWhite}>
            <boxGeometry args={[0.38, 0.12, a2]} />
          </mesh>
          {[0.45, 0.95, 1.45, 1.85].map((zPos, i) => (
            <mesh key={i} castShadow position={[0, 0, zPos]} material={materials.safetyOrange}>
              <boxGeometry args={[0.32, 0.24, 0.14]} />
            </mesh>
          ))}
          <mesh castShadow position={[-0.22, 0, 0.85]} material={materials.anthracite}>
            <boxGeometry args={[0.22, 0.26, 0.22]} />
          </mesh>

          {/* AXIS J3 - ELBOW */}
          <group position={[0, 0, a2]} rotation={[0, q3, 0]} name="joint_3">
            <mesh castShadow material={materials.anthracite}>
              <cylinderGeometry args={[0.25, 0.25, 0.72, 24]} />
            </mesh>
            <mesh castShadow position={[-0.28, 0.42, 0]} material={materials.anthracite}>
              <cylinderGeometry args={[0.15, 0.15, 0.28, 18]} />
            </mesh>
            <mesh castShadow position={[-0.22, 0, 0]} material={materials.satinWhite}>
              <boxGeometry args={[0.42, 0.78, 0.24]} />
            </mesh>
            <mesh castShadow receiveShadow position={[0.36, 0, 0.04]} rotation={[0, 0, Math.PI / 2]} material={materials.satinWhite}>
              <cylinderGeometry args={[0.22, 0.26, 0.72, 20]} />
            </mesh>

            {/* AXIS J4 - FOREARM */}
            <group position={[0.72, 0, 0]} rotation={[q4, 0, 0]} name="joint_4">
              <mesh
                castShadow
                receiveShadow
                position={[(d4 - 0.72) / 2, 0, 0]}
                rotation={[0, 0, Math.PI / 2]}
                material={materials.satinWhite}
              >
                <cylinderGeometry args={[0.145, 0.21, d4 - 0.72, 24]} />
              </mesh>
              <mesh
                castShadow
                position={[0.04, 0, 0]}
                rotation={[0, 0, Math.PI / 2]}
                material={materials.safetyOrange}
              >
                <cylinderGeometry args={[0.23, 0.23, 0.08, 24]} />
              </mesh>
              <mesh
                position={[(d4 - 0.72) / 2, 0, 0.22]}
                rotation={[0, 0, Math.PI / 2]}
                material={materials.anthracite}
              >
                <cylinderGeometry args={[0.042, 0.042, d4 - 0.85, 12]} />
              </mesh>

              {/* AXIS J5 - WRIST PITCH */}
              <group position={[d4 - 0.72, 0, sagM]} rotation={[0, q5, 0]} name="joint_5">
                <mesh castShadow material={materials.anthracite}>
                  <cylinderGeometry args={[0.16, 0.16, 0.36, 20]} />
                </mesh>
                <mesh castShadow position={[0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.anthracite}>
                  <cylinderGeometry args={[0.135, 0.15, 0.2, 20]} />
                </mesh>
                {showAxes && <AxesGizmo size={0.38} />}

                {/* AXIS J6 - FLANGE, 6-AXIS F/T SENSOR & SWAPPABLE EOAT */}
                <group position={[0.2, 0, 0]} rotation={[q6, 0, 0]} name="joint_6">
                  {/* ISO 9409-1-A315 Flange + 6-Axis Force/Torque Sensor Ring */}
                  <mesh castShadow position={[0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.chromeSteel}>
                    <cylinderGeometry args={[0.16, 0.16, 0.04, 24]} />
                  </mesh>
                  <mesh castShadow position={[0.055, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.safetyOrange}>
                    <cylinderGeometry args={[0.155, 0.155, 0.035, 24]} />
                  </mesh>

                  {/* SWAPPABLE END-OF-ARM TOOLING */}
                  <group position={[0.09, 0, 0]} name="eoat_assembly">
                    {eoatType === 'PARALLEL_CLAMP' && (
                      <>
                        <mesh castShadow receiveShadow position={[0.02, 0, 0]} material={materials.anodizedAluminum}>
                          <boxGeometry args={[0.12, 0.78, 0.24]} />
                        </mesh>
                        <mesh position={[0.04, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={materials.chromeSteel}>
                          <cylinderGeometry args={[0.018, 0.018, 0.74, 12]} />
                        </mesh>
                        <mesh position={[0.04, 0, -0.07]} rotation={[Math.PI / 2, 0, 0]} material={materials.chromeSteel}>
                          <cylinderGeometry args={[0.018, 0.018, 0.74, 12]} />
                        </mesh>
                        <group position={[0.06, jawOffset + 0.19, 0]}>
                          <mesh castShadow position={[0.04, 0, 0]} material={materials.safetyOrange}>
                            <boxGeometry args={[0.14, 0.08, 0.22]} />
                          </mesh>
                          <mesh castShadow position={[0.12, -0.03, 0]} material={materials.anthracite}>
                            <boxGeometry args={[0.08, 0.04, 0.24]} />
                          </mesh>
                        </group>
                        <group position={[0.06, -(jawOffset + 0.19), 0]}>
                          <mesh castShadow position={[0.04, 0, 0]} material={materials.safetyOrange}>
                            <boxGeometry args={[0.14, 0.08, 0.22]} />
                          </mesh>
                          <mesh castShadow position={[0.12, 0.03, 0]} material={materials.anthracite}>
                            <boxGeometry args={[0.08, 0.04, 0.24]} />
                          </mesh>
                        </group>
                      </>
                    )}

                    {eoatType === 'VACUUM_FRAME' && (
                      <>
                        <mesh castShadow position={[0.02, 0, 0]} material={materials.anodizedAluminum}>
                          <boxGeometry args={[0.08, 0.95, 0.62]} />
                        </mesh>
                        {[
                          [-0.36, -0.22],
                          [0, -0.22],
                          [0.36, -0.22],
                          [-0.36, 0.22],
                          [0, 0.22],
                          [0.36, 0.22],
                        ].map(([vy, vz], idx) => (
                          <mesh key={idx} castShadow position={[0.08, vy, vz]} rotation={[0, 0, Math.PI / 2]} material={materials.anthracite}>
                            <cylinderGeometry args={[0.075, 0.055, 0.08, 16]} />
                          </mesh>
                        ))}
                      </>
                    )}

                    {eoatType === 'MAGNETIC_BEAM' && (
                      <>
                        <mesh castShadow position={[0.02, 0, 0]} material={materials.anthracite}>
                          <boxGeometry args={[0.11, 0.92, 0.34]} />
                        </mesh>
                        {[-0.28, 0, 0.28].map((my, idx) => (
                          <mesh key={idx} castShadow position={[0.08, my, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.copperCoil}>
                            <cylinderGeometry args={[0.11, 0.11, 0.07, 20]} />
                          </mesh>
                        ))}
                      </>
                    )}

                    {/* Status LED Strip Indicator */}
                    <mesh position={[0.02, 0, 0.13]}>
                      <boxGeometry args={[0.035, 0.42, 0.015]} />
                      <meshStandardMaterial color={ledColor} emissive={ledColor} emissiveIntensity={0.85} />
                    </mesh>

                    {/* Attached Payload at TCP */}
                    {payloadAttached && (
                      <group position={[d6 - 0.2 - 0.09, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
                        <PayloadWorkpiece presetId={payloadPresetId} attached collisionDetected={collisionDetected} />
                      </group>
                    )}
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* ===================================================================== */}
      {/* STATION A: Infeed Heavy Conveyor                                      */}
      {/* ===================================================================== */}
      <group position={[stationA.x, stationA.y, 0]} name="station_a">
        {[
          [-0.65, -0.45],
          [0.65, -0.45],
          [-0.65, 0.45],
          [0.65, 0.45],
        ].map(([lx, ly], idx) => (
          <mesh key={idx} castShadow receiveShadow position={[lx, ly, (stationA.z - payloadHeight) / 2]}>
            <boxGeometry args={[0.1, 0.1, Math.max(0.1, stationA.z - payloadHeight)]} />
            <meshStandardMaterial color="#1E293B" metalness={0.65} roughness={0.45} />
          </mesh>
        ))}
        <mesh castShadow receiveShadow position={[0, 0.44, stationA.z - payloadHeight - 0.04]}>
          <boxGeometry args={[1.6, 0.08, 0.12]} />
          <meshStandardMaterial color="#0F766E" metalness={0.45} roughness={0.4} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, -0.44, stationA.z - payloadHeight - 0.04]}>
          <boxGeometry args={[1.6, 0.08, 0.12]} />
          <meshStandardMaterial color="#0F766E" metalness={0.45} roughness={0.4} />
        </mesh>
        {[-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6].map((rx, idx) => (
          <mesh key={idx} castShadow receiveShadow position={[rx, 0, stationA.z - payloadHeight - 0.04]}>
            <cylinderGeometry args={[0.04, 0.04, 0.8, 16]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
        {payloadLocation === 'STATION_A' && (
          <group position={[0, 0, stationA.z - payloadHeight]}>
            <PayloadWorkpiece presetId={payloadPresetId} collisionDetected={collisionDetected} />
          </group>
        )}
      </group>

      {/* ===================================================================== */}
      {/* STATION B: Precision Assembly Fixture Table                           */}
      {/* ===================================================================== */}
      <group position={[stationB.x, stationB.y, 0]} name="station_b">
        {[
          [-0.48, -0.34],
          [0.48, -0.34],
          [-0.48, 0.34],
          [0.48, 0.34],
        ].map(([lx, ly], idx) => (
          <mesh key={idx} castShadow receiveShadow position={[lx, ly, (stationB.z - payloadHeight) / 2]}>
            <boxGeometry args={[0.12, 0.12, Math.max(0.1, stationB.z - payloadHeight)]} />
            <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.4} />
          </mesh>
        ))}
        <mesh castShadow receiveShadow position={[0, 0, stationB.z - payloadHeight - 0.04]}>
          <boxGeometry args={[1.25, 0.92, 0.08]} />
          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.32} />
        </mesh>
        {[
          [-0.35, -0.22],
          [0.35, -0.22],
          [-0.35, 0.22],
          [0.35, 0.22],
        ].map(([px, py], idx) => (
          <mesh key={idx} castShadow position={[px, py, stationB.z - payloadHeight + 0.03]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.028, 0.032, 0.08, 16]} />
            <meshStandardMaterial color="#EA580C" metalness={0.7} roughness={0.25} />
          </mesh>
        ))}
        {payloadLocation === 'STATION_B' && (
          <group position={[0, 0, stationB.z - payloadHeight]}>
            <PayloadWorkpiece presetId={payloadPresetId} collisionDetected={collisionDetected} />
          </group>
        )}
      </group>

      {/* Custom Manually Placed Workpiece */}
      {payloadLocation === 'CUSTOM' && customDropPos && (
        <group position={[customDropPos.x, customDropPos.y, Math.max(0, customDropPos.z - payloadHeight)]}>
          <PayloadWorkpiece presetId={payloadPresetId} collisionDetected={collisionDetected} />
        </group>
      )}

      {/* ===================================================================== */}
      {/* FACILITY OVERLAYS: Dynamic Reach Sphere, Dead-Zone & 11x11m Fence     */}
      {/* ===================================================================== */}
      {showEnvelope && (
        <group>
          <mesh position={[0, 0, d1]}>
            <sphereGeometry args={[maxReachM, 32, 20]} />
            <meshBasicMaterial color="#0284C7" wireframe transparent opacity={0.14} />
          </mesh>
          {/* Inner pedestal dead-zone boundary */}
          <mesh position={[0, 0, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.88, 0.88, 1.24, 24, 1, true]} />
            <meshBasicMaterial color="#D97706" wireframe transparent opacity={0.22} />
          </mesh>
        </group>
      )}

      {showSafetyFence && (
        <group position={[1.2, 0, 0]}>
          {/* 11m x 11m Safety Fence & Light Curtain Perimeter Zone */}
          {[
            [-5.5, -5.5],
            [5.5, -5.5],
            [-5.5, 5.5],
            [5.5, 5.5],
            [0, -5.5],
            [0, 5.5],
            [-5.5, 0],
            [5.5, 0],
          ].map(([fx, fy], idx) => (
            <mesh key={idx} castShadow position={[fx, fy, 1.0]}>
              <boxGeometry args={[0.1, 0.1, 2.0]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.5} roughness={0.35} />
            </mesh>
          ))}
          {/* Translucent Light Curtain Panels */}
          {[
            [0, 5.5, 11, 0.02],
            [0, -5.5, 11, 0.02],
            [5.5, 0, 0.02, 11],
            [-5.5, 0, 0.02, 11],
          ].map(([px, py, w, d], idx) => (
            <mesh key={idx} position={[px, py, 1.0]}>
              <boxGeometry args={[w, d, 1.85]} />
              <meshBasicMaterial color="#0EA5E9" transparent opacity={0.07} />
            </mesh>
          ))}
        </group>
      )}

      {/* Velocity-colored TCP Trajectory Trail */}
      {trailLine && <primitive object={trailLine} />}

      {/* Interactive 3D IK Target Gizmo (Teach Mode) */}
      {teachMode && (
        <TransformControls
          mode="translate"
          position={[ikTargetPos.x, ikTargetPos.y, ikTargetPos.z]}
          size={0.75}
          onMouseDown={() => onGizmoDraggingChange(true)}
          onMouseUp={() => onGizmoDraggingChange(false)}
          onObjectChange={(e) => {
            const obj = (e as unknown as { target: { object: THREE.Object3D } })?.target?.object;
            if (obj) {
              onIkTargetDrag({
                x: obj.position.x,
                y: obj.position.y,
                z: Math.max(0.25, obj.position.z),
              });
            }
          }}
        >
          <group>
            <mesh>
              <sphereGeometry args={[0.075, 16, 16]} />
              <meshStandardMaterial color="#0284C7" transparent opacity={0.8} />
            </mesh>
            {showAxes && <AxesGizmo size={0.35} />}
          </group>
        </TransformControls>
      )}
    </group>
  );
};
