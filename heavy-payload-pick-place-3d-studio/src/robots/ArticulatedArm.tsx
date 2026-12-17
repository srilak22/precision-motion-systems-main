import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { JointAnglesDeg, KinematicSpecs, degToRad } from '../engine/kinematics';

interface ArticulatedArmProps {
  specs: KinematicSpecs;
  jointsDeg: JointAnglesDeg;
  trackOffsetX?: number;
  hasTrack?: boolean;
  hasCounterbalance?: boolean;
  isPaintArm?: boolean;
  gripperOpenRatio: number;
  payloadAttached: boolean;
  collisionDetected: boolean;
  torqueOverload: boolean;
  showAxes?: boolean;
}

export const ArticulatedArm: React.FC<ArticulatedArmProps> = ({
  specs,
  jointsDeg,
  trackOffsetX = 0,
  hasTrack = false,
  hasCounterbalance = false,
  isPaintArm = false,
  gripperOpenRatio,
  payloadAttached,
  collisionDetected,
  torqueOverload,
}) => {
  const { d1, a1, a2, d4, d6 } = specs;
  // Scale arm cross-section proportionally to arm reach so micro-arms (surgery) vs 5.35m arms look realistic
  const armScale = Math.min(1.05, Math.max(0.28, (a2 + d4) / 4.4));

  const mats = useMemo(() => {
    const accent = collisionDetected ? '#DC2626' : isPaintArm ? '#0284C7' : '#EA580C';
    return {
      satinWhite: new THREE.MeshStandardMaterial({
        color: collisionDetected ? '#FCA5A5' : '#F8FAFC',
        metalness: 0.22,
        roughness: 0.32,
      }),
      anthracite: new THREE.MeshStandardMaterial({
        color: collisionDetected ? '#991B1B' : '#1E293B',
        metalness: 0.68,
        roughness: 0.4,
      }),
      accent: new THREE.MeshStandardMaterial({ color: accent, metalness: 0.32, roughness: 0.35 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.94, roughness: 0.12 }),
      j2Mat: new THREE.MeshStandardMaterial({
        color: torqueOverload ? '#DC2626' : '#1E293B',
        emissive: torqueOverload ? '#D97706' : '#000000',
        emissiveIntensity: torqueOverload ? 0.55 : 0,
        metalness: 0.65,
        roughness: 0.35,
      }),
    };
  }, [collisionDetected, torqueOverload, isPaintArm]);

  const cbCylRef = useRef<THREE.Group>(null);
  const cbRodRef = useRef<THREE.Group>(null);

  const q1 = degToRad(jointsDeg[0]);
  const q2 = degToRad(jointsDeg[1]);
  const q3 = degToRad(jointsDeg[2]);
  const q4 = degToRad(jointsDeg[3]);
  const q5 = degToRad(jointsDeg[4]);
  const q6 = degToRad(jointsDeg[5]);

  useFrame(() => {
    if (!hasCounterbalance) return;
    const ax = -0.52 * armScale;
    const az = -0.35 * armScale;
    const bx = a1 + 0.85 * armScale * Math.sin(q2) - 0.22 * armScale * Math.cos(q2);
    const bz = 0.85 * armScale * Math.cos(q2) + 0.22 * armScale * Math.sin(q2);
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    if (cbCylRef.current) {
      cbCylRef.current.position.set(ax, 0, az);
      cbCylRef.current.rotation.set(0, angle, 0);
    }
    if (cbRodRef.current) {
      cbRodRef.current.position.set(bx, 0, bz);
      cbRodRef.current.rotation.set(0, angle + Math.PI, 0);
      cbRodRef.current.scale.set(1, 1, Math.max(0.4, len * 0.75));
    }
  });

  const jawOffset = (0.14 + gripperOpenRatio * 0.14) * armScale;

  return (
    <group>
      {hasTrack && (
        <group>
          <mesh receiveShadow castShadow position={[0, 0, 0.08]} material={mats.anthracite}>
            <boxGeometry args={[7.6, 0.7, 0.16]} />
          </mesh>
          <mesh castShadow position={[trackOffsetX, 0, 0.2]} material={mats.accent}>
            <boxGeometry args={[0.9, 0.75, 0.14]} />
          </mesh>
        </group>
      )}

      <group position={[hasTrack ? trackOffsetX : 0, 0, hasTrack ? 0.27 : 0]}>
        {/* Pedestal */}
        <mesh castShadow receiveShadow position={[0, 0, 0.06 * armScale]} material={mats.anthracite}>
          <cylinderGeometry args={[0.78 * armScale, 0.86 * armScale, 0.12 * armScale, 16]} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0, (d1 * 0.68) / 2 + 0.06]} rotation={[Math.PI / 2, 0, 0]} material={mats.anthracite}>
          <cylinderGeometry args={[0.52 * armScale, 0.64 * armScale, d1 * 0.68, 24]} />
        </mesh>
        <mesh castShadow position={[0, 0, d1 * 0.76]} rotation={[Math.PI / 2, 0, 0]} material={mats.accent}>
          <cylinderGeometry args={[0.56 * armScale, 0.56 * armScale, 0.1 * armScale, 24]} />
        </mesh>

        {/* J1 Waist */}
        <group position={[0, 0, d1]} rotation={[0, 0, q1]}>
          <mesh castShadow receiveShadow position={[0.05 * armScale, 0, -0.14 * armScale]} material={mats.satinWhite}>
            <boxGeometry args={[0.88 * armScale, 0.78 * armScale, 0.38 * armScale]} />
          </mesh>
          <mesh castShadow receiveShadow position={[-0.48 * armScale, 0, -0.15 * armScale]} material={mats.anthracite}>
            <boxGeometry args={[0.44 * armScale, 0.72 * armScale, 0.54 * armScale]} />
          </mesh>

          {hasCounterbalance && (
            <>
              <group ref={cbCylRef}>
                <mesh castShadow position={[0, 0, 0.38 * armScale]} rotation={[Math.PI / 2, 0, 0]} material={mats.anthracite}>
                  <cylinderGeometry args={[0.095 * armScale, 0.095 * armScale, 0.76 * armScale, 16]} />
                </mesh>
              </group>
              <group ref={cbRodRef}>
                <mesh castShadow position={[0, 0, 0.42 * armScale]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}>
                  <cylinderGeometry args={[0.048 * armScale, 0.048 * armScale, 0.84 * armScale, 14]} />
                </mesh>
              </group>
            </>
          )}

          {/* J2 Shoulder */}
          <group position={[a1, 0, 0]} rotation={[0, q2, 0]}>
            <mesh castShadow material={mats.j2Mat}>
              <cylinderGeometry args={[0.28 * armScale, 0.28 * armScale, 0.82 * armScale, 20]} />
            </mesh>
            <mesh castShadow receiveShadow position={[0, 0.16 * armScale, a2 / 2]} material={mats.satinWhite}>
              <boxGeometry args={[0.38 * armScale, 0.12 * armScale, a2]} />
            </mesh>
            <mesh castShadow receiveShadow position={[0, -0.16 * armScale, a2 / 2]} material={mats.satinWhite}>
              <boxGeometry args={[0.38 * armScale, 0.12 * armScale, a2]} />
            </mesh>

            {/* J3 Elbow */}
            <group position={[0, 0, a2]} rotation={[0, q3, 0]}>
              <mesh castShadow material={mats.anthracite}>
                <cylinderGeometry args={[0.25 * armScale, 0.25 * armScale, 0.72 * armScale, 20]} />
              </mesh>
              <mesh castShadow receiveShadow position={[d4 * 0.18, 0, 0.02]} rotation={[0, 0, Math.PI / 2]} material={mats.satinWhite}>
                <cylinderGeometry args={[0.22 * armScale, 0.26 * armScale, d4 * 0.36, 18]} />
              </mesh>

              {/* J4 Forearm */}
              <group position={[d4 * 0.36, 0, 0]} rotation={[q4, 0, 0]}>
                <mesh castShadow receiveShadow position={[(d4 * 0.64) / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.satinWhite}>
                  <cylinderGeometry args={[0.145 * armScale, 0.21 * armScale, d4 * 0.64, 20]} />
                </mesh>

                {/* J5 Wrist */}
                <group position={[d4 * 0.64, 0, 0]} rotation={[0, q5, 0]}>
                  <mesh castShadow material={mats.anthracite}>
                    <cylinderGeometry args={[0.16 * armScale, 0.16 * armScale, 0.36 * armScale, 18]} />
                  </mesh>

                  {/* J6 Flange & EOAT */}
                  <group position={[d6 * 0.55, 0, 0]} rotation={[q6, 0, 0]}>
                    <mesh castShadow position={[0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.chrome}>
                      <cylinderGeometry args={[0.15 * armScale, 0.15 * armScale, 0.04, 20]} />
                    </mesh>

                    {isPaintArm ? (
                      <group position={[0.06, 0, 0]}>
                        <mesh castShadow position={[0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.chrome}>
                          <cylinderGeometry args={[0.04, 0.07, 0.12, 16]} />
                        </mesh>
                        <mesh position={[0.22, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
                          <coneGeometry args={[0.16, 0.26, 16, 1, true]} />
                          <meshBasicMaterial color="#0EA5E9" transparent opacity={0.28} side={THREE.DoubleSide} />
                        </mesh>
                      </group>
                    ) : (
                      <group position={[0.05, 0, 0]}>
                        <mesh castShadow position={[0.02, 0, 0]} material={mats.anthracite}>
                          <boxGeometry args={[0.1 * armScale, 0.72 * armScale, 0.22 * armScale]} />
                        </mesh>
                        <mesh castShadow position={[0.06, jawOffset + 0.14 * armScale, 0]} material={mats.accent}>
                          <boxGeometry args={[0.12 * armScale, 0.07 * armScale, 0.2 * armScale]} />
                        </mesh>
                        <mesh castShadow position={[0.06, -(jawOffset + 0.14 * armScale), 0]} material={mats.accent}>
                          <boxGeometry args={[0.12 * armScale, 0.07 * armScale, 0.2 * armScale]} />
                        </mesh>
                        {payloadAttached && (
                          <mesh castShadow position={[0.18 * armScale, 0, 0]}>
                            <boxGeometry args={[0.26 * armScale, 0.65 * armScale, 0.85 * armScale]} />
                            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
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
      </group>
    </group>
  );
};
