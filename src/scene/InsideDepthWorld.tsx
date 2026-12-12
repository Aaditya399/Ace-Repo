import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EnvironmentId } from '../types/vision';

interface InsideDepthWorldProps {
  environmentId: EnvironmentId;
  isDark: boolean;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
}

/**
 * 3D Spatial Depth World Inside the Glasses
 * -----------------------------------------
 * Gives the visitor unmistakable foreground -> midground -> far-horizon 3D depth
 * right behind the floating glass HUD panels, and immediately shifts sky/fog,
 * lighting, and architectural/natural landmarks when previewing Environments.
 */
export const InsideDepthWorld: React.FC<InsideDepthWorldProps> = ({
  environmentId,
  isDark,
  isSoftwareGl,
  prefersReducedMotion,
}) => {
  const prismGroupRef = useRef<THREE.Group>(null);
  const ringsGroupRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);

  // Procedural subtle floating optical depth particles (zero external files)
  const particleGeo = useMemo(() => {
    const count = 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random spread across X (-10..10), Y (0.3..4.8), Z (-16..0.5)
      const seed1 = Math.sin(i * 12.9898) * 43758.5453;
      const seed2 = Math.sin(i * 78.233) * 43758.5453;
      const seed3 = Math.sin(i * 45.164) * 43758.5453;
      const r1 = seed1 - Math.floor(seed1);
      const r2 = seed2 - Math.floor(seed2);
      const r3 = seed3 - Math.floor(seed3);

      positions[i * 3] = (r1 - 0.5) * 18;
      positions[i * 3 + 1] = 0.35 + r2 * 4.5;
      positions[i * 3 + 2] = -0.5 - r3 * 16;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  // Procedural receding subtle depth floor grid texture
  const floorGridTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 256, 256);
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(51, 65, 85, 0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, 256, 256);

      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(51, 65, 85, 0.07)';
      ctx.lineWidth = 1;
      for (let step = 64; step < 256; step += 64) {
        ctx.beginPath();
        ctx.moveTo(step, 0);
        ctx.lineTo(step, 256);
        ctx.moveTo(0, step);
        ctx.lineTo(256, step);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 22);
    return tex;
  }, [isDark]);

  useEffect(() => {
    return () => {
      particleGeo.dispose();
    };
  }, [particleGeo]);

  useEffect(() => {
    return () => {
      floorGridTex.dispose();
    };
  }, [floorGridTex]);

  useFrame((state, delta) => {
    if (prefersReducedMotion) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    if (prismGroupRef.current) {
      prismGroupRef.current.rotation.y += dt * 0.28;
      prismGroupRef.current.position.y = 1.48 + Math.sin(t * 1.1) * 0.055;
    }

    if (ringsGroupRef.current) {
      ringsGroupRef.current.rotation.z = Math.sin(t * 0.45) * 0.08;
    }

    if (particlesRef.current) {
      particlesRef.current.rotation.y = Math.sin(t * 0.08) * 0.06;
    }
  });

  // Calibrated lighting & floor tones per environment
  const palette = useMemo(() => {
    if (environmentId === 'grassland') {
      return {
        ground: isDark ? '#1a2e22' : '#8bbf7e',
        accent: '#16a34a',
        pillar: isDark ? '#274534' : '#d4ead0',
        particle: isDark ? '#86efac' : '#15803d',
      };
    }
    if (environmentId === 'mountains') {
      return {
        ground: isDark ? '#1e2636' : '#aebbd0',
        accent: '#4f46e5',
        pillar: isDark ? '#2d3952' : '#d9e2ef',
        particle: isDark ? '#a5b4fc' : '#4338ca',
      };
    }
    return {
      ground: isDark ? '#111827' : '#d9e2ec',
      accent: '#2563eb',
      pillar: isDark ? '#1f2937' : '#e2e8f0',
      particle: isDark ? '#60a5fa' : '#2563eb',
    };
  }, [environmentId, isDark]);

  return (
    <group name="InsideDepthWorld">
      {/* Ground Plane + Crisp Spatial Grid Overlay (offset +0.01 to avoid Z-fighting) */}
      <mesh position={[0, 0, -6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={!isSoftwareGl}>
        <planeGeometry args={[56, 56]} />
        <meshStandardMaterial color={palette.ground} roughness={0.88} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.015, -6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[56, 56]} />
        <meshBasicMaterial map={floorGridTex} transparent opacity={0.85} depthWrite={false} />
      </mesh>

      {/* Foreground -> Midground Spatial Depth Columns / Frames */}
      {[-4.2, 4.2].map((xPos, idx) => (
        <group key={xPos} position={[xPos, 0, -4.2]}>
          {/* Left/Right Architectural Arch Pillars */}
          <mesh position={[0, 1.8, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[0.24, 3.6, 0.24]} />
            <meshStandardMaterial color={palette.pillar} roughness={0.55} metalness={0.22} />
          </mesh>
          <mesh position={[0, 1.8, -5.2]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[0.28, 3.6, 0.28]} />
            <meshStandardMaterial color={palette.pillar} roughness={0.55} metalness={0.22} />
          </mesh>
          {/* Side Connecting Beam */}
          <mesh position={[idx === 0 ? 0.08 : -0.08, 3.45, -2.6]}>
            <boxGeometry args={[0.14, 0.14, 5.4]} />
            <meshStandardMaterial color={palette.accent} roughness={0.35} metalness={0.55} />
          </mesh>
        </group>
      ))}

      {/* Environment-Specific Depth Landmarks (Grassland groves vs Alpine peaks vs Classroom study podium) */}
      {environmentId === 'classroom' && (
        <group position={[0, 0, -7.2]}>
          {/* Front Study Pedestal & Shared Board Frame Depth Preview */}
          <mesh position={[0, 0.45, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <cylinderGeometry args={[1.05, 1.18, 0.9, 28]} />
            <meshStandardMaterial
              color={isDark ? '#1e293b' : '#f1f5f9'}
              roughness={0.5}
              metalness={0.18}
            />
          </mesh>
          <mesh position={[0, 2.25, -2.6]} castShadow={!isSoftwareGl}>
            <boxGeometry args={[5.4, 2.5, 0.12]} />
            <meshStandardMaterial
              color={isDark ? '#0f172a' : '#1e293b'}
              roughness={0.35}
              metalness={0.15}
            />
          </mesh>
          {/* Floating Interactive 3D Study Prism above Pedestal */}
          <group ref={prismGroupRef} position={[0, 1.48, 0]}>
            <mesh castShadow={!isSoftwareGl}>
              <octahedronGeometry args={[0.48, 0]} />
              <meshPhysicalMaterial
                color="#60a5fa"
                roughness={0.12}
                metalness={0.15}
                clearcoat={1}
                transparent
                opacity={0.78}
              />
            </mesh>
            <mesh rotation={[Math.PI / 4, Math.PI / 4, 0]}>
              <torusGeometry args={[0.72, 0.02, 12, 48]} />
              <meshStandardMaterial color="#93c5fd" roughness={0.2} metalness={0.8} />
            </mesh>
          </group>
        </group>
      )}

      {environmentId === 'grassland' && (
        <group>
          {/* Stylized Multi-Part Meadow Trees Framing Midground & Horizon */}
          {[
            [-5.2, -6.5, 1.1],
            [5.4, -7.2, 1.25],
            [-7.4, -11.5, 1.4],
            [7.0, -12.0, 1.35],
            [-2.8, -14.2, 1.5],
            [3.2, -13.6, 1.2],
          ].map(([x, z, sc], idx) => (
            <group key={idx} position={[x, 0, z]} scale={sc}>
              <mesh position={[0, 0.65, 0]} castShadow={!isSoftwareGl}>
                <cylinderGeometry args={[0.12, 0.18, 1.3, 10]} />
                <meshStandardMaterial color="#6b4f3a" roughness={0.9} />
              </mesh>
              <mesh position={[0, 1.55, 0]} castShadow={!isSoftwareGl}>
                <coneGeometry args={[0.82, 1.35, 12]} />
                <meshStandardMaterial color="#2f855a" roughness={0.82} />
              </mesh>
              <mesh position={[0, 2.25, 0]} castShadow={!isSoftwareGl}>
                <coneGeometry args={[0.58, 1.05, 12]} />
                <meshStandardMaterial color="#38a169" roughness={0.78} />
              </mesh>
            </group>
          ))}
          {/* Center Open-Air Study Ring */}
          <group ref={prismGroupRef} position={[0, 1.48, -7.2]}>
            <mesh>
              <icosahedronGeometry args={[0.45, 0]} />
              <meshStandardMaterial color="#22c55e" roughness={0.28} metalness={0.35} />
            </mesh>
          </group>
        </group>
      )}

      {environmentId === 'mountains' && (
        <group>
          {/* Layered Alpine Ridges on the Far Horizon */}
          {[
            [-8.5, -16.5, 4.6, 6.2, '#475569'],
            [-2.4, -18.5, 5.4, 7.8, '#334155'],
            [4.5, -17.5, 5.0, 6.8, '#475569'],
            [10.2, -16.0, 4.4, 5.9, '#64748b'],
          ].map(([x, z, r, h, col], idx) => (
            <group key={idx} position={[x as number, 0, z as number]}>
              <mesh position={[0, (h as number) / 2, 0]}>
                <coneGeometry args={[r as number, h as number, 6]} />
                <meshStandardMaterial color={col as string} roughness={0.88} flatShading />
              </mesh>
              {/* Snow Cap */}
              <mesh position={[0, (h as number) * 0.78, 0]}>
                <coneGeometry args={[(r as number) * 0.24, (h as number) * 0.25, 6]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.65} flatShading />
              </mesh>
            </group>
          ))}
          {/* High-Altitude Beacon Prism */}
          <group ref={prismGroupRef} position={[0, 1.48, -7.2]}>
            <mesh>
              <octahedronGeometry args={[0.46, 0]} />
              <meshStandardMaterial color="#818cf8" roughness={0.2} metalness={0.65} />
            </mesh>
          </group>
        </group>
      )}

      {/* Concentric Spatial Depth Rings Grounding the Center Study Space */}
      <group ref={ringsGroupRef} position={[0, 0.025, -7.2]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.6, 1.66, 64]} />
          <meshBasicMaterial color={palette.accent} transparent opacity={0.45} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.1, 3.15, 64]} />
          <meshBasicMaterial color={palette.accent} transparent opacity={0.26} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.8, 4.84, 64]} />
          <meshBasicMaterial color={palette.accent} transparent opacity={0.16} />
        </mesh>
      </group>

      {/* Subtle Floating Spatial Depth Particles */}
      <points ref={particlesRef} geometry={particleGeo}>
        <pointsMaterial
          color={palette.particle}
          size={0.055}
          transparent
          opacity={0.45}
          sizeAttenuation
        />
      </points>
    </group>
  );
};

export default InsideDepthWorld;
