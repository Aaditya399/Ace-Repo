import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ClassroomInspection } from '../types/vision';

interface SpaceBedroomDeskProps {
  isDark: boolean;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
  selectedId: string | null;
  onInspect: (item: ClassroomInspection) => void;
}

/**
 * Generates paired color + bump CanvasTextures for warm honey-oak wood grain
 * so the study desk catches realistic specular reflections from the moon lamp and window.
 */
function createOakTextures(): { colorTex: THREE.CanvasTexture; bumpTex: THREE.CanvasTexture } {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 1024;
  colorCanvas.height = 1024;
  const cctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 1024;
  const bctx = bumpCanvas.getContext('2d');

  if (cctx && bctx) {
    cctx.fillStyle = '#925e38';
    cctx.fillRect(0, 0, 1024, 1024);

    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 1024, 1024);

    // Subtle oak boards & fine organic wood grain
    for (let i = 0; i < 360; i++) {
      const y = (i / 360) * 1024;
      const wave1 = Math.sin(i * 0.25) * 6;
      const wave2 = Math.cos(i * 0.14) * 5;
      const lightFiber = i % 4 === 0;

      cctx.strokeStyle = lightFiber
        ? 'rgba(226, 174, 120, 0.16)'
        : i % 3 === 0
        ? 'rgba(56, 30, 12, 0.24)'
        : 'rgba(116, 72, 38, 0.14)';
      cctx.lineWidth = 1 + (i % 3);
      cctx.beginPath();
      cctx.moveTo(0, y);
      cctx.bezierCurveTo(340, y + wave1, 680, y - wave2, 1024, y);
      cctx.stroke();

      bctx.strokeStyle = lightFiber
        ? 'rgba(210, 210, 210, 0.14)'
        : 'rgba(50, 50, 50, 0.2)';
      bctx.lineWidth = 1 + (i % 2);
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.bezierCurveTo(340, y + wave1, 680, y - wave2, 1024, y);
      bctx.stroke();
    }

    // Subtle board seam lines
    for (let p = 1; p < 5; p++) {
      const py = p * 204;
      cctx.fillStyle = 'rgba(46, 24, 10, 0.18)';
      cctx.fillRect(0, py, 1024, 2);
      bctx.fillStyle = 'rgba(30, 30, 30, 0.45)';
      bctx.fillRect(0, py, 1024, 2);
    }
  }

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.repeat.set(2.4, 1.4);
  colorTex.anisotropy = 8;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(2.4, 1.4);

  return { colorTex, bumpTex };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
    g.addColorStop(0, 'rgba(10, 6, 4, 0.58)');
    g.addColorStop(0.55, 'rgba(12, 8, 5, 0.24)');
    g.addColorStop(1, 'rgba(12, 8, 5, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 126);
    g.addColorStop(0, 'rgba(255, 224, 158, 0.55)');
    g.addColorStop(0.45, 'rgba(255, 190, 96, 0.18)');
    g.addColorStop(1, 'rgba(255, 180, 80, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonSurfaceTextures(): { colorTex: THREE.CanvasTexture; bumpTex: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bctx = bCanvas.getContext('2d');

  if (ctx && bctx) {
    ctx.fillStyle = '#fff1cc';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#909090';
    bctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 120; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 45.164) * 43758.5453;
      const x = (s1 - Math.floor(s1)) * 512;
      const y = (s2 - Math.floor(s2)) * 512;
      const r = 6 + (s3 - Math.floor(s3)) * 28;

      ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 168, 96, 0.34)' : 'rgba(255, 248, 224, 0.36)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      bctx.fillStyle = i % 2 === 0 ? 'rgba(40, 40, 40, 0.35)' : 'rgba(215, 215, 215, 0.3)';
      bctx.beginPath();
      bctx.arc(x, y, r, 0, Math.PI * 2);
      bctx.fill();
    }
  }
  const colorTex = new THREE.CanvasTexture(canvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  const bumpTex = new THREE.CanvasTexture(bCanvas);
  return { colorTex, bumpTex };
}

function createGalaxyDeskMatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(0.55, '#191738');
    grad.addColorStop(1, '#0b0f19');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle cosmic dust streak
    const dust = ctx.createRadialGradient(260, 140, 12, 260, 140, 180);
    dust.addColorStop(0, 'rgba(139, 92, 246, 0.16)');
    dust.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = dust;
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 200; i++) {
      const s1 = Math.sin(i * 19.31) * 43758.5453;
      const s2 = Math.sin(i * 67.13) * 43758.5453;
      const x = (s1 - Math.floor(s1)) * 512;
      const y = (s2 - Math.floor(s2)) * 256;
      ctx.fillStyle = i % 5 === 0 ? '#d8b4fe' : 'rgba(226, 232, 240, 0.72)';
      ctx.fillRect(x, y, i % 6 === 0 ? 2 : 1.1, i % 6 === 0 ? 2 : 1.1);
    }

    // Fine stitched border line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, 500, 244);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPhoneScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 256, 512);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(0.55, '#312e81');
    g.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 512);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.font = '600 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('21:42', 128, 128);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText('Clear Night', 128, 160);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSketchbookTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#efe5cf';
    ctx.fillRect(0, 0, 512, 384);

    // Center curved binding shadow
    const crease = ctx.createLinearGradient(236, 0, 276, 0);
    crease.addColorStop(0, 'rgba(90, 70, 45, 0)');
    crease.addColorStop(0.5, 'rgba(65, 48, 30, 0.35)');
    crease.addColorStop(1, 'rgba(90, 70, 45, 0)');
    ctx.fillStyle = crease;
    ctx.fillRect(236, 0, 40, 384);

    ctx.strokeStyle = 'rgba(48, 42, 36, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(124, 186, 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(124, 186, 94, 34, -0.38, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(384, 152, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(384, 152, 78, 0, Math.PI * 2);
    ctx.stroke();

    for (let y = 256; y <= 324; y += 16) {
      ctx.beginPath();
      ctx.moveTo(298, y);
      ctx.lineTo(466, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNightWindowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#040a1a');
    grad.addColorStop(0.75, '#0d1b36');
    grad.addColorStop(1, '#081020');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 160; i++) {
      const s1 = Math.sin(i * 23.11) * 43758.5453;
      const s2 = Math.sin(i * 91.77) * 43758.5453;
      ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.fillRect((s1 - Math.floor(s1)) * 512, (s2 - Math.floor(s2)) * 410, 1.8, 1.8);
    }

    const glow = ctx.createRadialGradient(382, 138, 16, 382, 138, 92);
    glow.addColorStop(0, 'rgba(255, 250, 232, 0.96)');
    glow.addColorStop(0.35, 'rgba(203, 213, 225, 0.34)');
    glow.addColorStop(1, 'rgba(12, 26, 56, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(382, 138, 92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef9e7';
    ctx.beginPath();
    ctx.arc(382, 138, 28, 0, Math.PI * 2);
    ctx.fill();

    // Subtle moon craters inside window moon
    ctx.fillStyle = 'rgba(180, 175, 160, 0.35)';
    ctx.beginPath();
    ctx.arc(374, 132, 7, 0, Math.PI * 2);
    ctx.arc(390, 146, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#050914';
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 442);
    ctx.quadraticCurveTo(130, 412, 260, 448);
    ctx.quadraticCurveTo(400, 412, 512, 438);
    ctx.lineTo(512, 512);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCeilingNebulaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const g1 = ctx.createRadialGradient(256, 256, 24, 256, 256, 235);
    g1.addColorStop(0, 'rgba(139, 92, 246, 0.5)');
    g1.addColorStop(0.45, 'rgba(59, 130, 246, 0.25)');
    g1.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 95; i++) {
      const s1 = Math.sin(i * 31.11) * 43758.5453;
      const s2 = Math.sin(i * 57.77) * 43758.5453;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
      ctx.fillRect((s1 - Math.floor(s1)) * 512, (s2 - Math.floor(s2)) * 512, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRocketPosterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f1c30';
    ctx.fillRect(0, 0, 384, 512);

    ctx.strokeStyle = '#e2d9c5';
    ctx.lineWidth = 14;
    ctx.strokeRect(18, 18, 348, 476);

    ctx.fillStyle = '#e5dcc5';
    ctx.beginPath();
    ctx.arc(105, 130, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(192, 520, 145, Math.PI, Math.PI * 2);
    ctx.fill();

    const plume = ctx.createLinearGradient(192, 280, 192, 465);
    plume.addColorStop(0, '#fbbf24');
    plume.addColorStop(0.5, '#ea580c');
    plume.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.moveTo(165, 290);
    ctx.lineTo(220, 290);
    ctx.lineTo(255, 465);
    ctx.lineTo(130, 465);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(192, 125);
    ctx.lineTo(218, 195);
    ctx.lineTo(218, 295);
    ctx.lineTo(166, 295);
    ctx.lineTo(166, 195);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(192, 125);
    ctx.lineTo(205, 160);
    ctx.lineTo(179, 160);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarChartPosterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#091121';
    ctx.fillRect(0, 0, 384, 512);

    ctx.strokeStyle = 'rgba(226, 210, 175, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 336, 464);

    ctx.beginPath();
    ctx.arc(192, 210, 132, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(192, 210, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(192, 210, 132, 48, 0.42, 0, Math.PI * 2);
    ctx.stroke();

    [95, 192, 289].forEach((cx) => {
      ctx.beginPath();
      ctx.arc(cx, 415, 36, 0, Math.PI * 2);
      ctx.stroke();
    });

    for (let i = 0; i < 120; i++) {
      const s1 = Math.sin(i * 15.3) * 43758.5453;
      const s2 = Math.sin(i * 77.7) * 43758.5453;
      ctx.fillStyle = 'rgba(248, 240, 215, 0.85)';
      ctx.fillRect(40 + (s1 - Math.floor(s1)) * 304, 40 + (s2 - Math.floor(s2)) * 340, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-Fidelity Photoreal 3D Conversion of the Reference Space Bedroom & Desk
 * ----------------------------------------------------------------------------
 * Features paired bump/color textures, radial contact shadows grounding every
 * desk item, sculpted fluted curtains & soft cushions, glowing lunar crescent
 * lamp with halo, purple-lit mechanical keyboard, and clickable interactive props.
 */
export const SpaceBedroomDesk: React.FC<SpaceBedroomDeskProps> = ({
  isSoftwareGl,
  prefersReducedMotion,
  selectedId,
  onInspect,
}) => {
  const [moonBright, setMoonBright] = useState(true);
  const [keyboardRgbBoost, setKeyboardRgbBoost] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const steamGroupRef = useRef<THREE.Group>(null);

  const {
    oakTex,
    oakBumpTex,
    contactShadowTex,
    moonHaloTex,
    moonTex,
    moonBumpTex,
    galaxyMatTex,
    phoneTex,
    sketchTex,
    windowTex,
    nebulaTex,
    rocketPosterTex,
    starChartTex,
    crescentGeo,
  } = useMemo(() => {
    const moonShape = new THREE.Shape();
    moonShape.absarc(0, 0, 0.165, -Math.PI * 0.65, Math.PI * 0.62, true);
    moonShape.absarc(0.088, 0.012, 0.128, Math.PI * 0.52, -Math.PI * 0.56, false);
    moonShape.closePath();

    const crescent = new THREE.ExtrudeGeometry(moonShape, {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.02,
      bevelSegments: 6,
      curveSegments: 36,
    });
    crescent.center();

    const oak = createOakTextures();
    const moonSurf = createMoonSurfaceTextures();

    return {
      oakTex: oak.colorTex,
      oakBumpTex: oak.bumpTex,
      contactShadowTex: createContactShadowTexture(),
      moonHaloTex: createMoonHaloTexture(),
      moonTex: moonSurf.colorTex,
      moonBumpTex: moonSurf.bumpTex,
      galaxyMatTex: createGalaxyDeskMatTexture(),
      phoneTex: createPhoneScreenTexture(),
      sketchTex: createSketchbookTexture(),
      windowTex: createNightWindowTexture(),
      nebulaTex: createCeilingNebulaTexture(),
      rocketPosterTex: createRocketPosterTexture(),
      starChartTex: createStarChartPosterTexture(),
      crescentGeo: crescent,
    };
  }, []);

  useEffect(() => {
    return () => {
      oakTex.dispose();
      oakBumpTex.dispose();
      contactShadowTex.dispose();
      moonHaloTex.dispose();
      moonTex.dispose();
      moonBumpTex.dispose();
      galaxyMatTex.dispose();
      phoneTex.dispose();
      sketchTex.dispose();
      windowTex.dispose();
      nebulaTex.dispose();
      rocketPosterTex.dispose();
      starChartTex.dispose();
      crescentGeo.dispose();
      document.body.style.cursor = 'auto';
    };
  }, [
    oakTex,
    oakBumpTex,
    contactShadowTex,
    moonHaloTex,
    moonTex,
    moonBumpTex,
    galaxyMatTex,
    phoneTex,
    sketchTex,
    windowTex,
    nebulaTex,
    rocketPosterTex,
    starChartTex,
    crescentGeo,
  ]);

  useFrame((state) => {
    if (prefersReducedMotion || !steamGroupRef.current) return;
    const t = state.clock.elapsedTime;
    steamGroupRef.current.children.forEach((child, idx) => {
      const cycle = (t * 0.42 + idx * 0.33) % 1;
      child.position.y = 0.175 + cycle * 0.16;
      child.position.x = Math.sin(t * 1.6 + idx) * 0.015;
      child.scale.setScalar(0.55 + cycle * 0.8);
    });
  });

  const bindPropEvents = (
    id: string,
    title: string,
    subtitle: string,
    detail: string,
    extraAction?: () => void
  ) => ({
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      if (extraAction) extraAction();
      onInspect({
        kind: 'desk-prop',
        id,
        title,
        subtitle,
        detail,
        status: 'Working now',
      });
    },
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      setHoveredId(id);
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: () => {
      setHoveredId(null);
      document.body.style.cursor = 'auto';
    },
  });

  const keyPositions = useMemo(() => {
    const keys: Array<{ x: number; z: number; w: number; purple: boolean }> = [];
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      const z = -0.072 + r * 0.036;
      if (r === 4) {
        keys.push({ x: -0.175, z, w: 0.032, purple: false });
        keys.push({ x: -0.132, z, w: 0.032, purple: false });
        keys.push({ x: -0.018, z, w: 0.165, purple: true });
        keys.push({ x: 0.095, z, w: 0.03, purple: false });
        keys.push({ x: 0.135, z, w: 0.03, purple: true });
        keys.push({ x: 0.175, z, w: 0.03, purple: true });
      } else {
        for (let c = 0; c < 13; c++) {
          const x = -0.18 + c * 0.03;
          const isPurple =
            (r === 0 && c === 0) ||
            (r === 2 && c === 12) ||
            (r === 3 && (c === 11 || c === 12));
          keys.push({ x, z, w: 0.024, purple: isPurple });
        }
      }
    }
    return keys;
  }, []);

  return (
    <group name="SpaceBedroomDeskWorld">
      {/* ==================== WARM HONEY-OAK DESK + CONTACT SHADOWS ==================== */}
      <mesh position={[0.1, -0.025, 0.12]} receiveShadow={!isSoftwareGl}>
        <boxGeometry args={[4.4, 0.05, 1.75]} />
        <meshStandardMaterial
          map={oakTex}
          bumpMap={oakBumpTex}
          bumpScale={0.008}
          roughness={0.46}
          metalness={0.04}
        />
      </mesh>
      {/* Back Violet LED Desk Bounce Strip */}
      <mesh position={[0.55, 0.012, -0.73]}>
        <boxGeometry args={[3.2, 0.022, 0.018]} />
        <meshStandardMaterial color="#8b5cf6" emissive="#7c3aed" emissiveIntensity={1.6} />
      </mesh>
      <pointLight position={[0.85, 0.25, -0.58]} intensity={1.05} distance={2.8} color="#818cf8" />

      {/* Grounded Contact Shadows under Desk Objects for instant photoreal depth */}
      {[
        [-0.31, 0.34, 0.62, 0.32], // Glasses shadow
        [-0.56, -0.14, 0.36, 0.36], // Moon lamp shadow
        [-0.14, -0.12, 0.24, 0.24], // Mug shadow
        [-0.86, 0.22, 0.56, 0.42], // Sketchbook shadow
        [0.48, -0.34, 0.22, 0.22], // Astronaut shadow
        [0.68, -0.36, 0.2, 0.2], // Pen cup shadow
      ].map(([sx, sz, sw, sh], idx) => (
        <mesh
          key={idx}
          position={[sx, 0.003, sz]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[sw, sh]} />
          <meshBasicMaterial map={contactShadowTex} transparent opacity={0.85} depthWrite={false} />
        </mesh>
      ))}

      {/* 1. Open Astronomy Sketchbook (Front-Left) */}
      <group
        position={[-0.86, 0.012, 0.22]}
        rotation={[0, 0.34, 0]}
        {...bindPropEvents(
          'sketchbook',
          'Astronomy Sketchbook',
          'Clickable 3D Prop · Ready for attribute',
          'Hand-sketched orbital curves and celestial notes open on the oak desk.'
        )}
      >
        <mesh castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
          <boxGeometry args={[0.46, 0.02, 0.33]} />
          <meshStandardMaterial
            color="#1e293b"
            roughness={0.72}
            emissive={hoveredId === 'sketchbook' || selectedId === 'sketchbook' ? '#3b82f6' : '#000000'}
            emissiveIntensity={0.22}
          />
        </mesh>
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={!isSoftwareGl}>
          <planeGeometry args={[0.43, 0.3]} />
          <meshStandardMaterial map={sketchTex} roughness={0.86} />
        </mesh>
      </group>

      {/* 2. Realistic Sculpted Crescent Moon Lamp with Soft Halo */}
      <group
        position={[-0.56, 0, -0.14]}
        rotation={[0, 0.32, 0]}
        {...bindPropEvents(
          'moon-lamp',
          'Crescent Moon Lamp',
          moonBright ? 'Warm amber glow: Full (click to dim)' : 'Warm amber glow: Soft (click to brighten)',
          'Textured 3D lunar crescent resting on a crossed wooden tripod stand.',
          () => setMoonBright((prev) => !prev)
        )}
      >
        <mesh position={[0, 0.048, 0]} rotation={[0, 0, 0.64]} castShadow={!isSoftwareGl}>
          <boxGeometry args={[0.022, 0.145, 0.024]} />
          <meshStandardMaterial color="#b07d52" roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.048, 0]} rotation={[0, 0, -0.64]} castShadow={!isSoftwareGl}>
          <boxGeometry args={[0.022, 0.145, 0.024]} />
          <meshStandardMaterial color="#b07d52" roughness={0.58} />
        </mesh>
        <mesh
          geometry={crescentGeo}
          position={[0.01, 0.215, 0]}
          rotation={[0, 0, -0.2]}
          castShadow={!isSoftwareGl}
        >
          <meshStandardMaterial
            map={moonTex}
            bumpMap={moonBumpTex}
            bumpScale={0.012}
            color="#fff4d6"
            roughness={0.58}
            emissive="#ffba5a"
            emissiveIntensity={
              (moonBright ? 1.25 : 0.48) + (hoveredId === 'moon-lamp' ? 0.25 : 0)
            }
          />
        </mesh>
        {/* Warm Soft Outer Glow Halo */}
        <sprite position={[0.01, 0.215, -0.02]} scale={[0.58, 0.58, 1]}>
          <spriteMaterial
            map={moonHaloTex}
            transparent
            opacity={moonBright ? 0.72 : 0.32}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
        <pointLight
          position={[0.06, 0.22, 0.14]}
          intensity={moonBright ? 2.1 : 0.85}
          distance={3.1}
          decay={1.8}
          color="#ffc878"
        />
      </group>

      {/* 3. Steaming Dark Ceramic Coffee Mug */}
      <group
        position={[-0.14, 0, -0.12]}
        {...bindPropEvents(
          'mug',
          'Warm Coffee Mug',
          'Clickable 3D Prop · Ready for attribute',
          'Matte dark stoneware mug catching warm moonlight and steam.'
        )}
      >
        <mesh position={[0, 0.075, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
          <cylinderGeometry args={[0.066, 0.06, 0.15, 24]} />
          <meshStandardMaterial
            color="#22252c"
            roughness={0.5}
            metalness={0.08}
            emissive={hoveredId === 'mug' || selectedId === 'mug' ? '#3b82f6' : '#000000'}
            emissiveIntensity={0.22}
          />
        </mesh>
        <mesh position={[0.07, 0.075, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <torusGeometry args={[0.036, 0.009, 8, 20, Math.PI]} />
          <meshStandardMaterial color="#22252c" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.142, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.057, 20]} />
          <meshStandardMaterial color="#382012" roughness={0.14} />
        </mesh>
        <group ref={steamGroupRef}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 0.18 + i * 0.05, 0]}>
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshBasicMaterial color="#e2e8f0" transparent opacity={0.14} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 4. Cosmic Galaxy Desk Mat + Violet Mechanical Keyboard + Mouse */}
      <mesh position={[0.5, 0.004, 0.05]} rotation={[0, -0.12, 0]} receiveShadow={!isSoftwareGl}>
        <boxGeometry args={[1.22, 0.007, 0.58]} />
        <meshStandardMaterial map={galaxyMatTex} roughness={0.86} />
      </mesh>

      <group
        position={[0.42, 0.025, 0.09]}
        rotation={[0.06, -0.18, 0]}
        {...bindPropEvents(
          'keyboard',
          'Violet Mechanical Keyboard',
          keyboardRgbBoost ? 'Purple keybed LED: On (click to toggle)' : 'Purple keybed LED: Off',
          '75% custom anodized frame with purple accent keys, rotary encoder, and violet plate glow.',
          () => setKeyboardRgbBoost((prev) => !prev)
        )}
      >
        <mesh castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
          <boxGeometry args={[0.42, 0.026, 0.19]} />
          <meshStandardMaterial color="#10141f" roughness={0.36} metalness={0.42} />
        </mesh>
        {keyboardRgbBoost && (
          <>
            <mesh position={[0, 0.009, 0]}>
              <boxGeometry args={[0.4, 0.004, 0.175]} />
              <meshStandardMaterial color="#a855f7" emissive="#8b5cf6" emissiveIntensity={1.3} />
            </mesh>
            <mesh position={[0, -0.01, 0]}>
              <boxGeometry args={[0.426, 0.005, 0.196]} />
              <meshStandardMaterial color="#a855f7" emissive="#7c3aed" emissiveIntensity={1.2} />
            </mesh>
          </>
        )}
        {keyPositions.map((k, idx) => (
          <mesh key={idx} position={[k.x, 0.019, k.z]} castShadow={!isSoftwareGl}>
            <boxGeometry args={[k.w, 0.014, 0.026]} />
            <meshStandardMaterial
              color={k.purple ? '#6d28d9' : '#1e293b'}
              roughness={0.42}
              emissive={keyboardRgbBoost && k.purple ? '#7c3aed' : '#000000'}
              emissiveIntensity={hoveredId === 'keyboard' ? 0.45 : 0.18}
            />
          </mesh>
        ))}
        <mesh position={[0.182, 0.023, -0.072]} castShadow={!isSoftwareGl}>
          <cylinderGeometry args={[0.014, 0.014, 0.018, 18]} />
          <meshStandardMaterial color="#64748b" roughness={0.22} metalness={0.88} />
        </mesh>
      </group>

      {/* Ergonomic Sculpted Dark Mouse */}
      <group
        position={[0.92, 0.024, 0.14]}
        rotation={[0, -0.24, 0]}
        {...bindPropEvents(
          'mouse',
          'Ergonomic Wireless Mouse',
          'Clickable 3D Prop · Ready for attribute',
          'Contoured matte dark mouse with thumb scoop and metallic wheel.'
        )}
      >
        <mesh scale={[0.72, 0.46, 1.15]} castShadow={!isSoftwareGl}>
          <sphereGeometry args={[0.056, 20, 16]} />
          <meshStandardMaterial
            color="#242936"
            roughness={0.34}
            metalness={0.24}
            emissive={hoveredId === 'mouse' || selectedId === 'mouse' ? '#3b82f6' : '#000000'}
            emissiveIntensity={0.25}
          />
        </mesh>
        <mesh position={[0, 0.018, -0.025]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.008, 0.008, 0.008, 12]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.2} metalness={0.85} />
        </mesh>
      </group>

      {/* Smartphone with Cosmic Lockscreen */}
      <group
        position={[0.24, 0.01, -0.28]}
        rotation={[0, 0.18, 0]}
        {...bindPropEvents(
          'phone',
          'Desk Smartphone',
          'Clickable 3D Prop · Ready for attribute',
          'Smartphone lying beside the keyboard showing a calm midnight clock.'
        )}
      >
        <mesh castShadow={!isSoftwareGl}>
          <boxGeometry args={[0.092, 0.011, 0.185]} />
          <meshStandardMaterial color="#0f172a" roughness={0.22} metalness={0.78} />
        </mesh>
        <mesh position={[0, 0.0065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.084, 0.172]} />
          <meshBasicMaterial map={phoneTex} />
        </mesh>
      </group>

      {/* Mini Astronaut Figurine with Mirror Gold Visor */}
      <group
        position={[0.48, 0, -0.35]}
        rotation={[0, -0.26, 0]}
        {...bindPropEvents(
          'astronaut',
          'Mini Astronaut Figurine',
          'Clickable 3D Prop · Space Desk Mascot',
          'Glossy miniature astronaut with golden visor standing behind the keyboard.'
        )}
      >
        <mesh position={[-0.024, 0.032, 0]} castShadow={!isSoftwareGl}>
          <capsuleGeometry args={[0.016, 0.03, 6, 10]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.38} />
        </mesh>
        <mesh position={[0.024, 0.032, 0]} castShadow={!isSoftwareGl}>
          <capsuleGeometry args={[0.016, 0.03, 6, 10]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.09, 0]} castShadow={!isSoftwareGl}>
          <capsuleGeometry args={[0.036, 0.042, 8, 12]} />
          <meshStandardMaterial color="#ffffff" roughness={0.34} />
        </mesh>
        <mesh position={[0, 0.095, -0.034]} castShadow={!isSoftwareGl}>
          <boxGeometry args={[0.056, 0.068, 0.026]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.158, 0]} castShadow={!isSoftwareGl}>
          <sphereGeometry args={[0.044, 20, 20]} />
          <meshStandardMaterial color="#ffffff" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.16, 0.018]} scale={[1, 0.85, 0.9]}>
          <sphereGeometry args={[0.033, 18, 16]} />
          <meshStandardMaterial
            color="#f59e0b"
            roughness={0.1}
            metalness={0.95}
            emissive="#b45309"
            emissiveIntensity={hoveredId === 'astronaut' ? 0.5 : 0.16}
          />
        </mesh>
      </group>

      {/* Pen Holder with Pencils */}
      <group position={[0.68, 0, -0.36]}>
        <mesh position={[0, 0.072, 0]} castShadow={!isSoftwareGl}>
          <cylinderGeometry args={[0.044, 0.042, 0.14, 20]} />
          <meshStandardMaterial color="#1f2937" roughness={0.55} />
        </mesh>
        {[
          [-0.012, 0.01, 0.14, '#e2e8f0'],
          [0.01, -0.01, -0.16, '#cbd5e1'],
          [0.014, 0.012, 0.08, '#94a3b8'],
          [-0.008, -0.014, -0.1, '#a78bfa'],
        ].map(([px, pz, rot, col], i) => (
          <mesh
            key={i}
            position={[px as number, 0.14, pz as number]}
            rotation={[rot as number, 0, (rot as number) * 0.6]}
          >
            <cylinderGeometry args={[0.004, 0.004, 0.18, 8]} />
            <meshStandardMaterial color={col as string} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* ==================== COZY SPACE BEDROOM ENCLOSURE ==================== */}
      <mesh position={[-0.2, -0.78, -1.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10, 8]} />
        <meshStandardMaterial color="#171923" roughness={0.86} />
      </mesh>
      <mesh position={[-0.2, 3.2, -1.8]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10, 8]} />
        <meshStandardMaterial color="#1c202d" roughness={0.92} />
      </mesh>
      <mesh position={[-0.65, 3.18, -2.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.6, 3.0]} />
        <meshBasicMaterial map={nebulaTex} transparent opacity={0.94} depthWrite={false} />
      </mesh>

      {/* Soft Textured Plaster Bedroom Walls */}
      <mesh position={[-0.4, 1.2, -3.9]} receiveShadow={!isSoftwareGl}>
        <boxGeometry args={[8.5, 4.4, 0.18]} />
        <meshStandardMaterial color="#272b38" roughness={0.9} />
      </mesh>
      <mesh position={[-3.2, 1.2, -1.6]} rotation={[0, Math.PI / 2, 0]} receiveShadow={!isSoftwareGl}>
        <boxGeometry args={[6.2, 4.4, 0.18]} />
        <meshStandardMaterial color="#2a2e3d" roughness={0.9} />
      </mesh>
      <mesh position={[2.25, 1.2, -2.15]} rotation={[0, -0.35, 0]} receiveShadow={!isSoftwareGl}>
        <boxGeometry args={[3.6, 4.4, 0.18]} />
        <meshStandardMaterial color="#2e3242" roughness={0.9} />
      </mesh>

      {/* Recessed Double Night Window + Sculpted Pleated Curtains */}
      <group position={[-0.85, 1.68, -3.76]}>
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[1.9, 1.65]} />
          <meshBasicMaterial map={windowTex} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[0.06, 1.65, 0.06]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[1.95, 0.05, 0.06]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.42} />
        </mesh>
        <mesh position={[-0.96, 0, 0.02]}>
          <boxGeometry args={[0.07, 1.72, 0.08]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.42} />
        </mesh>
        <mesh position={[0.96, 0, 0.02]}>
          <boxGeometry args={[0.07, 1.72, 0.08]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.42} />
        </mesh>
        {/* Curtain Rod */}
        <mesh position={[0, 0.96, 0.08]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 2.6, 12]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.75} />
        </mesh>
        {/* Soft Fluted Pleated Curtains (Left & Right) */}
        {[-1.18, -1.08, -0.98, 0.98, 1.08, 1.18].map((cx, idx) => (
          <mesh key={idx} position={[cx, -0.15, 0.08]}>
            <cylinderGeometry args={[0.065, 0.078, 2.25, 12]} />
            <meshStandardMaterial color="#2f3646" roughness={0.94} />
          </mesh>
        ))}
      </group>

      {/* Cozy Bed with Soft Rounded Pillows & Duvet */}
      <group position={[-2.15, -0.35, -2.15]}>
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[1.65, 0.36, 2.25]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.22, 0.28]}>
          <boxGeometry args={[1.7, 0.3, 1.55]} />
          <meshStandardMaterial color="#273244" roughness={0.92} />
        </mesh>
        <mesh position={[-0.78, 0.62, 0]}>
          <boxGeometry args={[0.1, 1.1, 1.85]} />
          <meshStandardMaterial color="#734d30" roughness={0.68} />
        </mesh>
        {/* Rounded Plump Pillows */}
        <mesh position={[-0.5, 0.44, -0.44]} rotation={[0, 0, -0.22]} scale={[1.1, 0.45, 1.6]}>
          <sphereGeometry args={[0.2, 16, 14]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.92} />
        </mesh>
        <mesh position={[-0.5, 0.44, 0.34]} rotation={[0, 0, -0.22]} scale={[1.1, 0.45, 1.6]}>
          <sphereGeometry args={[0.2, 16, 14]} />
          <meshStandardMaterial color="#334155" roughness={0.92} />
        </mesh>
        <mesh position={[-0.65, 0.72, -1.2]}>
          <coneGeometry args={[0.09, 0.14, 14]} />
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </mesh>
        <pointLight position={[-0.55, 0.68, -1.15]} intensity={0.75} distance={2.4} color="#ffd9a8" />
      </group>

      {/* Floating Wall Shelves + Violet LED Wall Wash */}
      <group position={[-2.92, 1.95, -1.55]}>
        <mesh>
          <boxGeometry args={[0.35, 0.05, 1.25]} />
          <meshStandardMaterial color="#734d30" roughness={0.62} />
        </mesh>
        <mesh position={[0.08, -0.032, 0]}>
          <boxGeometry args={[0.05, 0.014, 1.18]} />
          <meshStandardMaterial color="#a855f7" emissive="#8b5cf6" emissiveIntensity={1.6} />
        </mesh>
        <pointLight position={[0.25, -0.1, 0]} intensity={0.7} distance={2.4} color="#8b5cf6" />
      </group>

      <group position={[0.62, 1.95, -3.65]}>
        <mesh>
          <boxGeometry args={[0.92, 0.045, 0.28]} />
          <meshStandardMaterial color="#734d30" roughness={0.62} />
        </mesh>
        <mesh position={[0, -0.42, 0]}>
          <boxGeometry args={[0.92, 0.045, 0.28]} />
          <meshStandardMaterial color="#734d30" roughness={0.62} />
        </mesh>
        <mesh position={[0, -0.45, -0.08]}>
          <boxGeometry args={[0.88, 0.014, 0.04]} />
          <meshStandardMaterial color="#a855f7" emissive="#8b5cf6" emissiveIntensity={1.5} />
        </mesh>
        <pointLight position={[0, -0.5, 0.15]} intensity={0.55} distance={2.0} color="#818cf8" />
      </group>

      {/* Star-Gazing Telescope */}
      <group
        position={[-0.08, -0.78, -2.85]}
        rotation={[0, -0.35, 0]}
        {...bindPropEvents(
          'telescope',
          'Astronomical Telescope',
          'Clickable 3D Prop · Aimed at night sky',
          'Matte black refractor telescope on an aluminum tripod near the window.'
        )}
      >
        {[
          [-0.22, -0.18, 0.2, 0.2],
          [0.22, -0.18, 0.2, -0.2],
          [0, 0.24, -0.24, 0],
        ].map(([tx, tz, rx, rz], i) => (
          <mesh
            key={i}
            position={[tx as number, 0.72, tz as number]}
            rotation={[rx as number, 0, rz as number]}
          >
            <cylinderGeometry args={[0.018, 0.014, 1.5, 10]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.28} metalness={0.82} />
          </mesh>
        ))}
        <mesh position={[0, 1.48, 0]} rotation={[-0.45, 0.2, 0]}>
          <cylinderGeometry args={[0.055, 0.072, 0.72, 16]} />
          <meshStandardMaterial
            color="#0f172a"
            roughness={0.32}
            metalness={0.58}
            emissive={hoveredId === 'telescope' || selectedId === 'telescope' ? '#3b82f6' : '#000000'}
            emissiveIntensity={0.35}
          />
        </mesh>
      </group>

      {/* Framed Space Posters on Right Wall */}
      <group position={[1.45, 1.65, -2.3]} rotation={[0, -0.35, 0]}>
        <group
          position={[-0.42, 0, 0]}
          {...bindPropEvents(
            'rocket-poster',
            'Rocket Launch Frame',
            'Clickable 3D Wall Art',
            'Retro space shuttle ascent poster mounted above the study desk.'
          )}
        >
          <mesh>
            <boxGeometry args={[0.68, 0.9, 0.035]} />
            <meshStandardMaterial color="#0f172a" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.62, 0.84]} />
            <meshStandardMaterial
              map={rocketPosterTex}
              emissive={hoveredId === 'rocket-poster' ? '#3b82f6' : '#000000'}
              emissiveIntensity={0.18}
            />
          </mesh>
        </group>

        <group
          position={[0.42, 0.02, 0]}
          {...bindPropEvents(
            'star-poster',
            'Celestial Star Chart',
            'Clickable 3D Wall Art',
            'Golden celestial sphere and constellation map beside the rocket poster.'
          )}
        >
          <mesh>
            <boxGeometry args={[0.68, 0.9, 0.035]} />
            <meshStandardMaterial color="#0f172a" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.62, 0.84]} />
            <meshStandardMaterial
              map={starChartTex}
              emissive={hoveredId === 'star-poster' ? '#3b82f6' : '#000000'}
              emissiveIntensity={0.18}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export default SpaceBedroomDesk;
