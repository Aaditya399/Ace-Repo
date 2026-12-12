import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';

export interface GlassesPartRefs {
  root: React.RefObject<THREE.Group | null>;
  frame: React.RefObject<THREE.Group | null>;
  lensL: React.RefObject<THREE.Mesh | null>;
  lensR: React.RefObject<THREE.Mesh | null>;
  armL: React.RefObject<THREE.Group | null>;
  armR: React.RefObject<THREE.Group | null>;
}

interface VisionGlassesModelProps {
  partRefs?: Partial<GlassesPartRefs>;
  isSoftwareGl?: boolean;
  defaultArmFoldAngle?: number;
  castShadow?: boolean;
  onClickGlasses?: () => void;
}

/**
 * Generates a subtle warm dark-tortoise / amber-obsidian frame texture
 * inspired by classic optical frames while remaining cleanly modular.
 */
function createTortoiseFrameTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#241610';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 65; i++) {
      const s1 = Math.sin(i * 19.31) * 43758.5453;
      const s2 = Math.sin(i * 47.73) * 43758.5453;
      const s3 = Math.sin(i * 83.17) * 43758.5453;
      const x = (s1 - Math.floor(s1)) * 256;
      const y = (s2 - Math.floor(s2)) * 256;
      const r = 10 + (s3 - Math.floor(s3)) * 24;

      ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 75, 29, 0.36)' : 'rgba(12, 8, 6, 0.45)';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.65, (i * 0.4) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Vision One — Sculpted 3D Optical Glasses (Blender-Ready Part Hierarchy)
 * ------------------------------------------------------------------------
 * Warm dark-tortoise optical frame with subtle brass/titanium corner pins,
 * clear optical lenses, and clickable pickup interaction on the desk.
 * Preserves exact group names: Frame, LensL, LensR, ArmL, ArmR.
 */
