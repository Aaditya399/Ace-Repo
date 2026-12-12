import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import VisionGlassesModel from './VisionGlassesModel';
import SpaceBedroomDesk from './SpaceBedroomDesk';
import ClassroomWorld from './ClassroomWorld';
import { SpatialVoiceEngine } from '../audio/spatialVoiceEngine';
import { DEMO_CLASSMATES, ENVIRONMENT_OPTIONS } from '../data/visionLabs';
import { ClassroomInspection, EnvironmentId, GlassesExperienceStage } from '../types/vision';

interface DeskSceneProps {
  isDark: boolean;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
  stage: GlassesExperienceStage;
  environmentId: EnvironmentId;
  boardSlideIndex: number;
  prismBoosted: boolean;
  distances: Record<string, number>;
  selectedId: string | null;
  voiceActive: boolean;
  voiceEngineRef: React.RefObject<SpatialVoiceEngine | null>;
  canvasWrapperRef: React.RefObject<HTMLDivElement | null>;
  glowOverlayRef: React.RefObject<HTMLDivElement | null>;
  resetSignal: number;
  onAdvanceBoard: () => void;
  onTogglePrism: () => void;
  onInspect: (item: ClassroomInspection) => void;
  onPickUpGlasses: () => void;
  onDistancesUpdate: (next: Record<string, number>) => void;
  onPutOnComplete: () => void;
  onTakeOffComplete: () => void;
}

const DESK_GLASSES_POS = new THREE.Vector3(-0.31, 0.088, 0.34);
const DESK_GLASSES_ROT = new THREE.Euler(0.02, -0.44, 0);
const DESK_GLASSES_SCALE = 1.16;

const DESK_CAM_START = new THREE.Vector3(-0.24, 0.44, 1.24);
const DESK_YAW_START = -0.18;
const DESK_PITCH_START = -0.1;

const START_PLAYER_POS = new THREE.Vector3(0, 1.56, 3.4);
const START_YAW = 0;
const START_PITCH = -0.025;

function computeAllDistances(pos: THREE.Vector3): Record<string, number> {
  const result: Record<string, number> = {};
  for (let i = 0; i < DEMO_CLASSMATES.length; i++) {
    const peer = DEMO_CLASSMATES[i];
    const dx = pos.x - peer.position[0];
    const dz = pos.z - peer.position[2];
    result[peer.id] = Math.hypot(dx, dz);
  }
  return result;
}

/**
 * Scene 1 (Explorable 3D Space Bedroom Desk) + Scene 2 (Pick Up & Wear Glasses)
 * + Scene 3 (Walkable Space Classroom & Audio Distance)
 */
