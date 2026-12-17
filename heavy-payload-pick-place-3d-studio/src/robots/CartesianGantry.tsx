import React from 'react';
import { JointAnglesDeg } from '../engine/kinematics';

interface CartesianGantryProps {
  jointsDeg: JointAnglesDeg;
  spanX?: number;
  spanY?: number;
  collisionDetected: boolean;
  torqueOverload: boolean;
}

export const CartesianGantry: React.FC<CartesianGantryProps> = ({
  jointsDeg,
  spanX = 4.2,
  spanY = 2.4,
  collisionDetected,
  torqueOverload,
}) => {
  const gx = Math.max(-spanX * 0.42, Math.min(spanX * 0.42, jointsDeg[0] * 0.025));
  const gy = Math.max(-spanY * 0.4, Math.min(spanY * 0.4, jointsDeg[1] * 0.015));
  const gz = Math.max(0.85, Math.min(1.6, 1.25 + jointsDeg[2] * 0.004));

  const frameColor = collisionDetected ? '#DC2626' : '#1E293B';
  const headColor = torqueOverload ? '#DC2626' : '#EA580C';

  return (
    <group>
      {/* Gantry Table & Side Rails */}
      <mesh receiveShadow position={[0, 0, 0.35]}>
        <boxGeometry args={[spanX, spanY, 0.7]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.65} />
      </mesh>
      <mesh castShadow position={[0, spanY / 2 + 0.08, 0.9]}>
        <boxGeometry args={[spanX + 0.2, 0.12, 0.4]} />
        <meshStandardMaterial color={frameColor} metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh castShadow position={[0, -(spanY / 2 + 0.08), 0.9]}>
        <boxGeometry args={[spanX + 0.2, 0.12, 0.4]} />
        <meshStandardMaterial color={frameColor} metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Moving X-Bridge */}
      <group position={[gx, 0, 1.35]}>
        <mesh castShadow>
          <boxGeometry args={[0.22, spanY + 0.32, 0.18]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.28} />
        </mesh>

        {/* Moving Y-Carriage & Z-Quill */}
        <group position={[0, gy, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.3, 0.3, 0.26]} />
            <meshStandardMaterial color={headColor} metalness={0.4} roughness={0.32} />
          </mesh>
          <mesh castShadow position={[0, 0, gz - 1.55]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.65, 16]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.18} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
