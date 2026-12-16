import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { TransformControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  ExternalAxes,
  JointAnglesDeg,
  KinematicSpecs,
  Vec3,
  degToRad,
} from '../engine/kinematics';
import { EoatType, PAYLOAD_PRESETS, PayloadPresetId } from '../engine/workcellConfig';
import { UseCaseId, getRobotBaseOffset } from '../engine/systemsEngineering';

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
        <meshStandardMaterial color={baseColor} metalness={0.8} roughness={0.28} />
      </mesh>
      {[-0.3 * lx, 0, 0.3 * lx].map((x, idx) => (
        <mesh key={idx} castShadow position={[x, 0, lz + 0.012]}>
          <boxGeometry args={[0.12 * lx, ly * 0.88, 0.024]} />
          <meshStandardMaterial color={collisionDetected ? '#EF4444' : '#64748B'} metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
      <mesh position={[0, ly / 2 + 0.004, lz / 2]}>
        <boxGeometry args={[lx * 0.92, 0.008, lz * 0.25]} />
        <meshStandardMaterial color={collisionDetected ? '#DC2626' : attached ? '#059669' : '#D97706'} />
      </mesh>
    </group>
  );
};

interface RobotSceneProps {
  useCaseId: UseCaseId;
  specs: KinematicSpecs;
  jointsDeg: JointAnglesDeg;
  extAxes: ExternalAxes;
  roomLengthMm: number;
  roomWidthMm: number;
  ceilingHeightMm: number;
  roomCollision: boolean;
  ceilingBreach: boolean;
  paintCanvasRef: React.MutableRefObject<HTMLCanvasElement | null>;
  paintTextureVersion: number;
  sprayActive: boolean;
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
  if (t < 0.35) color.setRGB(0.01, 0.52, 0.78);
  else if (t < 0.7) color.setRGB(0.02, 0.59, 0.41);
  else color.setRGB(0.92, 0.35, 0.05);
  return color;
}

export const RobotScene: React.FC<RobotSceneProps> = ({
  useCaseId,
  specs,
  jointsDeg,
  extAxes,
  roomLengthMm,
  roomWidthMm,
  ceilingHeightMm,
  roomCollision,
  ceilingBreach,
  paintCanvasRef,
  paintTextureVersion,
  sprayActive,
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
  const baseOffset = getRobotBaseOffset(useCaseId, extAxes);

  // Scale arm structural cross-section for smaller painting arms vs heavy 1-ton arm
  const armScale = useCaseId === 'PICK_PLACE_6AX' ? 1.0 : useCaseId === 'STRUCT_FAB_9AX' ? 0.8 : 0.55;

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
        color: collisionDetected ? '#DC2626' : useCaseId === 'AUTO_PAINT_8AX' ? '#0284C7' : '#EA580C',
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
  }, [collisionDetected, torqueOverload, useCaseId]);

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
    if (useCaseId === 'PICK_PLACE_6AX') {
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
    }

    const p1x = a1 - 0.34 * armScale;
    const p1z = 0.08 * armScale;
    const j3x = a1 + a2 * Math.sin(q2);
    const j3z = a2 * Math.cos(q2);
    const totalPitch = q2 + q3;
    const p2x = j3x - 0.34 * armScale * Math.cos(totalPitch);
    const p2z = j3z + 0.34 * armScale * Math.sin(totalPitch);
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

  // Dynamic Wall Paint CanvasTexture for Use Case B
  const paintTexture = useMemo(() => {
    if (!paintCanvasRef.current) return null;
    const tex = new THREE.CanvasTexture(paintCanvasRef.current);
    tex.needsUpdate = true;
    return tex;
  }, [paintCanvasRef]);

  useEffect(() => {
    if (paintTexture) paintTexture.needsUpdate = true;
  }, [paintTexture, paintTextureVersion]);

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
  const ledColor = eStopActive || collisionDetected ? '#DC2626' : payloadAttached ? '#059669' : '#0284C7';
  const sagM = -(deflectionMm / 1000) * 2.5;
  const payloadHeight = PAYLOAD_PRESETS[payloadPresetId].dimensionsM[2];

  const roomL = roomLengthMm / 1000;
  const roomW = roomWidthMm / 1000;
  const roomH = ceilingHeightMm / 1000;

  return (
    <group>
      {/* ===================================================================== */}
      {/* ARCHITECTURAL STUDIO FLOOR & CALIBRATED METRIC GRID                   */}
      {/* ===================================================================== */}
      <mesh receiveShadow position={[0, 0, -0.02]}>
        <boxGeometry args={[24, 24, 0.04]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.82} metalness={0.05} />
      </mesh>
      <gridHelper args={[18, 72, '#E2E8F0', '#E2E8F0']} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.002]} />
      <gridHelper args={[18, 18, '#94A3B8', '#CBD5E1']} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.004]} />

      {/* ===================================================================== */}
      {/* LAYER 2: LIVE 3D WIREFRAME ROOM CLEARANCE BOX & CEILING PLANE         */}
      {/* ===================================================================== */}
      <mesh position={[0, 0, roomH / 2]}>
        <boxGeometry args={[roomL, roomW, roomH]} />
        <meshBasicMaterial
          color={roomCollision ? '#DC2626' : '#64748B'}
          wireframe
          transparent
          opacity={roomCollision ? 0.8 : 0.25}
        />
      </mesh>
      {ceilingBreach && (
        <mesh position={[0, 0, roomH]}>
          <planeGeometry args={[roomL, roomW]} />
          <meshBasicMaterial color="#DC2626" transparent opacity={0.22} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* ===================================================================== */}
      {/* EXTERNAL AXES INFRASTRUCTURE (7th/8th/9th Axes)                       */}
      {/* ===================================================================== */}
      {useCaseId === 'PICK_PLACE_6AX' && (
        <group>
          <mesh receiveShadow position={[0, 0, -0.395]}>
            <boxGeometry args={[3.5, 3.5, 0.8]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.75} />
          </mesh>
          {[
            [0, 1.75, 3.54, 0.08],
            [0, -1.75, 3.54, 0.08],
            [1.75, 0, 0.08, 3.54],
            [-1.75, 0, 0.08, 3.54],
          ].map(([x, y, w, h], idx) => (
            <mesh key={idx} position={[x, y, 0.012]}>
              <boxGeometry args={[w, h, 0.01]} />
              <meshStandardMaterial color="#F59E0B" />
            </mesh>
          ))}
        </group>
      )}

      {/* USE CASE B: 8m Linear Floor Track (J7) + Telescopic Lift Mast (J8) + Wall */}
      {useCaseId === 'ARCH_PAINT_8AX' && (
        <group>
          {/* 8m Linear Floor Track along X */}
          <mesh receiveShadow castShadow position={[0, 0.25, 0.06]} material={materials.anthracite}>
            <boxGeometry args={[8.6, 0.65, 0.12]} />
          </mesh>
          <mesh position={[0, 0.05, 0.13]} material={materials.chromeSteel}>
            <boxGeometry args={[8.5, 0.05, 0.03]} />
          </mesh>
          <mesh position={[0, 0.45, 0.13]} material={materials.chromeSteel}>
            <boxGeometry args={[8.5, 0.05, 0.03]} />
          </mesh>
          {/* J7 Mobile Carriage + J8 Telescopic Lift Mast */}
          <mesh castShadow position={[baseOffset.x, baseOffset.y, 0.22]} material={materials.safetyOrange}>
            <boxGeometry args={[0.9, 0.72, 0.16]} />
          </mesh>
          <mesh castShadow position={[baseOffset.x, baseOffset.y, 0.22 + extAxes.j8 / 2]} material={materials.anodizedAluminum}>
            <boxGeometry args={[0.38, 0.38, Math.max(0.4, extAxes.j8)]} />
          </mesh>

          {/* Target Architectural Wall (8m x 3.8m) at Y = +1.85m with Door & Window Cutouts */}
          <group position={[0, 1.85, 0]}>
            {/* Wall Canvas Surface */}
            <mesh receiveShadow position={[0, 0, 1.9]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[8.0, 3.8]} />
              {paintTexture ? (
                <meshStandardMaterial map={paintTexture} roughness={0.75} side={THREE.DoubleSide} />
              ) : (
                <meshStandardMaterial color="#E2E8F0" roughness={0.8} side={THREE.DoubleSide} />
              )}
            </mesh>
            {/* Door Cutout Frame (1.0m x 2.1m at x = -1.8) */}
            <mesh position={[-1.8, -0.02, 1.05]}>
              <boxGeometry args={[1.0, 0.05, 2.1]} />
              <meshStandardMaterial color="#475569" roughness={0.6} />
            </mesh>
            {/* Window Cutout Frame (1.6m x 1.2m at x = +1.5, z = 2.0) */}
            <mesh position={[1.5, -0.02, 2.0]}>
              <boxGeometry args={[1.6, 0.05, 1.2]} />
              <meshStandardMaterial color="#BAE6FD" transparent opacity={0.55} metalness={0.2} roughness={0.1} />
            </mesh>
          </group>
        </group>
      )}

      {/* USE CASE C: Downdraft Paint Booth + Elevated 7th-Axis Side Rail + Car Body + 8th-Axis Door Opener */}
      {useCaseId === 'AUTO_PAINT_8AX' && (
        <group>
          {/* Downdraft Floor Grate */}
          <mesh receiveShadow position={[0, 0, 0.01]}>
            <boxGeometry args={[8.6, 4.4, 0.02]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.4} roughness={0.5} />
          </mesh>
          {/* Elevated 7th-Axis Side-Rail Track (Y = +1.85m, Z = 1.65m) */}
          <mesh castShadow position={[0, 1.95, 1.65]} material={materials.anthracite}>
            <boxGeometry args={[8.0, 0.25, 0.28]} />
          </mesh>
          {[ -3.8, 0, 3.8 ].map((px, i) => (
            <mesh key={i} castShadow position={[px, 2.15, 0.85]} material={materials.anthracite}>
              <boxGeometry args={[0.18, 0.18, 1.7]} />
            </mesh>
          ))}
          <mesh castShadow position={[baseOffset.x, baseOffset.y, baseOffset.z]} material={materials.safetyOrange}>
            <boxGeometry args={[0.75, 0.45, 0.3]} />
          </mesh>

          {/* Simplified 3D Car Body Shell on Conveyor */}
          <group position={[0, -0.15, 0.45]}>
            {/* Skid */}
            <mesh castShadow position={[0, 0, -0.22]} material={materials.anthracite}>
              <boxGeometry args={[4.4, 1.3, 0.16]} />
            </mesh>
            {/* Lower Chassis */}
            <mesh castShadow receiveShadow position={[0, 0, 0.28]}>
              <boxGeometry args={[4.2, 1.75, 0.68]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.65} roughness={0.22} />
            </mesh>
            {/* Cabin Roof */}
            <mesh castShadow receiveShadow position={[-0.15, 0, 0.82]}>
              <boxGeometry args={[2.1, 1.48, 0.52]} />
              <meshStandardMaterial color="#F8FAFC" metalness={0.65} roughness={0.22} />
            </mesh>
            {/* 8th-Axis Synchronized Door Opener Arm (swings open by extAxes.j8 deg) */}
            <group position={[0.45, -0.92, 0.3]} rotation={[0, 0, -degToRad(extAxes.j8)]}>
              <mesh castShadow position={[-0.45, 0, 0]} material={materials.safetyOrange}>
                <boxGeometry args={[0.95, 0.08, 0.55]} />
              </mesh>
            </group>
          </group>
        </group>
      )}

      {/* USE CASE D: 9-Axis Fabrication Cell (7th-Axis Track + 8th/9th-Axis 2-DOF Positioner) */}
      {useCaseId === 'STRUCT_FAB_9AX' && (
        <group>
          {/* 7th-Axis Linear Floor Track at Y = -1.75m */}
          <mesh receiveShadow castShadow position={[0, -1.75, 0.11]} material={materials.anthracite}>
            <boxGeometry args={[7.2, 0.8, 0.22]} />
          </mesh>
          <mesh castShadow position={[baseOffset.x, baseOffset.y, 0.22]} material={materials.safetyOrange}>
            <boxGeometry args={[1.0, 0.85, 0.14]} />
          </mesh>

          {/* 8th & 9th-Axis 2-DOF Tilt/Rotate Workpiece Positioner at (0, +1.5m) */}
          <group position={[0, 1.5, 0]}>
            <mesh castShadow position={[-1.4, 0, 0.55]} material={materials.anthracite}>
              <boxGeometry args={[0.32, 0.55, 1.1]} />
            </mesh>
            <mesh castShadow position={[1.4, 0, 0.55]} material={materials.anthracite}>
              <boxGeometry args={[0.32, 0.55, 1.1]} />
            </mesh>
            {/* J8 Tilt Cradle */}
            <group position={[0, 0, 1.0]} rotation={[degToRad(extAxes.j8), 0, 0]}>
              <mesh castShadow material={materials.safetyOrange}>
                <boxGeometry args={[2.6, 0.35, 0.18]} />
              </mesh>
              {/* J9 Rotate Table & Structural Steel Frame */}
              <group rotation={[0, degToRad(extAxes.j9), 0]}>
                <mesh castShadow position={[0, 0, 0.16]} material={materials.chromeSteel}>
                  <cylinderGeometry args={[0.45, 0.45, 0.12, 24]} />
                </mesh>
                {/* Structural Steel Truss Frame */}
                <mesh castShadow position={[0, 0, 0.48]} material={materials.anodizedAluminum}>
                  <boxGeometry args={[2.2, 0.85, 0.52]} />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      )}

      {/* ===================================================================== */}
      {/* 6-DOF ARTICULATED MANIPULATOR (Mounted at baseOffset)                 */}
      {/* ===================================================================== */}
      <group position={[baseOffset.x, baseOffset.y, baseOffset.z]}>
        <group name="base_link">
          <mesh castShadow receiveShadow position={[0, 0, 0.06]} material={materials.anthracite}>
            <cylinderGeometry args={[0.78 * armScale, 0.86 * armScale, 0.12, 16]} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0, (d1 * 0.65) / 2 + 0.08]} rotation={[Math.PI / 2, 0, 0]} material={materials.anthracite}>
            <cylinderGeometry args={[0.52 * armScale, 0.64 * armScale, d1 * 0.65, 24]} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0, d1 * 0.72]} rotation={[Math.PI / 2, 0, 0]} material={materials.safetyOrange}>
            <cylinderGeometry args={[0.56 * armScale, 0.56 * armScale, 0.1, 32]} />
          </mesh>
          {showAxes && <AxesGizmo size={0.55} />}
        </group>

        {/* AXIS J1 - WAIST */}
        <group position={[0, 0, d1]} rotation={[0, 0, q1]} name="joint_1">
          <mesh castShadow receiveShadow position={[0.05 * armScale, 0, -0.14 * armScale]} material={materials.satinWhite}>
            <boxGeometry args={[0.88 * armScale, 0.78 * armScale, 0.38 * armScale]} />
          </mesh>
          <mesh castShadow receiveShadow position={[-0.48 * armScale, 0, -0.15 * armScale]} material={materials.anthracite}>
            <boxGeometry args={[0.44 * armScale, 0.72 * armScale, 0.54 * armScale]} />
          </mesh>

          {useCaseId === 'PICK_PLACE_6AX' && (
            <>
              <group ref={cbCylinderRef}>
                <mesh castShadow position={[0, 0, 0.38]} rotation={[Math.PI / 2, 0, 0]} material={materials.anthracite}>
                  <cylinderGeometry args={[0.095, 0.095, 0.76, 18]} />
                </mesh>
              </group>
              <group ref={cbRodRef}>
                <mesh castShadow position={[0, 0, 0.42]} rotation={[Math.PI / 2, 0, 0]} material={materials.chromeSteel}>
                  <cylinderGeometry args={[0.048, 0.048, 0.84, 16]} />
                </mesh>
              </group>
            </>
          )}

          <group ref={tieRodRef}>
            <mesh castShadow position={[0, 0.36 * armScale, 0.5]} rotation={[Math.PI / 2, 0, 0]} material={materials.safetyOrange}>
              <cylinderGeometry args={[0.034 * armScale, 0.034 * armScale, 1.0, 14]} />
            </mesh>
            <mesh castShadow position={[0, -0.36 * armScale, 0.5]} rotation={[Math.PI / 2, 0, 0]} material={materials.safetyOrange}>
              <cylinderGeometry args={[0.034 * armScale, 0.034 * armScale, 1.0, 14]} />
            </mesh>
          </group>

          {/* AXIS J2 - SHOULDER */}
          <group position={[a1, 0, 0]} rotation={[0, q2, 0]} name="joint_2">
            <mesh castShadow material={materials.j2Overload}>
              <cylinderGeometry args={[0.28 * armScale, 0.28 * armScale, 0.82 * armScale, 24]} />
            </mesh>
            <mesh castShadow receiveShadow position={[0, 0.16 * armScale, a2 / 2]} material={materials.satinWhite}>
              <boxGeometry args={[0.38 * armScale, 0.12 * armScale, a2]} />
            </mesh>
            <mesh castShadow receiveShadow position={[0, -0.16 * armScale, a2 / 2]} material={materials.satinWhite}>
              <boxGeometry args={[0.38 * armScale, 0.12 * armScale, a2]} />
            </mesh>

            {/* AXIS J3 - ELBOW */}
            <group position={[0, 0, a2]} rotation={[0, q3, 0]} name="joint_3">
              <mesh castShadow material={materials.anthracite}>
                <cylinderGeometry args={[0.25 * armScale, 0.25 * armScale, 0.72 * armScale, 24]} />
              </mesh>
              <mesh castShadow receiveShadow position={[d4 * 0.18, 0, 0.03]} rotation={[0, 0, Math.PI / 2]} material={materials.satinWhite}>
                <cylinderGeometry args={[0.22 * armScale, 0.26 * armScale, d4 * 0.36, 20]} />
              </mesh>

              {/* AXIS J4 - FOREARM */}
              <group position={[d4 * 0.36, 0, 0]} rotation={[q4, 0, 0]} name="joint_4">
                <mesh
                  castShadow
                  receiveShadow
                  position={[(d4 * 0.64) / 2, 0, 0]}
                  rotation={[0, 0, Math.PI / 2]}
                  material={materials.satinWhite}
                >
                  <cylinderGeometry args={[0.145 * armScale, 0.21 * armScale, d4 * 0.64, 24]} />
                </mesh>

                {/* AXIS J5 - WRIST PITCH */}
                <group position={[d4 * 0.64, 0, sagM]} rotation={[0, q5, 0]} name="joint_5">
                  <mesh castShadow material={materials.anthracite}>
                    <cylinderGeometry args={[0.16 * armScale, 0.16 * armScale, 0.36 * armScale, 20]} />
                  </mesh>
                  {showAxes && <AxesGizmo size={0.34} />}

                  {/* AXIS J6 - FLANGE & EOAT */}
                  <group position={[d6 * 0.55, 0, 0]} rotation={[q6, 0, 0]} name="joint_6">
                    <mesh castShadow position={[0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.chromeSteel}>
                      <cylinderGeometry args={[0.16 * armScale, 0.16 * armScale, 0.04, 24]} />
                    </mesh>

                    {useCaseId === 'PICK_PLACE_6AX' ? (
                      <group position={[0.06, 0, 0]}>
                        {eoatType === 'PARALLEL_CLAMP' && (
                          <>
                            <mesh castShadow position={[0.02, 0, 0]} material={materials.anodizedAluminum}>
                              <boxGeometry args={[0.12, 0.78, 0.24]} />
                            </mesh>
                            <group position={[0.06, jawOffset + 0.19, 0]}>
                              <mesh castShadow position={[0.04, 0, 0]} material={materials.safetyOrange}>
                                <boxGeometry args={[0.14, 0.08, 0.22]} />
                              </mesh>
                            </group>
                            <group position={[0.06, -(jawOffset + 0.19), 0]}>
                              <mesh castShadow position={[0.04, 0, 0]} material={materials.safetyOrange}>
                                <boxGeometry args={[0.14, 0.08, 0.22]} />
                              </mesh>
                            </group>
                          </>
                        )}
                        {eoatType === 'VACUUM_FRAME' && (
                          <mesh castShadow position={[0.04, 0, 0]} material={materials.anodizedAluminum}>
                            <boxGeometry args={[0.08, 0.95, 0.62]} />
                          </mesh>
                        )}
                        {eoatType === 'MAGNETIC_BEAM' && (
                          <mesh castShadow position={[0.04, 0, 0]} material={materials.anthracite}>
                            <boxGeometry args={[0.11, 0.92, 0.34]} />
                          </mesh>
                        )}
                        <mesh position={[0.02, 0, 0.13]}>
                          <boxGeometry args={[0.035, 0.42, 0.015]} />
                          <meshStandardMaterial color={ledColor} emissive={ledColor} emissiveIntensity={0.85} />
                        </mesh>
                        {payloadAttached && (
                          <group position={[d6 * 0.45 - 0.06, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
                            <PayloadWorkpiece presetId={payloadPresetId} attached collisionDetected={collisionDetected} />
                          </group>
                        )}
                      </group>
                    ) : useCaseId === 'STRUCT_FAB_9AX' ? (
                      /* Welding / Milling Torch */
                      <group position={[0.08, 0, 0]}>
                        <mesh castShadow position={[0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.copperCoil}>
                          <cylinderGeometry args={[0.035, 0.055, 0.16, 16]} />
                        </mesh>
                      </group>
                    ) : (
                      /* Hollow-Wrist Spray Atomizer / Rotary Bell + Spray Cone */
                      <group position={[0.06, 0, 0]}>
                        <mesh castShadow position={[0.04, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.anodizedAluminum}>
                          <cylinderGeometry args={[0.05, 0.08, 0.12, 16]} />
                        </mesh>
                        {sprayActive && (
                          <mesh position={[0.2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
                            <coneGeometry args={[0.18, 0.28, 16, 1, true]} />
                            <meshBasicMaterial color="#0EA5E9" transparent opacity={0.32} side={THREE.DoubleSide} />
                          </mesh>
                        )}
                      </group>
                    )}
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>

        {/* Dynamic Spherical Reach Envelope */}
        {showEnvelope && (
          <mesh position={[0, 0, d1]}>
            <sphereGeometry args={[maxReachM, 28, 18]} />
            <meshBasicMaterial color="#0284C7" wireframe transparent opacity={0.12} />
          </mesh>
        )}
      </group>

      {/* ===================================================================== */}
      {/* STATIONS A & B (Use Case A Pick & Place)                              */}
      {/* ===================================================================== */}
      {useCaseId === 'PICK_PLACE_6AX' && (
        <>
          <group position={[stationA.x, stationA.y, 0]} name="station_a">
            <mesh castShadow receiveShadow position={[0, 0, (stationA.z - payloadHeight) / 2]}>
              <boxGeometry args={[1.4, 0.9, Math.max(0.1, stationA.z - payloadHeight)]} />
              <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.45} />
            </mesh>
            {payloadLocation === 'STATION_A' && (
              <group position={[0, 0, stationA.z - payloadHeight]}>
                <PayloadWorkpiece presetId={payloadPresetId} collisionDetected={collisionDetected} />
              </group>
            )}
          </group>

          <group position={[stationB.x, stationB.y, 0]} name="station_b">
            <mesh castShadow receiveShadow position={[0, 0, (stationB.z - payloadHeight) / 2]}>
              <boxGeometry args={[1.2, 0.85, Math.max(0.1, stationB.z - payloadHeight)]} />
              <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
            </mesh>
            {payloadLocation === 'STATION_B' && (
              <group position={[0, 0, stationB.z - payloadHeight]}>
                <PayloadWorkpiece presetId={payloadPresetId} collisionDetected={collisionDetected} />
              </group>
            )}
          </group>

          {payloadLocation === 'CUSTOM' && customDropPos && (
            <group position={[customDropPos.x, customDropPos.y, Math.max(0, customDropPos.z - payloadHeight)]}>
              <PayloadWorkpiece presetId={payloadPresetId} collisionDetected={collisionDetected} />
            </group>
          )}
        </>
      )}

      {/* Safety Perimeter Fence: 11,000 mm x 11,000 mm x 2,200 mm with Light-Curtain Portals */}
      {showSafetyFence && (
        <group>
          {/* Corner & Mid Stanchions (2.2 m high) */}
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
            <mesh key={idx} castShadow position={[fx, fy, 1.1]}>
              <boxGeometry args={[0.1, 0.1, 2.2]} />
              <meshStandardMaterial color="#F59E0B" />
            </mesh>
          ))}
          {/* Top & Mid Safety Rails */}
          {[1.1, 2.15].map((rz) => (
            <group key={rz}>
              <mesh position={[0, 5.5, rz]}>
                <boxGeometry args={[11.0, 0.05, 0.05]} />
                <meshStandardMaterial color="#F59E0B" />
              </mesh>
              <mesh position={[0, -5.5, rz]}>
                <boxGeometry args={[11.0, 0.05, 0.05]} />
                <meshStandardMaterial color="#F59E0B" />
              </mesh>
              <mesh position={[-5.5, 0, rz]}>
                <boxGeometry args={[0.05, 11.0, 0.05]} />
                <meshStandardMaterial color="#F59E0B" />
              </mesh>
            </group>
          ))}
          {/* Loading Light-Curtain Portals on +X Front Face (Station A & B entry) */}
          <mesh position={[5.5, -2.5, 1.1]}>
            <boxGeometry args={[0.04, 3.2, 2.1]} />
            <meshBasicMaterial color="#0EA5E9" transparent opacity={0.14} />
          </mesh>
          <mesh position={[5.5, 2.5, 1.1]}>
            <boxGeometry args={[0.04, 3.2, 2.1]} />
            <meshBasicMaterial color="#0EA5E9" transparent opacity={0.14} />
          </mesh>
        </group>
      )}

      {trailLine && <primitive object={trailLine} />}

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