export const VisionGlassesModel: React.FC<VisionGlassesModelProps> = ({
  partRefs,
  isSoftwareGl = false,
  defaultArmFoldAngle = 1.25,
  castShadow = true,
  onClickGlasses,
}) => {
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const { rimGeo, lensGeo, bridgeCurveGeo, armCurveGeoL, armCurveGeoR } = useMemo(() => {
    const createRoundedLensShape = (w: number, h: number, rTop: number, rBottom: number) => {
      const shape = new THREE.Shape();
      const x = -w / 2;
      const y = -h / 2;
      shape.moveTo(x + rBottom, y);
      shape.lineTo(x + w - rBottom, y);
      shape.quadraticCurveTo(x + w, y, x + w, y + rBottom);
      shape.lineTo(x + w, y + h - rTop);
      shape.quadraticCurveTo(x + w, y + h, x + w - rTop, y + h);
      shape.lineTo(x + rTop, y + h);
      shape.quadraticCurveTo(x, y + h, x, y + h - rTop);
      shape.lineTo(x, y + rBottom);
      shape.quadraticCurveTo(x, y, x + rBottom, y);
      return shape;
    };

    const outer = createRoundedLensShape(0.235, 0.178, 0.036, 0.068);
    const innerHole = createRoundedLensShape(0.202, 0.146, 0.026, 0.056);
    outer.holes.push(innerHole);

    const rim = new THREE.ExtrudeGeometry(outer, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.0045,
      bevelSize: 0.004,
      bevelSegments: 3,
      curveSegments: 18,
    });
    rim.center();

    const lensShape = createRoundedLensShape(0.203, 0.147, 0.026, 0.056);
    const lens = new THREE.ExtrudeGeometry(lensShape, {
      depth: 0.005,
      bevelEnabled: false,
      curveSegments: 16,
    });
    lens.center();

    const bridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.048, 0.024, 0),
      new THREE.Vector3(0, 0.034, 0.008),
      new THREE.Vector3(0.048, 0.024, 0),
    ]);
    const bridge = new THREE.TubeGeometry(bridgeCurve, 16, 0.011, 10, false);

    const curveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.006, 0.005, -0.18),
      new THREE.Vector3(-0.01, 0.002, -0.34),
      new THREE.Vector3(-0.014, -0.058, -0.43),
    ]);
    const armL = new THREE.TubeGeometry(curveL, 24, 0.01, 10, false);

    const curveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.006, 0.005, -0.18),
      new THREE.Vector3(0.01, 0.002, -0.34),
      new THREE.Vector3(0.014, -0.058, -0.43),
    ]);
    const armR = new THREE.TubeGeometry(curveR, 24, 0.01, 10, false);

    return {
      rimGeo: rim,
      lensGeo: lens,
      bridgeCurveGeo: bridge,
      armCurveGeoL: armL,
      armCurveGeoR: armR,
    };
  }, []);

  const tortoiseTex = useMemo(() => createTortoiseFrameTexture(), []);

  const { frameMat, accentMetalMat, lensMat, padMat } = useMemo(() => {
    const frame = new THREE.MeshPhysicalMaterial({
      map: tortoiseTex,
      roughness: 0.22,
      metalness: 0.06,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1,
      emissive: new THREE.Color('#3b82f6'),
      emissiveIntensity: 0,
    });

    const metal = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.18,
      metalness: 0.92,
    });

    const lens = new THREE.MeshPhysicalMaterial({
      color: '#e0f2fe',
      roughness: 0.04,
      metalness: 0.02,
      transparent: true,
      opacity: isSoftwareGl ? 0.22 : 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.52,
      reflectivity: 0.9,
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.03,
    });

    const pad = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.72,
      metalness: 0.08,
    });

    return { frameMat: frame, accentMetalMat: metal, lensMat: lens, padMat: pad };
  }, [isSoftwareGl, tortoiseTex]);

  useEffect(() => {
    frameMat.emissiveIntensity = hovered && onClickGlasses ? 0.28 : 0;
  }, [hovered, onClickGlasses, frameMat]);

  useEffect(() => {
    return () => {
      rimGeo.dispose();
      lensGeo.dispose();
      bridgeCurveGeo.dispose();
      armCurveGeoL.dispose();
      armCurveGeoR.dispose();
      tortoiseTex.dispose();
    };
  }, [rimGeo, lensGeo, bridgeCurveGeo, armCurveGeoL, armCurveGeoR, tortoiseTex]);

  useEffect(() => {
    return () => {
      frameMat.dispose();
      accentMetalMat.dispose();
      lensMat.dispose();
      padMat.dispose();
    };
  }, [frameMat, accentMetalMat, lensMat, padMat]);

  return (
    <group
      ref={partRefs?.root}
      name="VisionOneGlasses"
      onClick={
        onClickGlasses
          ? (e) => {
              e.stopPropagation();
              onClickGlasses();
            }
          : undefined
      }
      onPointerOver={
        onClickGlasses
          ? (e) => {
              e.stopPropagation();
              setHovered(true);
              document.body.style.cursor = 'pointer';
            }
          : undefined
      }
      onPointerOut={
        onClickGlasses
          ? () => {
              setHovered(false);
              document.body.style.cursor = 'auto';
            }
          : undefined
      }
    >
      {/* 1. Frame Group */}
      <group ref={partRefs?.frame} name="Frame">
        <mesh
          geometry={rimGeo}
          material={frameMat}
          position={[-0.145, 0, 0]}
          castShadow={castShadow}
          receiveShadow
        />
        <mesh
          geometry={rimGeo}
          material={frameMat}
          position={[0.145, 0, 0]}
          castShadow={castShadow}
          receiveShadow
        />
        <mesh
          geometry={bridgeCurveGeo}
          material={frameMat}
          castShadow={castShadow}
          receiveShadow
        />
        {/* Metallic Corner Temple Pins matching reference silhouette */}
        <mesh material={accentMetalMat} position={[-0.252, 0.044, 0.011]}>
          <sphereGeometry args={[0.006, 8, 8]} />
        </mesh>
        <mesh material={accentMetalMat} position={[0.252, 0.044, 0.011]}>
          <sphereGeometry args={[0.006, 8, 8]} />
        </mesh>
        <mesh
          material={accentMetalMat}
          position={[-0.264, 0.036, -0.012]}
          castShadow={castShadow}
        >
          <boxGeometry args={[0.024, 0.022, 0.024]} />
        </mesh>
        <mesh
          material={accentMetalMat}
          position={[0.264, 0.036, -0.012]}
          castShadow={castShadow}
        >
          <boxGeometry args={[0.024, 0.022, 0.024]} />
        </mesh>
        <mesh material={padMat} position={[-0.042, -0.01, -0.016]} rotation={[0.2, 0.3, 0]}>
          <capsuleGeometry args={[0.006, 0.016, 4, 8]} />
        </mesh>
        <mesh material={padMat} position={[0.042, -0.01, -0.016]} rotation={[0.2, -0.3, 0]}>
          <capsuleGeometry args={[0.006, 0.016, 4, 8]} />
        </mesh>
      </group>

      {/* 2. Left Lens */}
      <mesh
        ref={partRefs?.lensL}
        name="LensL"
        geometry={lensGeo}
        material={lensMat}
        position={[-0.145, 0, 0]}
      />

      {/* 3. Right Lens */}
      <mesh
        ref={partRefs?.lensR}
        name="LensR"
        geometry={lensGeo}
        material={lensMat}
        position={[0.145, 0, 0]}
      />

      {/* 4. Left Temple Arm */}
      <group
        ref={partRefs?.armL}
        name="ArmL"
        position={[-0.268, 0.036, -0.02]}
        rotation={[0, defaultArmFoldAngle, 0]}
      >
        <mesh geometry={armCurveGeoL} material={frameMat} castShadow={castShadow} receiveShadow />
      </group>

      {/* 5. Right Temple Arm */}
      <group
        ref={partRefs?.armR}
        name="ArmR"
        position={[0.268, 0.036, -0.02]}
        rotation={[0, -defaultArmFoldAngle, 0]}
      >
        <mesh geometry={armCurveGeoR} material={frameMat} castShadow={castShadow} receiveShadow />
      </group>
    </group>
  );
};

export default VisionGlassesModel;