export const DeskScene: React.FC<DeskSceneProps> = ({
  isDark,
  isSoftwareGl,
  prefersReducedMotion,
  stage,
  environmentId,
  boardSlideIndex,
  prismBoosted,
  distances,
  selectedId,
  voiceActive,
  voiceEngineRef,
  canvasWrapperRef,
  glowOverlayRef,
  resetSignal,
  onAdvanceBoard,
  onTogglePrism,
  onInspect,
  onPickUpGlasses,
  onDistancesUpdate,
  onPutOnComplete,
  onTakeOffComplete,
}) => {
  const { camera, gl, pointer } = useThree();

  const glassesGroupRef = useRef<THREE.Group>(null);
  const armLRef = useRef<THREE.Group>(null);
  const armRRef = useRef<THREE.Group>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const deskGroupRef = useRef<THREE.Group>(null);
  const insideWorldRef = useRef<THREE.Group>(null);
  const lookTargetRef = useRef(new THREE.Vector3(0, 0.08, 0.04));

  // Scene 1 explorable camera rig
  const deskCamPosRef = useRef(DESK_CAM_START.clone());
  const deskAnglesRef = useRef({ yaw: DESK_YAW_START, pitch: DESK_PITCH_START });

  // Inside-glasses first-person player pose
  const playerPosRef = useRef(START_PLAYER_POS.clone());
  const yawRef = useRef(START_YAW);
  const pitchRef = useRef(START_PITCH);

  const keysPressedRef = useRef<Set<string>>(new Set());
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const lastDistancePushRef = useRef(0);

  const forwardVecRef = useRef(new THREE.Vector3());
  const rightVecRef = useRef(new THREE.Vector3());

  const onPutOnCompleteRef = useRef(onPutOnComplete);
  const onTakeOffCompleteRef = useRef(onTakeOffComplete);
  const onDistancesUpdateRef = useRef(onDistancesUpdate);

  useEffect(() => {
    onPutOnCompleteRef.current = onPutOnComplete;
    onTakeOffCompleteRef.current = onTakeOffComplete;
    onDistancesUpdateRef.current = onDistancesUpdate;
  }, [onPutOnComplete, onTakeOffComplete, onDistancesUpdate]);

  const applyOpticalDomEffects = (blurPx: number, glowOpacity: number) => {
    const wrapper = canvasWrapperRef.current;
    if (wrapper) {
      if (!prefersReducedMotion && !isSoftwareGl && blurPx > 0.08) {
        wrapper.style.filter = `blur(${blurPx.toFixed(1)}px)`;
      } else if (wrapper.style.filter) {
        wrapper.style.filter = '';
      }
    }
    const glow = glowOverlayRef.current;
    if (glow) {
      glow.style.opacity = glowOpacity > 0.01 ? glowOpacity.toFixed(3) : '0';
    }
  };

  // Reset camera pose on demand (Classroom Reset OR Scene 1 Desk Reset)
  useEffect(() => {
    if (resetSignal === 0) return;
    if (stage === 'desk') {
      deskCamPosRef.current.copy(DESK_CAM_START);
      deskAnglesRef.current = { yaw: DESK_YAW_START, pitch: DESK_PITCH_START };
    } else if (stage === 'inside') {
      playerPosRef.current.copy(START_PLAYER_POS);
      yawRef.current = START_YAW;
      pitchRef.current = START_PITCH;
      onDistancesUpdateRef.current(computeAllDistances(playerPosRef.current));
    }
  }, [resetSignal, stage]);

  // Keyboard exploration listener (both Scene 1 desk lean/look & Scene 3 classroom walk)
  useEffect(() => {
    if (stage !== 'inside' && stage !== 'desk') {
      keysPressedRef.current.clear();
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'r') {
        if (stage === 'desk') {
          deskCamPosRef.current.copy(DESK_CAM_START);
          deskAnglesRef.current = { yaw: DESK_YAW_START, pitch: DESK_PITCH_START };
        } else {
          playerPosRef.current.copy(START_PLAYER_POS);
          yawRef.current = START_YAW;
          pitchRef.current = START_PITCH;
          onDistancesUpdateRef.current(computeAllDistances(playerPosRef.current));
        }
        return;
      }

      if (
        key === 'w' ||
        key === 'a' ||
        key === 's' ||
        key === 'd' ||
        key === 'q' ||
        key === 'e' ||
        key === 'arrowup' ||
        key === 'arrowdown' ||
        key === 'arrowleft' ||
        key === 'arrowright'
      ) {
        keysPressedRef.current.add(key);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };

    const handleBlur = () => {
      keysPressedRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [stage]);

  // Canvas pointer-drag look & wheel zoom (active in BOTH Scene 1 Desk & Scene 3 Classroom)
  useEffect(() => {
    if (stage !== 'inside' && stage !== 'desk') {
      isDraggingRef.current = false;
      return;
    }

    const dom = gl.domElement;

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isDraggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      if (stage === 'desk') {
        deskAnglesRef.current.yaw = THREE.MathUtils.clamp(
          deskAnglesRef.current.yaw - dx * 0.0038,
          -0.95,
          0.75
        );
        deskAnglesRef.current.pitch = THREE.MathUtils.clamp(
          deskAnglesRef.current.pitch - dy * 0.0032,
          -0.48,
          0.42
        );
      } else {
        yawRef.current -= dx * 0.0042;
        pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - dy * 0.0036, -0.58, 0.52);
      }
    };

    const handlePointerUp = () => {
      isDraggingRef.current = false;
    };

    const handleWheel = (e: WheelEvent) => {
      if (stage !== 'desk') return;
      e.preventDefault();
      deskCamPosRef.current.z = THREE.MathUtils.clamp(
        deskCamPosRef.current.z + e.deltaY * 0.0008,
        0.72,
        1.55
      );
    };

    dom.addEventListener('pointerdown', handlePointerDown);
    dom.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('wheel', handleWheel);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [stage, gl]);

  const snapToPose = (pose: 'desk' | 'inside') => {
    const glasses = glassesGroupRef.current;
    const armL = armLRef.current;
    const armR = armRRef.current;
    if (!glasses || !armL || !armR) return;

    camera.rotation.order = 'YXZ';

    if (pose === 'desk') {
      glasses.visible = true;
      glasses.position.copy(DESK_GLASSES_POS);
      glasses.rotation.copy(DESK_GLASSES_ROT);
      glasses.scale.setScalar(DESK_GLASSES_SCALE);
      armL.rotation.y = 0.38;
      armR.rotation.y = -0.38;

      deskCamPosRef.current.copy(DESK_CAM_START);
      deskAnglesRef.current = { yaw: DESK_YAW_START, pitch: DESK_PITCH_START };
      camera.position.copy(DESK_CAM_START);
      camera.rotation.set(DESK_PITCH_START, DESK_YAW_START, 0);

      if (deskGroupRef.current) deskGroupRef.current.visible = true;
      if (insideWorldRef.current) insideWorldRef.current.visible = false;
      applyOpticalDomEffects(0, 0);
    } else {
      glasses.visible = false;
      glasses.position.set(0, 1.56, 3.21);
      glasses.rotation.set(0, Math.PI, 0);
      glasses.scale.setScalar(1.45);
      armL.rotation.y = 0.02;
      armR.rotation.y = -0.02;

      playerPosRef.current.copy(START_PLAYER_POS);
      yawRef.current = START_YAW;
      pitchRef.current = START_PITCH;
      camera.position.copy(playerPosRef.current);
      camera.rotation.set(pitchRef.current, yawRef.current, 0);

      if (deskGroupRef.current) deskGroupRef.current.visible = false;
      if (insideWorldRef.current) insideWorldRef.current.visible = true;
      onDistancesUpdateRef.current(computeAllDistances(playerPosRef.current));
      applyOpticalDomEffects(0, 0);
    }
  };

  useEffect(() => {
    snapToPose(stage === 'inside' ? 'inside' : 'desk');
    return () => {
      timelineRef.current?.kill();
      timelineRef.current = null;
      applyOpticalDomEffects(0, 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // GSAP Pick Up & Wear Glasses Animation (and smooth reverse)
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
      if (deskGroupRef.current) deskGroupRef.current.visible = false;
      if (insideWorldRef.current) insideWorldRef.current.visible = true;
      if (glassesGroupRef.current) glassesGroupRef.current.visible = false;
      camera.rotation.order = 'YXZ';
      camera.position.copy(playerPosRef.current);
      camera.rotation.set(pitchRef.current, yawRef.current, 0);
      onDistancesUpdateRef.current(computeAllDistances(playerPosRef.current));
      applyOpticalDomEffects(0, 0);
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

    if (stage === 'putting-on') {
      if (deskGroupRef.current) deskGroupRef.current.visible = true;
      if (insideWorldRef.current) insideWorldRef.current.visible = false;
      glasses.visible = true;

      playerPosRef.current.copy(START_PLAYER_POS);
      yawRef.current = START_YAW;
      pitchRef.current = START_PITCH;

      const startCam = camera.position.clone();
      const startForward = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
      const startLook = startCam.clone().addScaledVector(startForward, 2.5);

      const proxy = {
        posX: DESK_GLASSES_POS.x,
        posY: DESK_GLASSES_POS.y,
        posZ: DESK_GLASSES_POS.z,
        rotX: DESK_GLASSES_ROT.x,
        rotY: DESK_GLASSES_ROT.y,
        scale: DESK_GLASSES_SCALE,
        armFold: 0.38,
        camX: startCam.x,
        camY: startCam.y,
        camZ: startCam.z,
        lookX: startLook.x,
        lookY: startLook.y,
        lookZ: startLook.z,
        blur: 0,
        glow: 0,
        glassesVisible: 1,
        showDesk: 1,
        showInside: 0,
      };

      const syncPutOn = () => {
        glasses.position.set(proxy.posX, proxy.posY, proxy.posZ);
        glasses.rotation.set(proxy.rotX, proxy.rotY, 0);
        glasses.scale.setScalar(proxy.scale);
        glasses.visible = proxy.glassesVisible > 0.5;
        if (deskGroupRef.current) deskGroupRef.current.visible = proxy.showDesk > 0.5;
        if (insideWorldRef.current) insideWorldRef.current.visible = proxy.showInside > 0.5;

        armL.rotation.y = proxy.armFold;
        armR.rotation.y = -proxy.armFold;

        camera.position.set(proxy.camX, proxy.camY, proxy.camZ);
        lookTargetRef.current.set(proxy.lookX, proxy.lookY, proxy.lookZ);
        camera.lookAt(lookTargetRef.current);

        applyOpticalDomEffects(proxy.blur, proxy.glow);
      };

      const tl = gsap.timeline({
        onUpdate: syncPutOn,
        onComplete: () => {
          snapToPose('inside');
          onPutOnCompleteRef.current();
        },
      });

      // 0.0s - 0.75s: Pick glasses up from the left oak desk & center gaze onto them
      tl.to(
        proxy,
        {
          posX: 0,
          posY: 0.44,
          posZ: 0.48,
          rotX: 0,
          scale: 1.32,
          camX: 0,
          camY: 0.72,
          camZ: 1.12,
          lookX: 0,
          lookY: 0.45,
          lookZ: 0.1,
          duration: 0.75,
          ease: 'power2.out',
        },
        0
      );

      // 0.35s - 1.35s: Turn glasses around & swing ArmL / ArmR open
      tl.to(
        proxy,
        {
          rotY: Math.PI,
          armFold: 0.02,
          duration: 1.0,
          ease: 'power2.inOut',
        },
        0.35
      );

      // 1.12s - 2.32s: Slide glasses smoothly onto eyes as Space Classroom fades into focus
      tl.to(
        proxy,
        {
          posX: 0,
          posY: 1.54,
          posZ: 3.21,
          scale: 1.48,
          camX: START_PLAYER_POS.x,
          camY: START_PLAYER_POS.y,
          camZ: START_PLAYER_POS.z,
          lookX: 0,
          lookY: 1.34,
          lookZ: -5.6,
          duration: 1.2,
          ease: 'power3.inOut',
        },
        1.12
      );

      tl.to(proxy, { blur: 6.5, duration: 0.38, ease: 'power1.in' }, 1.65);
      tl.set(proxy, { glassesVisible: 0, showDesk: 0, showInside: 1 }, 2.05);
      tl.to(proxy, { blur: 0, duration: 0.45, ease: 'power2.out' }, 2.05);

      tl.to(proxy, { glow: 1, duration: 0.22, ease: 'power2.out' }, 2.25);
      tl.to(proxy, { glow: 0, duration: 0.32, ease: 'power2.inOut' }, 2.47);

      timelineRef.current = tl;
      return () => {
        tl.kill();
      };
    }

    if (stage === 'taking-off') {
      const startCam = camera.position.clone();
      const forward = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
      const startLook = startCam.clone().addScaledVector(forward, 4.0);

      if (deskGroupRef.current) deskGroupRef.current.visible = false;
      if (insideWorldRef.current) insideWorldRef.current.visible = true;
      glasses.visible = false;

      const proxy = {
        posX: 0,
        posY: 1.54,
        posZ: 3.21,
        rotX: 0,
        rotY: Math.PI,
        scale: 1.48,
        armFold: 0.02,
        camX: startCam.x,
        camY: startCam.y,
        camZ: startCam.z,
        lookX: startLook.x,
        lookY: startLook.y,
        lookZ: startLook.z,
        blur: 0,
        glow: 0,
        glassesVisible: 0,
        showDesk: 0,
        showInside: 1,
      };

      const syncTakeOff = () => {
        glasses.position.set(proxy.posX, proxy.posY, proxy.posZ);
        glasses.rotation.set(proxy.rotX, proxy.rotY, 0);
        glasses.scale.setScalar(proxy.scale);
        glasses.visible = proxy.glassesVisible > 0.5;
        if (deskGroupRef.current) deskGroupRef.current.visible = proxy.showDesk > 0.5;
        if (insideWorldRef.current) insideWorldRef.current.visible = proxy.showInside > 0.5;

        armL.rotation.y = proxy.armFold;
        armR.rotation.y = -proxy.armFold;

        camera.position.set(proxy.camX, proxy.camY, proxy.camZ);
        lookTargetRef.current.set(proxy.lookX, proxy.lookY, proxy.lookZ);
        camera.lookAt(lookTargetRef.current);

        applyOpticalDomEffects(proxy.blur, proxy.glow);
      };

      const tl = gsap.timeline({
        onUpdate: syncTakeOff,
        onComplete: () => {
          snapToPose('desk');
          onTakeOffCompleteRef.current();
        },
      });

      tl.to(proxy, { blur: 6.0, duration: 0.3, ease: 'power1.in' }, 0);
      tl.set(
        proxy,
        {
          glassesVisible: 1,
          showDesk: 1,
          showInside: 0,
          camX: 0,
          camY: 0.72,
          camZ: 1.12,
          lookX: 0,
          lookY: 0.45,
          lookZ: 0.1,
          posX: 0,
          posY: 0.44,
          posZ: 0.48,
        },
        0.32
      );
      tl.to(proxy, { blur: 0, duration: 0.42, ease: 'power2.out' }, 0.34);

      tl.to(
        proxy,
        {
          rotY: DESK_GLASSES_ROT.y,
          rotX: DESK_GLASSES_ROT.x,
          armFold: 0.38,
          duration: 0.95,
          ease: 'power2.inOut',
        },
        0.42
      );
      tl.to(
        proxy,
        {
          posX: DESK_GLASSES_POS.x,
          posY: DESK_GLASSES_POS.y,
          posZ: DESK_GLASSES_POS.z,
          scale: DESK_GLASSES_SCALE,
          camX: DESK_CAM_START.x,
          camY: DESK_CAM_START.y,
          camZ: DESK_CAM_START.z,
          lookX: -0.05,
          lookY: 0.25,
          lookZ: -0.9,
          duration: 1.05,
          ease: 'power2.out',
        },
        0.85
      );

      timelineRef.current = tl;
      return () => {
        tl.kill();
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, prefersReducedMotion]);

  // Per-frame exploration loop for BOTH Scene 1 (Space Bedroom Desk) & Scene 3 (Space Classroom)
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const keys = keysPressedRef.current;

    if (stage === 'desk') {
      // Gentle WASD exploration around the desk & room view
      if (keys.has('w') || keys.has('arrowup')) {
        deskCamPosRef.current.z = THREE.MathUtils.clamp(
          deskCamPosRef.current.z - 0.85 * dt,
          0.72,
          1.55
        );
      }
      if (keys.has('s') || keys.has('arrowdown')) {
        deskCamPosRef.current.z = THREE.MathUtils.clamp(
          deskCamPosRef.current.z + 0.85 * dt,
          0.72,
          1.55
        );
      }
      if (keys.has('a')) {
        deskCamPosRef.current.x = THREE.MathUtils.clamp(
          deskCamPosRef.current.x - 0.85 * dt,
          -0.65,
          0.75
        );
      }
      if (keys.has('d')) {
        deskCamPosRef.current.x = THREE.MathUtils.clamp(
          deskCamPosRef.current.x + 0.85 * dt,
          -0.65,
          0.75
        );
      }
      if (keys.has('arrowleft') || keys.has('q')) {
        deskAnglesRef.current.yaw = THREE.MathUtils.clamp(
          deskAnglesRef.current.yaw + 1.1 * dt,
          -0.95,
          0.75
        );
      }
      if (keys.has('arrowright') || keys.has('e')) {
        deskAnglesRef.current.yaw = THREE.MathUtils.clamp(
          deskAnglesRef.current.yaw - 1.1 * dt,
          -0.95,
          0.75
        );
      }

      camera.rotation.order = 'YXZ';
      camera.position.lerp(deskCamPosRef.current, Math.min(1, dt * 8));

      const parallaxYaw =
        prefersReducedMotion || isDraggingRef.current ? 0 : -pointer.x * 0.045;
      const parallaxPitch =
        prefersReducedMotion || isDraggingRef.current ? 0 : pointer.y * 0.03;

      camera.rotation.y = deskAnglesRef.current.yaw + parallaxYaw;
      camera.rotation.x = THREE.MathUtils.clamp(
        deskAnglesRef.current.pitch + parallaxPitch,
        -0.5,
        0.45
      );
      camera.rotation.z = 0;

      if (glassesGroupRef.current && !prefersReducedMotion) {
        glassesGroupRef.current.position.y =
          DESK_GLASSES_POS.y + Math.sin(state.clock.elapsedTime * 1.3) * 0.0018;
      }
      return;
    }

    if (stage === 'inside') {
      const turnSpeed = 1.7;
      if (keys.has('arrowleft') || keys.has('q')) yawRef.current += turnSpeed * dt;
      if (keys.has('arrowright') || keys.has('e')) yawRef.current -= turnSpeed * dt;

      let moveForward = 0;
      let moveRight = 0;
      if (keys.has('w') || keys.has('arrowup')) moveForward += 1;
      if (keys.has('s') || keys.has('arrowdown')) moveForward -= 1;
      if (keys.has('d')) moveRight += 1;
      if (keys.has('a')) moveRight -= 1;

      if (moveForward !== 0 || moveRight !== 0) {
        const len = Math.hypot(moveForward, moveRight);
        const nf = moveForward / len;
        const nr = moveRight / len;

        const walkSpeed = 3.35;
        const sinY = Math.sin(yawRef.current);
        const cosY = Math.cos(yawRef.current);

        forwardVecRef.current.set(-sinY, 0, -cosY);
        rightVecRef.current.set(cosY, 0, -sinY);

        playerPosRef.current.addScaledVector(forwardVecRef.current, nf * walkSpeed * dt);
        playerPosRef.current.addScaledVector(rightVecRef.current, nr * walkSpeed * dt);

        playerPosRef.current.x = THREE.MathUtils.clamp(playerPosRef.current.x, -5.2, 5.2);
        playerPosRef.current.z = THREE.MathUtils.clamp(playerPosRef.current.z, -4.35, 4.4);

        const dxPed = playerPosRef.current.x;
        const dzPed = playerPosRef.current.z + 2.5;
        const distPed = Math.hypot(dxPed, dzPed);
        const minPedDist = 1.08;
        if (distPed < minPedDist && distPed > 0.001) {
          playerPosRef.current.x = (dxPed / distPed) * minPedDist;
          playerPosRef.current.z = -2.5 + (dzPed / distPed) * minPedDist;
        }
      }

      camera.rotation.order = 'YXZ';
      camera.position.copy(playerPosRef.current);

      const parallaxYaw =
        prefersReducedMotion || isDraggingRef.current ? 0 : -pointer.x * 0.048;
      const parallaxPitch =
        prefersReducedMotion || isDraggingRef.current ? 0 : pointer.y * 0.032;

      const finalYaw = yawRef.current + parallaxYaw;
      const finalPitch = THREE.MathUtils.clamp(pitchRef.current + parallaxPitch, -0.62, 0.56);

      camera.rotation.y = finalYaw;
      camera.rotation.x = finalPitch;
      camera.rotation.z = 0;

      if (voiceEngineRef.current?.isRunning()) {
        voiceEngineRef.current.updateListener(
          playerPosRef.current.x,
          playerPosRef.current.y,
          playerPosRef.current.z,
          finalYaw,
          finalPitch,
          state.clock.elapsedTime
        );
      }

      const now = state.clock.elapsedTime;
      if (now - lastDistancePushRef.current > 0.1) {
        lastDistancePushRef.current = now;
        onDistancesUpdateRef.current(computeAllDistances(playerPosRef.current));
      }
    }
  });

  const activeEnv =
    ENVIRONMENT_OPTIONS.find((e) => e.id === environmentId) || ENVIRONMENT_OPTIONS[0];

  const bgColor =
    stage === 'inside'
      ? isDark
        ? activeEnv.skyColorDark
        : activeEnv.skyColorLight
      : '#090d18';

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fog
        attach="fog"
        args={[bgColor, stage === 'inside' ? 14 : 6.5, stage === 'inside' ? 42 : 20]}
      />

      {/* Realistic Moonlight Window + Studio Lighting Rig */}
      <ambientLight intensity={stage === 'desk' ? 0.36 : isDark ? 0.55 : 0.7} />
      <hemisphereLight
        args={[
          stage === 'desk' ? '#93c5fd' : isDark ? '#bae6fd' : '#e0f2fe',
          stage === 'desk' ? '#1e1b2e' : isDark ? '#1e293b' : '#94a3b8',
          stage === 'desk' ? 0.72 : 0.95,
        ]}
      />
      <directionalLight
        position={stage === 'desk' ? [-0.9, 2.8, -3.2] : [3.6, 5.8, 3.4]}
        intensity={stage === 'desk' ? 1.25 : isDark ? 2.15 : 2.3}
        color={stage === 'desk' ? '#bfd8ff' : '#fff6e6'}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-camera-near={0.5}
        shadow-camera-far={24}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <directionalLight
        position={stage === 'desk' ? [2.2, 2.4, 2.0] : [-4.2, 3.2, -3.5]}
        intensity={stage === 'desk' ? 0.75 : isDark ? 1.35 : 0.85}
        color={stage === 'desk' ? '#ffe7c4' : '#818cf8'}
      />

      {/* SCENE 1: Complete 3D Conversion of the Space Bedroom & Study Desk */}
      <group ref={deskGroupRef}>
        <SpaceBedroomDesk
          isDark={isDark}
          isSoftwareGl={isSoftwareGl}
          prefersReducedMotion={prefersReducedMotion}
          selectedId={selectedId}
          onInspect={onInspect}
        />
      </group>

      {/* SCENE 3: Walkable 3D Space Classroom & Environments */}
      {stage !== 'desk' && (
        <group ref={insideWorldRef} visible={stage === 'inside' || stage === 'taking-off'}>
          <ClassroomWorld
            environmentId={environmentId}
            isDark={isDark}
            isSoftwareGl={isSoftwareGl}
            prefersReducedMotion={prefersReducedMotion}
            boardSlideIndex={boardSlideIndex}
            prismBoosted={prismBoosted}
            distances={distances}
            selectedId={selectedId}
            voiceActive={voiceActive}
            onAdvanceBoard={onAdvanceBoard}
            onTogglePrism={onTogglePrism}
            onInspect={onInspect}
          />
        </group>
      )}

      {/* Hero Clickable 3D Glasses Resting on Left Oak Desk */}
      <group
        ref={glassesGroupRef}
        position={[DESK_GLASSES_POS.x, DESK_GLASSES_POS.y, DESK_GLASSES_POS.z]}
        rotation={[DESK_GLASSES_ROT.x, DESK_GLASSES_ROT.y, DESK_GLASSES_ROT.z]}
        scale={DESK_GLASSES_SCALE}
      >
        <VisionGlassesModel
          isSoftwareGl={isSoftwareGl}
          castShadow={!isSoftwareGl}
          defaultArmFoldAngle={0.38}
          onClickGlasses={stage === 'desk' ? onPickUpGlasses : undefined}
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
