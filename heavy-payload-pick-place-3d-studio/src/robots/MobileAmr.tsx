import React from 'react';
import { JointAnglesDeg, degToRad } from '../engine/kinematics';

interface MobileAmrProps {
  jointsDeg: JointAnglesDeg;
  isExoskeleton?: boolean;
  isCompactDisc?: boolean;
  batteryPct: number;
  payloadAttached: boolean;
  collisionDetected: boolean;
}

export const MobileAmr: React.FC<MobileAmrProps> = ({
  jointsDeg,
  isExoskeleton = false,
  isCompactDisc = false,
  batteryPct,
  payloadAttached,
  collisionDetected,
}) => {
  if (isExoskeleton) {
    // Dual-branch articulated leg-assist exoskeleton running cyclic gait
    const hipL = degToRad(jointsDeg[1] * 0.45);
    const kneeL = degToRad(Math.max(0, jointsDeg[2] * 0.55));
    const hipR = -hipL;
    const kneeR = degToRad(Math.max(0, -jointsDeg[2] * 0.55));

    return (
      <group position={[0, 0, 0]}>
        {/* Pelvic Harness */}
        <mesh castShadow position={[0, 0, 1.05]}>
          <boxGeometry args={[0.28, 0.46, 0.16]} />
          <meshStandardMaterial color={collisionDetected ? '#DC2626' : '#1E293B'} metalness={0.5} roughness={0.4} />
        </mesh>
        {/* Left & Right Leg Braces */}
        {[
          { y: 0.22, hip: hipL, knee: kneeL },
          { y: -0.22, hip: hipR, knee: kneeR },
        ].map((leg, i) => (
          <group key={i} position={[0, leg.y, 1.0]} rotation={[0, leg.hip, 0]}>
            <mesh castShadow position={[0, 0, -0.22]}>
              <boxGeometry args={[0.07, 0.06, 0.44]} />
              <meshStandardMaterial color="#EA580C" metalness={0.4} roughness={0.35} />
            </mesh>
            <group position={[0, 0, -0.44]} rotation={[0, leg.knee, 0]}>
              <mesh castShadow position={[0, 0, -0.21]}>
                <boxGeometry args={[0.06, 0.05, 0.42]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.25} />
              </mesh>
              <mesh castShadow position={[0.08, 0, -0.43]}>
                <boxGeometry args={[0.24, 0.1, 0.04]} />
                <meshStandardMaterial color="#1E293B" />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    );
  }

  const px = Math.max(-3.5, Math.min(3.5, jointsDeg[0] * 0.03));
  const py = Math.max(-2.5, Math.min(2.5, jointsDeg[1] * 0.025));
  const yaw = degToRad(jointsDeg[2]);
  const liftZ = Math.max(0, Math.min(0.25, jointsDeg[3] * 0.002));

  const bodyColor = collisionDetected ? '#DC2626' : isCompactDisc ? '#F8FAFC' : '#EA580C';
  const battColor = batteryPct < 20 ? '#DC2626' : batteryPct < 45 ? '#D97706' : '#059669';

  return (
    <group>
      {/* Obstacle Pillars in Warehouse / Room */}
      {[
        [2.6, 1.8],
        [-2.4, -1.6],
        [2.8, -2.0],
      ].map(([ox, oy], idx) => (
        <mesh key={idx} castShadow position={[ox, oy, 0.65]}>
          <cylinderGeometry args={[0.22, 0.22, 1.3, 16]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.5} />
        </mesh>
      ))}

      {/* AMR / Rover Base */}
      <group position={[px, py, 0]} rotation={[0, 0, yaw]}>
        {isCompactDisc ? (
          <mesh castShadow receiveShadow position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.12, 24]} />
            <meshStandardMaterial color={bodyColor} roughness={0.3} />
          </mesh>
        ) : (
          <>
            <mesh castShadow receiveShadow position={[0, 0, 0.18]}>
              <boxGeometry args={[1.15, 0.82, 0.24]} />
              <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh castShadow position={[0, 0, 0.34 + liftZ]}>
              <boxGeometry args={[1.05, 0.74, 0.08]} />
              <meshStandardMaterial color={bodyColor} metalness={0.4} roughness={0.35} />
            </mesh>
            {payloadAttached && (
              <mesh castShadow position={[0, 0, 0.64 + liftZ]}>
                <boxGeometry args={[0.92, 0.65, 0.52]} />
                <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.35} />
              </mesh>
            )}
          </>
        )}

        {/* LiDAR Dome + Live Battery Indicator Bar */}
        <mesh position={[0.42, 0, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.09, 16]} />
          <meshStandardMaterial color="#0284C7" emissive="#0284C7" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0.42, 0.24]}>
          <boxGeometry args={[0.6 * (batteryPct / 100), 0.02, 0.05]} />
          <meshStandardMaterial color={battColor} emissive={battColor} emissiveIntensity={0.6} />
        </mesh>
      </group>
    </group>
  );
};
