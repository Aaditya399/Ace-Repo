import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import VisionGlassesModel from './VisionGlassesModel';
import InsideDepthWorld from './InsideDepthWorld';
import { ENVIRONMENT_OPTIONS } from '../data/visionLabs';
import { EnvironmentId, GlassesExperienceStage } from '../types/vision';

interface DeskSceneProps {
  isDark: boolean;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
  stage: GlassesExperienceStage;
  environmentId: EnvironmentId;
  onPutOnComplete: () => void;
  onTakeOffComplete: () => void;
  onOpticalEffectsChange: (blurPx: number, glowOpacity: number) => void;
}

/**
 * Generates a subtle warm desk grain CanvasTexture with zero external network fetches.
 */
function createDeskGrainTexture(isDark: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = isDark ? '#1a1f2b' : '#d6c3aa';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 160; i++) {
      const y = (i / 160) * 512;
      const alpha = isDark ? 0.045 : 0.055;
      ctx.strokeStyle =
        i % 3 === 0
          ? `rgba(255, 255, 255, ${alpha * 0.45})`
          : `rgba(15, 23, 42, ${alpha})`;
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + ((i % 7) - 3), 340, y - ((i % 5) - 2), 512, y);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  texture.anisotropy = Math.min(8, maxAnisotropy);
  return texture;
}

/**
 * Scene 1 + Scene 2 + Inside-Glasses Depth World
 * ----------------------------------------------
 * Choreographs:
 *   1. Calm desk view with mouse-reactive Vision One glasses
 *   2. ~3s GSAP timeline lifting glasses, turning around, opening ArmL/ArmR,
 *      gliding to the camera, emerging straight into the 3D spatial depth world
 *   3. Exact reverse animation when clicking "Take off" inside the glasses
 */
