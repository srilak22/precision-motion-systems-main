import React from 'react';
import { JointAnglesDeg } from '../engine/kinematics';

interface DeltaRobotProps {
  jointsDeg: JointAnglesDeg;
  collisionDetected: boolean;
  torqueOverload: boolean;
}

export const DeltaRobot: React.FC<DeltaRobotProps> = ({
  jointsDeg,
  collisionDetected,
  torqueOverload,
}) => {
  // Drive effector (x, y, z) from J1/J2/J3 or animated inputs
  const ex = Math.max(-0.55, Math.min(0.55, jointsDeg[0] * 0.008));
  const ey = Math.max(-0.55, Math.min(0.55, jointsDeg[1] * 0.008));
  const ez = Math.max(0.85, Math.min(1.55, 1.18 + jointsDeg[2] * 0.004));

  const topZ = 2.35;
  const baseRadius = 0.55;
  const effectorRadius = 0.14;
  const frameColor = collisionDetected ? '#DC2626' : '#1E293B';
  const accentColor = torqueOverload ? '#DC2626' : '#EA580C';

  return (
    <group>
      {/* Overhead Support Portal */}
      {[
        [-1.1, -0.9],
        [1.1, -0.9],
        [-1.1, 0.9],
        [1.1, 0.9],
      ].map(([px, py], i) => (
        <mesh key={i} castShadow position={[px, py, topZ / 2]}>
          <boxGeometry args={[0.1, 0.1, topZ]} />
          <meshStandardMaterial color={frameColor} metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
      <mesh castShadow position={[0, 0, topZ]}>
        <cylinderGeometry args={[0.68, 0.68, 0.16, 24]} />
        <meshStandardMaterial color="#F8FAFC" metalness={0.25} roughness={0.3} />
      </mesh>

      {/* 3 Parallel Delta Arms */}
      {[0, 120, 240].map((deg, idx) => {
        const rad = (deg * Math.PI) / 180;
        const bx = Math.cos(rad) * baseRadius;
        const by = Math.sin(rad) * baseRadius;
        const px = ex + Math.cos(rad) * effectorRadius;
        const py = ey + Math.sin(rad) * effectorRadius;

        const mx = (bx + px) * 0.5 + Math.cos(rad) * 0.25;
        const my = (by + py) * 0.5 + Math.sin(rad) * 0.25;
        const mz = (topZ + ez) * 0.5 + 0.15;

        const uLen = Math.hypot(mx - bx, my - by, mz - topZ);
        const lLen = Math.hypot(px - mx, py - my, ez - mz);

        return (
          <group key={idx}>
            {/* Servo Motor */}
            <mesh castShadow position={[bx, by, topZ]} rotation={[0, 0, rad]}>
              <cylinderGeometry args={[0.09, 0.09, 0.22, 16]} />
              <meshStandardMaterial color={accentColor} metalness={0.5} roughness={0.35} />
            </mesh>
            {/* Upper Arm */}
            <mesh castShadow position={[(bx + mx) / 2, (by + my) / 2, (topZ + mz) / 2]} rotation={[Math.PI / 4, 0, rad]}>
              <boxGeometry args={[0.06, 0.06, uLen]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.25} />
            </mesh>
            {/* Carbon-Fiber Parallel Forearm Rods */}
            <mesh castShadow position={[(mx + px) / 2, (my + py) / 2, (mz + ez) / 2]} rotation={[-Math.PI / 6, 0, rad]}>
              <cylinderGeometry args={[0.018, 0.018, lLen, 10]} />
              <meshStandardMaterial color="#0F172A" metalness={0.4} roughness={0.4} />
            </mesh>
          </group>
        );
      })}

      {/* Effector Platform + Vacuum Cup */}
      <mesh castShadow position={[ex, ey, ez]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[effectorRadius, effectorRadius, 0.07, 18]} />
        <meshStandardMaterial color={accentColor} metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh castShadow position={[ex, ey, ez - 0.1]}>
        <cylinderGeometry args={[0.025, 0.04, 0.16, 12]} />
        <meshStandardMaterial color="#334155" />
      </mesh>

      {/* High-Speed Conveyor Bed */}
      <mesh receiveShadow position={[0, 0, 0.35]}>
        <boxGeometry args={[3.6, 0.85, 0.7]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
      </mesh>
      <mesh receiveShadow position={[0, 0, 0.71]}>
        <boxGeometry args={[3.5, 0.7, 0.03]} />
        <meshStandardMaterial color="#334155" roughness={0.7} />
      </mesh>
    </group>
  );
};
