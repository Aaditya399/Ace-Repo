import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BOARD_SLIDES, DEMO_CLASSMATES } from '../data/visionLabs';
import { BoardSlide, ClassroomInspection, DemoClassmate, EnvironmentId } from '../types/vision';
import SpaceSkyBackdrop from './SpaceSkyBackdrop';
import { computePerceivedVoiceLevel } from '../audio/spatialVoiceEngine';

interface ClassroomWorldProps {
  environmentId: EnvironmentId;
  isDark: boolean;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
  boardSlideIndex: number;
  prismBoosted: boolean;
  distances: Record<string, number>;
  selectedId: string | null;
  voiceActive: boolean;
  onAdvanceBoard: () => void;
  onTogglePrism: () => void;
  onInspect: (item: ClassroomInspection) => void;
}

/**
 * Generates crisp 1024x512 lesson slide CanvasTextures once for zero-lag clicks.
 */
function createBoardSlideTexture(slide: BoardSlide): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#070c1b';
    ctx.fillRect(0, 0, 1024, 512);

    ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 984, 472);

    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(54, 58, 12, 46);

    ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText(`VISION LABS · ${slide.slideNumber.toUpperCase()}`, 84, 80);

    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Click board to switch slide', 730, 80);

    ctx.font = '700 50px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(slide.title, 54, 166);

    ctx.font = '600 25px system-ui, sans-serif';
    ctx.fillStyle = '#60a5fa';
    ctx.fillText(slide.subtitle, 54, 210);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(54, 238);
    ctx.lineTo(970, 238);
    ctx.stroke();

    ctx.font = '600 27px system-ui, sans-serif';
    slide.bullets.forEach((line, idx) => {
      const y = 300 + idx * 58;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(68, y - 9, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f1f5f9';
      ctx.fillText(line, 94, y);
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Generates a lightweight WebGL Sprite texture nameplate (zero DOM portal jitter)
 * showing the classmate's name and clear "Demo character" label.
 */
function createAvatarBadgeTexture(peer: DemoClassmate): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, 512, 144);

    // Rounded plate background
    ctx.fillStyle = 'rgba(7, 11, 24, 0.88)';
    ctx.strokeStyle = peer.shirtColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(14, 14, 484, 116, 24);
    ctx.fill();
    ctx.stroke();

    // Accent dot
    ctx.fillStyle = peer.shirtColor;
    ctx.beginPath();
    ctx.arc(58, 56, 12, 0, Math.PI * 2);
    ctx.fill();

    // Name
    ctx.font = '700 36px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(peer.name, 86, 68);

    // Honest "Demo character" label
    ctx.font = '600 24px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText(peer.badge.toUpperCase(), 86, 108);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface ClassmateAvatarProps {
  peer: DemoClassmate;
  distanceMeters: number;
  isSelected: boolean;
  voiceActive: boolean;
  prefersReducedMotion: boolean;
  isSoftwareGl: boolean;
  onSelect: (peer: DemoClassmate) => void;
}

const ClassmateAvatar: React.FC<ClassmateAvatarProps> = ({
  peer,
  distanceMeters,
  isSelected,
  voiceActive,
  prefersReducedMotion,
  isSoftwareGl,
  onSelect,
}) => {
  const avatarRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const voiceRingRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const badgeTexture = useMemo(() => createAvatarBadgeTexture(peer), [peer]);

  useEffect(() => {
    return () => {
      badgeTexture.dispose();
    };
  }, [badgeTexture]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const phaseOffset = useMemo(
    () => (peer.position[0] * 1.7 + peer.position[2] * 0.9) % (Math.PI * 2),
    [peer.position]
  );

  const loudness = computePerceivedVoiceLevel(distanceMeters);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const group = avatarRef.current;
    const head = headRef.current;
    if (!group || !head) return;

    const camPos = state.camera.position;
    const dx = camPos.x - peer.position[0];
    const dz = camPos.z - peer.position[2];
    const targetYaw = Math.atan2(dx, dz);

    const influence = THREE.MathUtils.clamp(1 - (distanceMeters - 1.5) / 6.0, 0.3, 1);
    const defaultYaw = Math.atan2(-peer.position[0], 1 - peer.position[2]);
    const desiredYaw = THREE.MathUtils.lerp(defaultYaw, targetYaw, influence);

    let diff = desiredYaw - group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    group.rotation.y += diff * Math.min(1, dt * 3.5);

    const t = state.clock.elapsedTime + phaseOffset;
    if (!prefersReducedMotion) {
      head.position.y = 1.5 + Math.sin(t * 1.9) * 0.018;
    } else {
      head.position.y = 1.5;
    }

    if (voiceRingRef.current) {
      if (voiceActive && !prefersReducedMotion) {
        const pulse = 1 + Math.max(0, Math.sin(t * 3.2)) * (0.12 + loudness * 0.25);
        voiceRingRef.current.scale.set(pulse, pulse, 1);
      } else {
        voiceRingRef.current.scale.set(1, 1, 1);
      }
    }
  });

  return (
    <group
      ref={avatarRef}
      position={peer.position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(peer);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Crisp Floor Presence + Voice Loudness Ring */}
      <mesh ref={voiceRingRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, isSelected || hovered ? 0.58 : 0.53, 36]} />
        <meshBasicMaterial
          color={peer.shirtColor}
          transparent
          opacity={isSelected || hovered ? 0.95 : voiceActive ? 0.45 + loudness * 0.5 : 0.68}
        />
      </mesh>

      {/* Subtle Grounded Base */}
      <mesh position={[0, 0.34, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
        <cylinderGeometry args={[0.18, 0.25, 0.68, 18]} />
        <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.18} />
      </mesh>

      {/* Luminous Colored Torso Jacket (bright rim visibility against cosmic backdrop) */}
      <mesh position={[0, 0.96, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
        <capsuleGeometry args={[0.22, 0.36, 10, 20]} />
        <meshStandardMaterial
          color={peer.shirtColor}
          roughness={0.44}
          metalness={0.14}
          emissive={peer.shirtColor}
          emissiveIntensity={hovered || isSelected ? 0.42 : 0.16}
        />
      </mesh>

      {/* Bright Collar Trim */}
      <mesh position={[0, 1.25, 0]}>
        <torusGeometry args={[0.15, 0.028, 10, 24]} />
        <meshStandardMaterial
          color="#f8fafc"
          roughness={0.25}
          metalness={0.4}
          emissive="#93c5fd"
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Floating Head + Bright Mini Vision Labs Glasses */}
      <group ref={headRef} position={[0, 1.5, 0]}>
        <mesh castShadow={!isSoftwareGl}>
          <sphereGeometry args={[0.195, 22, 22]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.14} />
        </mesh>

        <mesh position={[0, 0.02, 0.175]}>
          <boxGeometry args={[0.32, 0.078, 0.05]} />
          <meshStandardMaterial color="#0f172a" roughness={0.25} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.02, 0.204]}>
          <boxGeometry args={[0.28, 0.052, 0.012]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={0.55}
            roughness={0.15}
          />
        </mesh>
      </group>

      {/* High-FPS Native WebGL Sprite Nameplate */}
      <sprite position={[0, 2.08, 0]} scale={[1.45, 0.41, 1]}>
        <spriteMaterial map={badgeTexture} transparent depthTest={false} />
      </sprite>
    </group>
  );
};