export const DeskScene: React.FC<DeskSceneProps> = ({
  isDark,
  isSoftwareGl,
  prefersReducedMotion,
  stage,
  environmentId,
  onPutOnComplete,
  onTakeOffComplete,
  onOpticalEffectsChange,
}) => {
  const { camera, gl, pointer } = useThree();

  const glassesGroupRef = useRef<THREE.Group>(null);
  const armLRef = useRef<THREE.Group>(null);
  const armRRef = useRef<THREE.Group>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const lookTargetRef = useRef(new THREE.Vector3(0, 0.05, 0.02));
  const deskGroupRef = useRef<THREE.Group>(null);
  const insideWorldRef = useRef<THREE.Group>(null);

  const onPutOnCompleteRef = useRef(onPutOnComplete);
  const onTakeOffCompleteRef = useRef(onTakeOffComplete);
  const onOpticalEffectsRef = useRef(onOpticalEffectsChange);

  useEffect(() => {
    onPutOnCompleteRef.current = onPutOnComplete;
    onTakeOffCompleteRef.current = onTakeOffComplete;
    onOpticalEffectsRef.current = onOpticalEffectsChange;
  }, [onPutOnComplete, onTakeOffComplete, onOpticalEffectsChange]);

  const deskTexture = useMemo(() => {
    const maxAniso = gl.capabilities.getMaxAnisotropy();
    return createDeskGrainTexture(isDark, maxAniso);
  }, [isDark, gl]);

  useEffect(() => {
    return () => {
      deskTexture.dispose();
    };
  }, [deskTexture]);

  const snapToPose = (pose: 'desk' | 'inside') => {
    const glasses = glassesGroupRef.current;
    const armL = armLRef.current;
    const armR = armRRef.current;
    if (!glasses || !armL || !armR) return;

    if (pose === 'desk') {
      glasses.visible = true;
      glasses.position.set(0, 0.082, 0.08);
      glasses.rotation.set(0.04, -0.14, 0);
      glasses.scale.setScalar(1.15);
      armL.rotation.y = 1.18;
      armR.rotation.y = -1.18;
      camera.position.set(0, 0.92, 1.32);
      lookTargetRef.current.set(0, 0.05, 0.02);
      camera.lookAt(lookTargetRef.current);
      if (deskGroupRef.current) deskGroupRef.current.visible = true;
      if (insideWorldRef.current) insideWorldRef.current.visible = false;
      onOpticalEffectsRef.current(0, 0);
    } else {
      glasses.visible = false;
      glasses.position.set(0, 1.02, 1.18);
      glasses.rotation.set(0, Math.PI, 0);
      glasses.scale.setScalar(1.38);
      armL.rotation.y = 0.02;
      armR.rotation.y = -0.02;
      camera.position.set(0, 1.38, 1.36);
      lookTargetRef.current.set(0, 1.35, -7.2);
      camera.lookAt(lookTargetRef.current);
      if (deskGroupRef.current) deskGroupRef.current.visible = false;
      if (insideWorldRef.current) insideWorldRef.current.visible = true;
      onOpticalEffectsRef.current(0, 0);
    }
  };

  useEffect(() => {
    snapToPose(stage === 'inside' ? 'inside' : 'desk');
    return () => {
      timelineRef.current?.kill();
      timelineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stage === 'desk') {
      timelineRef.current?.kill();
      timelineRef.current = null;
      snapToPose('desk');
      return;
    }

    if (stage === 'inside') {
      timelineRef.current?.kill();
      timelineRef.current = null;
      snapToPose('inside');
      return;
    }

    const glasses = glassesGroupRef.current;
    const armL = armLRef.current;
    const armR = armRRef.current;
    if (!glasses || !armL || !armR) return;

    if (prefersReducedMotion) {
      if (stage === 'putting-on') {
        snapToPose('inside');
        onPutOnCompleteRef.current();
      } else if (stage === 'taking-off') {
        snapToPose('desk');
        onTakeOffCompleteRef.current();
      }
      return;
    }

    timelineRef.current?.kill();

    if (deskGroupRef.current) deskGroupRef.current.visible = stage !== 'taking-off';
    if (insideWorldRef.current) insideWorldRef.current.visible = stage === 'taking-off';
    glasses.visible = stage !== 'taking-off';

    const proxy = {
      posX: 0,
      posY: 0.082,
      posZ: 0.08,
      rotX: 0.04,
      rotY: -0.14,
      scale: 1.15,
      armFold: 1.18,
      camY: 0.92,
      camZ: 1.32,
      lookY: 0.05,
      lookZ: 0.02,
      blur: 0,
      glow: 0,
      glassesVisible: 1,
      showDesk: 1,
      showInside: 0,
    };

    const syncFromProxy = () => {
      glasses.position.set(proxy.posX, proxy.posY, proxy.posZ);
      glasses.rotation.set(proxy.rotX, proxy.rotY, 0);
      glasses.scale.setScalar(proxy.scale);
      glasses.visible = proxy.glassesVisible > 0.5;
      if (deskGroupRef.current) deskGroupRef.current.visible = proxy.showDesk > 0.5;
      if (insideWorldRef.current) insideWorldRef.current.visible = proxy.showInside > 0.5;

      armL.rotation.y = proxy.armFold;
      armR.rotation.y = -proxy.armFold;

      camera.position.set(0, proxy.camY, proxy.camZ);
      lookTargetRef.current.set(0, proxy.lookY, proxy.lookZ);
      camera.lookAt(lookTargetRef.current);

      onOpticalEffectsRef.current(proxy.blur, proxy.glow);
    };

    const tl = gsap.timeline({
      paused: true,
      onUpdate: syncFromProxy,
      onComplete: () => {
        if (deskGroupRef.current) deskGroupRef.current.visible = false;
        if (insideWorldRef.current) insideWorldRef.current.visible = true;
        glasses.visible = false;
        onOpticalEffectsRef.current(0, 0);
        onPutOnCompleteRef.current();
      },
      onReverseComplete: () => {
        snapToPose('desk');
        onTakeOffCompleteRef.current();
      },
    });

    // 0.0s - 0.85s: Lift glasses off desk
    tl.to(
      proxy,
      {
        posY: 0.45,
        posZ: 0.24,
        rotX: -0.04,
        scale: 1.24,
        camY: 1.02,
        lookY: 0.48,
        lookZ: -0.8,
        duration: 0.85,
        ease: 'power2.out',
      },
      0
    );

    // 0.45s - 1.55s: Turn around & swing arms open
    tl.to(
      proxy,
      {
        rotY: Math.PI,
        rotX: 0,
        armFold: 0.02,
        duration: 1.1,
        ease: 'power2.inOut',
      },
      0.45
    );

    // 1.3s - 2.55s: Glide smoothly toward eyes while rising smoothly to spatial horizon
    tl.to(
      proxy,
      {
        posY: 1.38,
        posZ: 1.21,
        scale: 1.44,
        camY: 1.38,
        camZ: 1.36,
        lookY: 1.35,
        lookZ: -7.2,
        duration: 1.25,
        ease: 'power3.inOut',
      },
      1.3
    );

    // Optical focus blur -> sharp clarity
    tl.to(proxy, { blur: 7.5, duration: 0.42, ease: 'power1.in' }, 1.82);
    tl.to(proxy, { blur: 0, duration: 0.55, ease: 'power2.out' }, 2.24);

    // Swap physical 3D desk -> deep spatial inside-glasses world right inside the blur peak
    tl.set(proxy, { glassesVisible: 0, showDesk: 0, showInside: 1 }, 2.35);

    // Startup optical glow pulse
    tl.to(proxy, { glow: 1, duration: 0.25, ease: 'power2.out' }, 2.48);
    tl.to(proxy, { glow: 0, duration: 0.35, ease: 'power2.inOut' }, 2.73);

    timelineRef.current = tl;

    if (stage === 'putting-on') {
      tl.play(0);
    } else if (stage === 'taking-off') {
      tl.progress(1, true);
      syncFromProxy();
      tl.reverse();
    }

    return () => {
      tl.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, prefersReducedMotion]);

  // Smooth depth-driven camera parallax both at the desk and inside the glasses
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (stage === 'desk') {
      if (!prefersReducedMotion) {
        const targetCamX = pointer.x * 0.08;
        const targetCamY = 0.92 + pointer.y * 0.045;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4.5, dt);
        camera.lookAt(0, 0.05, 0.02);

        if (glassesGroupRef.current) {
          const targetRotY = -0.14 + pointer.x * 0.14;
          const targetRotX = 0.04 - pointer.y * 0.04;
          const hoverFloatY = 0.082 + Math.sin(state.clock.elapsedTime * 1.3) * 0.002;

          glassesGroupRef.current.rotation.y = THREE.MathUtils.damp(
            glassesGroupRef.current.rotation.y,
            targetRotY,
            5,
            dt
          );
          glassesGroupRef.current.rotation.x = THREE.MathUtils.damp(
            glassesGroupRef.current.rotation.x,
            targetRotX,
            5,
            dt
          );
          glassesGroupRef.current.position.y = THREE.MathUtils.damp(
            glassesGroupRef.current.position.y,
            hoverFloatY,
            5,
            dt
          );
        }
      }
    } else if (stage === 'inside' && !prefersReducedMotion) {
      // Rich parallax head-lean & depth look inside the glasses
      const targetCamX = pointer.x * 0.38;
      const targetCamY = 1.38 + pointer.y * 0.16;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4, dt);

      lookTargetRef.current.x = THREE.MathUtils.damp(
        lookTargetRef.current.x,
        pointer.x * 0.72,
        4,
        dt
      );
      lookTargetRef.current.y = THREE.MathUtils.damp(
        lookTargetRef.current.y,
        1.35 + pointer.y * 0.34,
        4,
        dt
      );
      camera.lookAt(lookTargetRef.current);
    }
  });

  const activeEnv =
    ENVIRONMENT_OPTIONS.find((e) => e.id === environmentId) || ENVIRONMENT_OPTIONS[0];

  const bgColor =
    stage === 'inside'
      ? isDark
        ? activeEnv.skyColorDark
        : activeEnv.skyColorLight
      : isDark
      ? '#0a0e16'
      : '#eaeff5';
  const matSurfaceColor = isDark ? '#141a26' : '#f4f6fa';

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fog
        attach="fog"
        args={[bgColor, stage === 'inside' ? 6.5 : 3.2, stage === 'inside' ? 24 : 8.5]}
      />

      {/* Warm/Cool Calm Studio Lighting Rig */}
      <hemisphereLight
        args={[isDark ? '#8bb4f8' : '#e0f2fe', isDark ? '#1e2430' : '#b8a994', 0.85]}
      />
      <directionalLight
        position={[3.2, 4.8, 2.8]}
        intensity={isDark ? 1.55 : 1.85}
        color="#fff4e4"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-camera-near={0.5}
        shadow-camera-far={22}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <directionalLight
        position={[-2.6, 2.2, -3.0]}
        intensity={isDark ? 0.95 : 0.65}
        color="#93c5fd"
      />

      {/* Desk Environment Group */}
      <group ref={deskGroupRef}>
        <mesh position={[0, -0.025, 0.1]} receiveShadow={!isSoftwareGl}>
          <boxGeometry args={[4.6, 0.05, 2.8]} />
          <meshStandardMaterial
            map={deskTexture}
            roughness={isDark ? 0.68 : 0.72}
            metalness={0.06}
          />
        </mesh>

        <mesh position={[0, 0.004, 0.05]} receiveShadow={!isSoftwareGl}>
          <boxGeometry args={[1.38, 0.008, 0.86]} />
          <meshStandardMaterial color={matSurfaceColor} roughness={0.9} metalness={0.02} />
        </mesh>

        <group position={[-0.95, 0, -0.05]} rotation={[0, 0.18, 0]}>
          <mesh position={[0, 0.012, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[0.38, 0.024, 0.52]} />
            <meshStandardMaterial
              color={isDark ? '#1e293b' : '#334155'}
              roughness={0.78}
              metalness={0.08}
            />
          </mesh>
          <mesh position={[0.006, 0.012, 0]} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[0.365, 0.018, 0.5]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.92} metalness={0} />
          </mesh>
          <group position={[0.24, 0.009, 0.03]} rotation={[0, -0.12, Math.PI / 2]}>
            <mesh castShadow={!isSoftwareGl}>
              <cylinderGeometry args={[0.009, 0.009, 0.28, 12]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
            </mesh>
            <mesh position={[0, 0.15, 0]}>
              <coneGeometry args={[0.009, 0.025, 12]} />
              <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.6} />
            </mesh>
          </group>
        </group>

        <group position={[0.98, 0, -0.18]}>
          <mesh position={[0, 0.08, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <cylinderGeometry args={[0.068, 0.062, 0.16, 20]} />
            <meshStandardMaterial
              color={isDark ? '#273145' : '#e2e8f0'}
              roughness={0.42}
              metalness={0.06}
            />
          </mesh>
          <mesh position={[0, 0.145, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.058, 18]} />
            <meshStandardMaterial color="#3f2718" roughness={0.18} metalness={0.05} />
          </mesh>
        </group>

        <group position={[-1.28, 0, -0.68]} rotation={[0, 0.45, 0]}>
          <mesh position={[0, 0.015, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <cylinderGeometry args={[0.14, 0.15, 0.03, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.65} />
          </mesh>
          <mesh position={[0, 0.36, 0]} rotation={[0.18, 0, -0.1]} castShadow={!isSoftwareGl}>
            <cylinderGeometry args={[0.014, 0.016, 0.72, 12]} />
            <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.75} />
          </mesh>
          <mesh position={[0.14, 0.66, 0.14]} rotation={[0.42, 0, -0.25]} castShadow={!isSoftwareGl}>
            <coneGeometry args={[0.11, 0.16, 20]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.6} />
          </mesh>
          <pointLight position={[0.18, 0.56, 0.18]} intensity={0.65} distance={2.5} color="#ffd9a8" />
        </group>
      </group>

      {/* Deep 3D World Shown Inside the Glasses (mounted during transition so focus clears onto it cleanly) */}
      {stage !== 'desk' && (
        <group ref={insideWorldRef} visible={stage === 'inside' || stage === 'taking-off'}>
          <InsideDepthWorld
            environmentId={environmentId}
            isDark={isDark}
            isSoftwareGl={isSoftwareGl}
            prefersReducedMotion={prefersReducedMotion}
          />
        </group>
      )}

      {/* Hero Placeholder Smart Glasses */}
      <group
        ref={glassesGroupRef}
        position={[0, 0.082, 0.08]}
        rotation={[0.04, -0.14, 0]}
        scale={1.15}
      >
        <VisionGlassesModel
          isSoftwareGl={isSoftwareGl}
          castShadow={!isSoftwareGl}
          defaultArmFoldAngle={1.18}
          partRefs={{
            armL: armLRef,
            armR: armRRef,
          }}
        />
      </group>
    </>
  );
};

export default DeskScene;
