import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { atDepth } from './calibration';

const FEET = atDepth(869, 459, 1.547);
const HEIGHT = ((459 - 342) / 830) * 1.547;

const Suit = () => <meshStandardMaterial color="#d9d4cb" roughness={0.62} />;
const Trim = () => <meshStandardMaterial color="#b8763a" roughness={0.5} />;
const Gold = () => (
  <meshStandardMaterial color="#d8a93f" metalness={0.95} roughness={0.16} envMapIntensity={1.4} />
);
const Dark = () => <meshStandardMaterial color="#4a4d55" roughness={0.5} metalness={0.3} />;

/** Arm hanging from the shoulder; the parent group rotates it. */
const Arm = () => (
  <>
    <mesh position={[0, -0.11, 0]}>
      <capsuleGeometry args={[0.063, 0.16, 6, 16]} />
      <Suit />
    </mesh>
    <mesh position={[0, -0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.063, 0.01, 8, 24]} />
      <Trim />
    </mesh>
    <mesh position={[0, -0.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.058, 0.014, 8, 24]} />
      <Suit />
    </mesh>
    <mesh position={[0, -0.265, 0]} scale={[1, 1.2, 0.85]}>
      <sphereGeometry args={[0.05, 16, 12]} />
      <Suit />
    </mesh>
  </>
);

export const Astronaut: React.FC<{ active: boolean; showTag: boolean; still: boolean; name: string }> = ({
  active,
  showTag,
  still,
  name,
}) => {
  const waving = useRef<THREE.Group>(null);
  const { gl, scene } = useThree();

  // Reflections for the gold visor.
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const target = pmrem.fromScene(env, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.35;
    return () => {
      scene.environment = null;
      target.dispose();
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useFrame(({ clock }, delta) => {
    const arm = waving.current;
    if (!arm) return;
    const t = clock.elapsedTime;
    // Waves all the time when looked at, otherwise says hello every few seconds.
    const up = active || (!still && t % 7 < 2.4);
    const goal = up ? 2.45 + (still ? 0 : Math.sin(t * 8) * 0.32) : 0.28;
    arm.rotation.z = THREE.MathUtils.damp(arm.rotation.z, goal, 10, Math.min(delta, 0.05));
  });

  return (
    <group position={FEET} rotation={[0, Math.atan2(-FEET[0], -FEET[2]), 0]} scale={HEIGHT}>
      <hemisphereLight args={['#aab4e8', '#4a3424', 1.0]} />
      <directionalLight position={[-4, 3, 3]} intensity={1.5} color="#ffd9a8" />
      <directionalLight position={[4, 2, -1]} intensity={0.9} color="#9d8cff" />

      {/* contact shadow on the desk */}
      {[0.27, 0.2, 0.13].map((r) => (
        <mesh key={r} position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[r, 32]} />
          <meshBasicMaterial color="#000" transparent opacity={0.13} depthWrite={false} />
        </mesh>
      ))}

      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.1, 0, 0]}>
          <mesh position={[side * 0.015, 0.055, 0.03]} scale={[1, 0.7, 1.35]}>
            <sphereGeometry args={[0.085, 20, 14]} />
            <Suit />
          </mesh>
          <mesh position={[0, 0.22, 0]} rotation={[0, 0, side * 0.06]}>
            <capsuleGeometry args={[0.078, 0.15, 6, 16]} />
            <Suit />
          </mesh>
          <mesh position={[0, 0.2, 0.074]} scale={[1, 1.15, 0.35]}>
            <sphereGeometry args={[0.042, 16, 12]} />
            <Gold />
          </mesh>
        </group>
      ))}

      <mesh position={[0, 0.47, 0]} scale={[1.05, 1, 0.8]}>
        <capsuleGeometry args={[0.16, 0.1, 8, 24]} />
        <Suit />
      </mesh>
      <mesh position={[0, 0.37, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 0.8, 1]}>
        <torusGeometry args={[0.158, 0.014, 8, 32]} />
        <Suit />
      </mesh>
      <mesh position={[0, 0.5, 0.135]}>
        <boxGeometry args={[0.17, 0.11, 0.035]} />
        <meshStandardMaterial color="#e8e6e0" roughness={0.45} />
      </mesh>
      {['#c0392b', '#2c6bd6', '#2f2f35'].map((c, i) => (
        <mesh key={c} position={[-0.045 + i * 0.045, 0.485, 0.156]}>
          <sphereGeometry args={[0.013, 10, 8]} />
          <meshStandardMaterial color={c} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 0.53, -0.15]}>
        <boxGeometry args={[0.25, 0.28, 0.11]} />
        <Suit />
      </mesh>

      <mesh position={[0, 0.645, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.11, 0.026, 10, 32]} />
        <Dark />
      </mesh>
      <mesh position={[0, 0.81, 0]}>
        <sphereGeometry args={[0.19, 40, 28]} />
        <Suit />
      </mesh>
      <mesh position={[0, 0.81, 0.006]}>
        <sphereGeometry args={[0.193, 40, 24, Math.PI / 2 - 1.0, 2.0, 0.85, 1.4]} />
        <Gold />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.188, 0.8, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 0.035, 20]} />
          <Suit />
        </mesh>
      ))}

      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.168, 0.565, 0]}>
          <sphereGeometry args={[0.078, 20, 14]} />
          <Suit />
        </mesh>
      ))}

      <group position={[-0.205, 0.57, 0]} rotation={[0, 0, -0.28]}>
        <Arm />
      </group>
      <group ref={waving} position={[0.205, 0.57, 0]} rotation={[0, 0, 0.28]}>
        <Arm />
      </group>

      {showTag && (
        <Html position={[0, 1.18, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-full bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-white border border-white/20">
            {name}
          </div>
        </Html>
      )}
    </group>
  );
};

export default Astronaut;
