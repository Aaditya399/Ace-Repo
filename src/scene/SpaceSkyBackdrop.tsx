import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface SpaceSkyBackdropProps {
  prefersReducedMotion: boolean;
  isDark: boolean;
  intense?: boolean;
}

/**
 * Calm Deep-Space & Orbital Horizon Backdrop
 * ------------------------------------------
 * Surrounds both Scene 1 ("The Desk") and the open Space Observatory Classroom
 * with crisp 3D star depth, a distant horizon planet, and subtle orbital arcs.
 * Zero external image/HDR fetches; disposes BufferGeometry cleanly on unmount.
 */
export const SpaceSkyBackdrop: React.FC<SpaceSkyBackdropProps> = ({
  prefersReducedMotion,
  isDark,
  intense = true,
}) => {
  const starsRef = useRef<THREE.Points>(null);
  const planetRingRef = useRef<THREE.Mesh>(null);

  const starGeo = useMemo(() => {
    const count = 420;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Spherical shell distributed around r = 22..46
      const u = Math.sin(i * 12.9898 + 1.3) * 43758.5453;
      const v = Math.sin(i * 78.233 + 2.7) * 43758.5453;
      const w = Math.sin(i * 39.425 + 4.1) * 43758.5453;

      const r1 = u - Math.floor(u);
      const r2 = v - Math.floor(v);
      const r3 = w - Math.floor(w);

      const theta = r1 * Math.PI * 2;
      const phi = Math.acos(2 * r2 - 1);
      const radius = 24 + r3 * 24;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      // Keep stars mostly above or softly around the horizon
      positions[i * 3 + 1] = Math.abs(radius * Math.cos(phi)) * 0.85 - 1.5;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      starGeo.dispose();
    };
  }, [starGeo]);

  useFrame((_, delta) => {
    if (prefersReducedMotion) return;
    const dt = Math.min(delta, 0.05);
    if (starsRef.current) {
      starsRef.current.rotation.y += dt * 0.012;
    }
    if (planetRingRef.current) {
      planetRingRef.current.rotation.z += dt * 0.04;
    }
  });

  if (!isDark && !intense) return null;

  return (
    <group name="SpaceSkyBackdrop">
      {/* Crisp Deep-Space Starfield */}
      <points ref={starsRef} geometry={starGeo}>
        <pointsMaterial
          color={isDark ? '#e0f2fe' : '#3b82f6'}
          size={isDark ? 0.14 : 0.1}
          transparent
          opacity={isDark ? 0.85 : 0.35}
          sizeAttenuation
        />
      </points>

      {/* Distant Horizon Planet & Tilted Orbital Ring */}
      {intense && (
        <group position={[11, 5.5, -34]}>
          <mesh>
            <sphereGeometry args={[3.8, 32, 32]} />
            <meshStandardMaterial
              color={isDark ? '#1e3a8a' : '#60a5fa'}
              roughness={0.68}
              metalness={0.18}
              emissive={isDark ? '#1d4ed8' : '#3b82f6'}
              emissiveIntensity={0.28}
            />
          </mesh>
          <mesh ref={planetRingRef} rotation={[Math.PI / 2.45, 0.28, 0]}>
            <torusGeometry args={[5.8, 0.11, 10, 72]} />
            <meshStandardMaterial
              color="#93c5fd"
              roughness={0.3}
              metalness={0.75}
              emissive="#3b82f6"
              emissiveIntensity={0.35}
              transparent
              opacity={0.72}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};

export default SpaceSkyBackdrop;
