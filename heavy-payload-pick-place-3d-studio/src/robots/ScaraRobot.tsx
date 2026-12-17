import React from 'react';
import { JointAnglesDeg, degToRad } from '../engine/kinematics';

interface ScaraRobotProps {
  jointsDeg: JointAnglesDeg;
  collisionDetected: boolean;
  torqueOverload: boolean;
}

export const ScaraRobot: React.FC<ScaraRobotProps> = ({
  jointsDeg,
  collisionDetected,
  torqueOverload,
}) => {
  const q1 = degToRad(jointsDeg[0]);
  const q2 = degToRad(jointsDeg[1]);
  const zQuill = Math.max(-0.28, Math.min(0.15, jointsDeg[2] * 0.003));
  const q4 = degToRad(jointsDeg[3]);

  const l1 = 0.75;
  const l2 = 0.65;
  const bodyColor = collisionDetected ? '#FCA5A5' : '#F8FAFC';
  const accentColor = torqueOverload ? '#DC2626' : '#0284C7';

  return (
    <group>
      {/* Stainless Cleanroom Base Column */}
      <mesh castShadow receiveShadow position={[0, 0, 0.45]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 0.9, 24]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* J1 Planar Link 1 */}
      <group position={[0, 0, 0.9]} rotation={[0, 0, q1]}>
        <mesh castShadow position={[l1 / 2, 0, 0]}>
          <boxGeometry args={[l1, 0.22, 0.16]} />
          <meshStandardMaterial color={bodyColor} metalness={0.3} roughness={0.28} />
        </mesh>

        {/* J2 Planar Link 2 */}
        <group position={[l1, 0, 0.12]} rotation={[0, 0, q2]}>
          <mesh castShadow position={[l2 / 2, 0, 0]}>
            <boxGeometry args={[l2, 0.2, 0.18]} />
            <meshStandardMaterial color={bodyColor} metalness={0.3} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0, 0.11]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.11, 0.11, 0.06, 20]} />
            <meshStandardMaterial color={accentColor} />
          </mesh>

          {/* Vertical Z-Quill & Rotary Theta Wrist */}
          <group position={[l2, 0, zQuill]} rotation={[0, 0, q4]}>
            <mesh castShadow position={[0, 0, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.035, 0.035, 0.65, 16]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.94} roughness={0.12} />
            </mesh>
            <mesh castShadow position={[0, 0, -0.44]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.05, 0.08, 16]} />
              <meshStandardMaterial color={accentColor} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Sterile Vial / Microplate Indexing Deck */}
      <mesh receiveShadow position={[0.95, 0, 0.25]}>
        <boxGeometry args={[1.1, 1.4, 0.5]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.5} roughness={0.35} />
      </mesh>
    </group>
  );
};