/**
 * Interactive 3D Classroom + Orbital Space + Environments (Stages 5 & 6)
 * ----------------------------------------------------------------------
 * Native Three.js sprite nameplates, luminous materials, zero slow DOM portals,
 * Space Observatory default horizon, and click-gated voice pulse visualization.
 */
export const ClassroomWorld: React.FC<ClassroomWorldProps> = ({
  environmentId,
  isDark,
  isSoftwareGl,
  prefersReducedMotion,
  boardSlideIndex,
  prismBoosted,
  distances,
  selectedId,
  voiceActive,
  onAdvanceBoard,
  onTogglePrism,
  onInspect,
}) => {
  const prismGroupRef = useRef<THREE.Group>(null);
  const [hoveredObject, setHoveredObject] = useState<'board' | 'prism' | 'notebook' | null>(null);

  const slideTextures = useMemo(() => {
    return BOARD_SLIDES.map((slide) => createBoardSlideTexture(slide));
  }, []);

  useEffect(() => {
    return () => {
      slideTextures.forEach((tex) => tex.dispose());
    };
  }, [slideTextures]);

  const floorGridTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 256, 256);
      ctx.strokeStyle =
        environmentId === 'space'
          ? 'rgba(96, 165, 250, 0.36)'
          : isDark
          ? 'rgba(148, 163, 184, 0.25)'
          : 'rgba(51, 65, 85, 0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, 256, 256);

      ctx.strokeStyle =
        environmentId === 'space'
          ? 'rgba(96, 165, 250, 0.14)'
          : isDark
          ? 'rgba(148, 163, 184, 0.08)'
          : 'rgba(51, 65, 85, 0.07)';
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
    tex.repeat.set(environmentId === 'space' ? 14 : 24, environmentId === 'space' ? 14 : 24);
    return tex;
  }, [isDark, environmentId]);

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
      const spinSpeed = prismBoosted ? 1.5 : 0.4;
      prismGroupRef.current.rotation.y += dt * spinSpeed;
      prismGroupRef.current.position.y = 1.34 + Math.sin(t * 1.4) * 0.045;
    }
  });

  const palette = useMemo(() => {
    if (environmentId === 'space') {
      return {
        ground: isDark ? '#0b1226' : '#cbd5e1',
        accent: '#38bdf8',
      };
    }
    if (environmentId === 'grassland') {
      return {
        ground: isDark ? '#1e3a28' : '#76b06b',
        accent: '#22c55e',
      };
    }
    if (environmentId === 'mountains') {
      return {
        ground: isDark ? '#1e293b' : '#9aa9bf',
        accent: '#818cf8',
      };
    }
    return {
      ground: isDark ? '#162033' : '#dce3ec',
      accent: '#3b82f6',
    };
  }, [environmentId, isDark]);

  const activeSlideTex = slideTextures[boardSlideIndex % slideTextures.length];

  return (
    <group name="ClassroomWorld">
      {/* Space Sky Behind Space Observatory & Open Horizon */}
      {(environmentId === 'space' || isDark) && (
        <SpaceSkyBackdrop
          prefersReducedMotion={prefersReducedMotion}
          isDark={isDark}
          intense={environmentId === 'space'}
        />
      )}

      {/* Ground Platform: Floating Orbital Deck in Space vs Wide Ground in Other Modes */}
      {environmentId === 'space' ? (
        <group position={[0, 0, -0.8]}>
          {/* Main Orbital Glass/Slate Platform so Stars Shine Below and Beyond */}
          <mesh position={[0, -0.08, 0]} receiveShadow={!isSoftwareGl}>
            <cylinderGeometry args={[7.2, 7.6, 0.16, 64]} />
            <meshStandardMaterial
              color={palette.ground}
              roughness={0.48}
              metalness={0.42}
              transparent
              opacity={0.9}
            />
          </mesh>
          <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[7.15, 64]} />
            <meshBasicMaterial map={floorGridTex} transparent opacity={0.85} depthWrite={false} />
          </mesh>
          {/* Luminous Orbital Perimeter Halo */}
          <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[7.05, 7.22, 72]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.75} />
          </mesh>
        </group>
      ) : (
        <>
          <mesh position={[0, 0, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={!isSoftwareGl}>
            <planeGeometry args={[68, 68]} />
            <meshStandardMaterial color={palette.ground} roughness={0.86} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.012, -2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[68, 68]} />
            <meshBasicMaterial map={floorGridTex} transparent opacity={0.82} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.016, -0.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[5.55, 5.65, 72]} />
            <meshBasicMaterial color={palette.accent} transparent opacity={0.45} />
          </mesh>
        </>
      )}

      {/* ==================== SHARED INTERACTIVE CLASSROOM OBJECTS ==================== */}

      {/* 1. Luminous Shared Front Board (z = -5.6) */}
      <group
        position={[0, 2.15, -5.6]}
        onClick={(e) => {
          e.stopPropagation();
          onAdvanceBoard();
          const nextSlide = BOARD_SLIDES[(boardSlideIndex + 1) % BOARD_SLIDES.length];
          onInspect({
            kind: 'object',
            id: 'board',
            title: `Shared Board · ${nextSlide.slideNumber}`,
            subtitle: nextSlide.title,
            detail: nextSlide.bullets.join(' · '),
            status: 'Working now',
          });
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredObject('board');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoveredObject(null);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh castShadow={!isSoftwareGl}>
          <boxGeometry args={[5.6, 2.8, 0.14]} />
          <meshStandardMaterial
            color={hoveredObject === 'board' || selectedId === 'board' ? '#3b82f6' : '#334155'}
            roughness={0.32}
            metalness={0.72}
            emissive="#1d4ed8"
            emissiveIntensity={hoveredObject === 'board' ? 0.35 : 0.14}
          />
        </mesh>

        {/* Crisp Dynamic Lesson Canvas Texture Surface */}
        <mesh position={[0, 0, 0.078]}>
          <planeGeometry args={[5.34, 2.54]} />
          <meshBasicMaterial map={activeSlideTex} />
        </mesh>

        {/* Illuminated Frame Header Strip */}
        <mesh position={[0, 1.44, 0.06]}>
          <boxGeometry args={[5.6, 0.05, 0.1]} />
          <meshStandardMaterial
            color="#60a5fa"
            emissive="#3b82f6"
            emissiveIntensity={0.85}
          />
        </mesh>

        {[-2.15, 2.15].map((xLeg) => (
          <mesh key={xLeg} position={[xLeg, -1.48, 0]} castShadow={!isSoftwareGl}>
            <cylinderGeometry args={[0.06, 0.07, 1.38, 14]} />
            <meshStandardMaterial color="#64748b" roughness={0.35} metalness={0.75} />
          </mesh>
        ))}
      </group>

      {/* 2. Interactive Center Study Pedestal & Luminous Spatial Prism (z = -2.5) */}
      <group
        position={[0, 0, -2.5]}
        onClick={(e) => {
          e.stopPropagation();
          onTogglePrism();
          onInspect({
            kind: 'object',
            id: 'prism',
            title: 'Spatial Study Prism',
            subtitle: !prismBoosted ? 'High-focus orbital mode enabled' : 'Calm idle mode',
            detail:
              'Demonstrates clicking live 3D learning objects inside the classroom. Shared synced whiteboard & model annotations arrive with multiplayer servers.',
            status: 'Working now',
          });
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredObject('prism');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoveredObject(null);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 0.42, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
          <cylinderGeometry args={[0.7, 0.8, 0.84, 28]} />
          <meshStandardMaterial
            color={isDark ? '#27354d' : '#f1f5f9'}
            roughness={0.38}
            metalness={0.28}
          />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 0.04, 28]} />
          <meshStandardMaterial
            color={palette.accent}
            emissive={palette.accent}
            emissiveIntensity={0.45}
            roughness={0.25}
            metalness={0.6}
          />
        </mesh>

        <group ref={prismGroupRef} position={[0, 1.34, 0]}>
          <mesh castShadow={!isSoftwareGl}>
            <octahedronGeometry args={[0.34, 0]} />
            <meshPhysicalMaterial
              color={prismBoosted ? '#38bdf8' : '#60a5fa'}
              roughness={0.08}
              metalness={0.22}
              clearcoat={1}
              transparent
              opacity={0.9}
              emissive="#2563eb"
              emissiveIntensity={hoveredObject === 'prism' || prismBoosted ? 0.65 : 0.35}
            />
          </mesh>
          <mesh rotation={[Math.PI / 4, Math.PI / 5, 0]}>
            <torusGeometry args={[0.5, 0.022, 12, 42]} />
            <meshStandardMaterial
              color="#bae6fd"
              emissive="#38bdf8"
              emissiveIntensity={0.45}
              roughness={0.2}
              metalness={0.85}
            />
          </mesh>
        </group>
      </group>

      {/* 3. Left Study Desk + Glowing Interactive Study Tablet */}
      <group position={[-3.3, 0, 0.2]} rotation={[0, 0.22, 0]}>
        <mesh position={[0, 0.74, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
          <boxGeometry args={[1.6, 0.06, 0.85]} />
          <meshStandardMaterial color={isDark ? '#334155' : '#cbd5e1'} roughness={0.48} metalness={0.25} />
        </mesh>
        {[
          [-0.7, -0.35],
          [0.7, -0.35],
          [-0.7, 0.35],
          [0.7, 0.35],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.36, lz]} castShadow={!isSoftwareGl}>
            <cylinderGeometry args={[0.028, 0.028, 0.72, 10]} />
            <meshStandardMaterial color="#64748b" roughness={0.35} metalness={0.75} />
          </mesh>
        ))}

        <group
          position={[0.12, 0.795, 0.04]}
          rotation={[0, -0.15, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onInspect({
              kind: 'object',
              id: 'notebook',
              title: 'Lernex Study Notes Tablet',
              subtitle: 'Linked study progress foundation',
              detail:
                'Lernex (built by Aaditya Acharya) tracks real study topics and transcripts. Vision Labs explores bringing those structured study milestones into a shared 3D room.',
              status: 'Working now',
            });
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredObject('notebook');
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHoveredObject(null);
            document.body.style.cursor = 'auto';
          }}
        >
          <mesh castShadow={!isSoftwareGl}>
            <boxGeometry args={[0.45, 0.028, 0.32]} />
            <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.65} />
          </mesh>
          <mesh position={[0, 0.016, 0]}>
            <boxGeometry args={[0.39, 0.005, 0.27]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={hoveredObject === 'notebook' || selectedId === 'notebook' ? 0.95 : 0.55}
            />
          </mesh>
        </group>
      </group>

      {/* 4. Right Study Desk */}
      <group position={[3.3, 0, -0.6]} rotation={[0, -0.24, 0]}>
        <mesh position={[0, 0.74, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
          <boxGeometry args={[1.6, 0.06, 0.85]} />
          <meshStandardMaterial color={isDark ? '#334155' : '#cbd5e1'} roughness={0.48} metalness={0.25} />
        </mesh>
        {[
          [-0.7, -0.35],
          [0.7, -0.35],
          [-0.7, 0.35],
          [0.7, 0.35],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.36, lz]} castShadow={!isSoftwareGl}>
            <cylinderGeometry args={[0.028, 0.028, 0.72, 10]} />
            <meshStandardMaterial color="#64748b" roughness={0.35} metalness={0.75} />
          </mesh>
        ))}
      </group>

      {/* ==================== 3 DEMO CLASSMATE AVATARS ==================== */}
      {DEMO_CLASSMATES.map((peer) => (
        <ClassmateAvatar
          key={peer.id}
          peer={peer}
          distanceMeters={distances[peer.id] ?? 4.0}
          isSelected={selectedId === peer.id}
          voiceActive={voiceActive}
          prefersReducedMotion={prefersReducedMotion}
          isSoftwareGl={isSoftwareGl}
          onSelect={(clickedPeer) =>
            onInspect({
              kind: 'peer',
              id: clickedPeer.id,
              title: clickedPeer.name,
              subtitle: `${clickedPeer.badge} · ${(distances[clickedPeer.id] ?? 0).toFixed(1)} m away`,
              detail: `${clickedPeer.roleLabel}. ${clickedPeer.topic}`,
              status: 'Working now',
            })
          }
        />
      ))}

      {/* ==================== ENVIRONMENT-SPECIFIC LANDMARKS ==================== */}
      {environmentId === 'classroom' && (
        <group name="EnvironmentClassroom">
          {[-6.4, 6.4].map((xWall) => (
            <group key={xWall} position={[xWall, 0, -0.8]}>
              <mesh position={[0, 0.65, 0]} receiveShadow={!isSoftwareGl}>
                <boxGeometry args={[0.24, 1.3, 12.6]} />
                <meshStandardMaterial
                  color={isDark ? '#273449' : '#e2e8f0'}
                  roughness={0.72}
                />
              </mesh>
              <mesh position={[0, 3.6, 0]}>
                <boxGeometry args={[0.28, 0.6, 12.6]} />
                <meshStandardMaterial color={isDark ? '#1e293b' : '#cbd5e1'} roughness={0.55} />
              </mesh>
              {[-5.5, -1.8, 1.8, 5.5].map((zPillar) => (
                <mesh key={zPillar} position={[0, 2.2, zPillar]} castShadow={!isSoftwareGl}>
                  <boxGeometry args={[0.22, 3.1, 0.22]} />
                  <meshStandardMaterial color={isDark ? '#475569' : '#94a3b8'} roughness={0.42} />
                </mesh>
              ))}
            </group>
          ))}
          {[-4.2, -1.2, 1.8].map((zBeam) => (
            <mesh key={zBeam} position={[0, 3.85, zBeam]}>
              <boxGeometry args={[12.8, 0.14, 0.22]} />
              <meshStandardMaterial color={isDark ? '#273449' : '#cbd5e1'} roughness={0.55} />
            </mesh>
          ))}
        </group>
      )}

      {environmentId === 'grassland' && (
        <group name="EnvironmentGrassland">
          {[
            [-7.2, -6.5, 1.15],
            [7.4, -7.2, 1.3],
            [-9.5, -12.0, 1.5],
            [9.2, -11.5, 1.4],
            [-4.2, -15.5, 1.6],
            [4.8, -14.8, 1.35],
            [-8.4, 2.5, 1.1],
            [8.2, 2.2, 1.2],
          ].map(([x, z, sc], idx) => (
            <group key={idx} position={[x, 0, z]} scale={sc}>
              <mesh position={[0, 0.7, 0]} castShadow={!isSoftwareGl}>
                <cylinderGeometry args={[0.14, 0.2, 1.4, 10]} />
                <meshStandardMaterial color="#6b4f3a" roughness={0.92} />
              </mesh>
              <mesh position={[0, 1.65, 0]} castShadow={!isSoftwareGl}>
                <coneGeometry args={[0.88, 1.45, 12]} />
                <meshStandardMaterial color="#2f855a" roughness={0.82} />
              </mesh>
              <mesh position={[0, 2.4, 0]} castShadow={!isSoftwareGl}>
                <coneGeometry args={[0.62, 1.1, 12]} />
                <meshStandardMaterial color="#38a169" roughness={0.78} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {environmentId === 'mountains' && (
        <group name="EnvironmentMountains">
          {[
            [-11.5, -16.5, 5.2, 7.4, '#475569'],
            [-4.2, -20.5, 6.4, 9.2, '#334155'],
            [4.8, -19.5, 6.0, 8.6, '#475569'],
            [12.2, -16.0, 5.4, 7.2, '#64748b'],
            [-14.5, -5.5, 4.6, 5.8, '#475569'],
            [14.5, -4.5, 4.8, 6.0, '#475569'],
          ].map(([x, z, r, h, col], idx) => (
            <group key={idx} position={[x as number, 0, z as number]}>
              <mesh position={[0, (h as number) / 2, 0]}>
                <coneGeometry args={[r as number, h as number, 6]} />
                <meshStandardMaterial color={col as string} roughness={0.88} flatShading />
              </mesh>
              <mesh position={[0, (h as number) * 0.78, 0]}>
                <coneGeometry args={[(r as number) * 0.24, (h as number) * 0.25, 6]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.6} flatShading />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
};

export default ClassroomWorld;
