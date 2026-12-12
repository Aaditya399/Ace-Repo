import React, { useEffect, useMemo } from 'react';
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
  /** Optional starting fold angle (radians) for arms resting on desk */
  defaultArmFoldAngle?: number;
  castShadow?: boolean;
}

/**
 * Vision One — Original Placeholder Smart Glasses (Blender-Ready Part Hierarchy)
 * -----------------------------------------------------------------------------
 * Built from clean Three.js geometry using exact group/mesh names matching
 * your future Blender export (glasses.glb):
 *   • Frame (bridge, rims, hinge housings, nose pads)
 *   • LensL & LensR (optical waveguide lenses)
 *   • ArmL & ArmR (pivoted precisely at left/right hinges so GSAP can swing them open)
 */
export const VisionGlassesModel: React.FC<VisionGlassesModelProps> = ({
  partRefs,
  isSoftwareGl = false,
  defaultArmFoldAngle = 1.25,
  castShadow = true,
}) => {
  // Custom extruded rounded-rectangle rim rings for an authentic optical silhouette
  const { rimGeo, lensGeo, bridgeCurveGeo, armCurveGeoL, armCurveGeoR } = useMemo(() => {
    const createRoundedRectShape = (w: number, h: number, r: number) => {
      const shape = new THREE.Shape();
      const x = -w / 2;
      const y = -h / 2;
      shape.moveTo(x + r, y);
      shape.lineTo(x + w - r, y);
      shape.quadraticCurveTo(x + w, y, x + w, y + r);
      shape.lineTo(x + w, y + h - r);
      shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      shape.lineTo(x + r, y + h);
      shape.quadraticCurveTo(x, y + h, x, y + h - r);
      shape.lineTo(x, y + r);
      shape.quadraticCurveTo(x, y, x + r, y);
      return shape;
    };

    // Outer frame rim minus inner lens cutout
    const outer = createRoundedRectShape(0.24, 0.165, 0.045);
    const innerHole = createRoundedRectShape(0.205, 0.132, 0.032);
    outer.holes.push(innerHole);

    const rim = new THREE.ExtrudeGeometry(outer, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 3,
      curveSegments: 16,
    });
    rim.center();

    // Inner optical lens matching cutout
    const lensShape = createRoundedRectShape(0.206, 0.133, 0.032);
    const lens = new THREE.ExtrudeGeometry(lensShape, {
      depth: 0.006,
      bevelEnabled: false,
      curveSegments: 14,
    });
    lens.center();

    // Sculpted nose bridge connecting both rims
    const bridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.048, 0.014, 0),
      new THREE.Vector3(0, 0.028, 0.009),
      new THREE.Vector3(0.048, 0.014, 0),
    ]);
    const bridge = new THREE.TubeGeometry(bridgeCurve, 16, 0.011, 10, false);

    // Sculpted left temple arm (pivoted at [0,0,0] hinge, extending toward -Z)
    const curveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.008, 0.004, -0.18),
      new THREE.Vector3(-0.012, 0.002, -0.34),
      new THREE.Vector3(-0.016, -0.055, -0.43),
    ]);
    const armL = new THREE.TubeGeometry(curveL, 24, 0.011, 10, false);

    // Sculpted right temple arm (mirrored at right hinge)
    const curveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.008, 0.004, -0.18),
      new THREE.Vector3(0.012, 0.002, -0.34),
      new THREE.Vector3(0.016, -0.055, -0.43),
    ]);
    const armR = new THREE.TubeGeometry(curveR, 24, 0.011, 10, false);

    return {
      rimGeo: rim,
      lensGeo: lens,
      bridgeCurveGeo: bridge,
      armCurveGeoL: armL,
      armCurveGeoR: armR,
    };
  }, []);

  // Calibrated PBR materials: satin obsidian frame, brushed titanium hinges, crisp optical lenses
  const { frameMat, accentMetalMat, lensMat, padMat } = useMemo(() => {
    const frame = new THREE.MeshStandardMaterial({
      color: '#1b2230',
      roughness: 0.36,
      metalness: 0.45,
    });

    const metal = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.22,
      metalness: 0.88,
    });

    const lens = new THREE.MeshPhysicalMaterial({
      color: '#dbeafe',
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.32 : 0.38,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      ior: 1.52,
      emissive: new THREE.Color('#1d4ed8'),
      emissiveIntensity: 0.08,
    });

    const pad = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.78,
      metalness: 0.05,
    });

    return { frameMat: frame, accentMetalMat: metal, lensMat: lens, padMat: pad };
  }, [isSoftwareGl]);

  useEffect(() => {
    return () => {
      rimGeo.dispose();
      lensGeo.dispose();
      bridgeCurveGeo.dispose();
      armCurveGeoL.dispose();
      armCurveGeoR.dispose();
    };
  }, [rimGeo, lensGeo, bridgeCurveGeo, armCurveGeoL, armCurveGeoR]);

  useEffect(() => {
    return () => {
      frameMat.dispose();
      accentMetalMat.dispose();
      lensMat.dispose();
      padMat.dispose();
    };
  }, [frameMat, accentMetalMat, lensMat, padMat]);

  return (
    <group ref={partRefs?.root} name="VisionOneGlasses">
      {/* 1. Frame Group */}
      <group ref={partRefs?.frame} name="Frame">
        {/* Left Rim */}
        <mesh
          geometry={rimGeo}
          material={frameMat}
          position={[-0.145, 0, 0]}
          castShadow={castShadow}
          receiveShadow
        />
        {/* Right Rim */}
        <mesh
          geometry={rimGeo}
          material={frameMat}
          position={[0.145, 0, 0]}
          castShadow={castShadow}
          receiveShadow
        />
        {/* Nose Bridge */}
        <mesh
          geometry={bridgeCurveGeo}
          material={frameMat}
          castShadow={castShadow}
          receiveShadow
        />
        {/* Subtle Metallic Hinge Housings + Micro Temple Accent */}
        <mesh
          material={accentMetalMat}
          position={[-0.268, 0.025, -0.012]}
          castShadow={castShadow}
        >
          <boxGeometry args={[0.028, 0.026, 0.028]} />
        </mesh>
        <mesh
          material={accentMetalMat}
          position={[0.268, 0.025, -0.012]}
          castShadow={castShadow}
        >
          <boxGeometry args={[0.028, 0.026, 0.028]} />
        </mesh>
        {/* Nose Pads */}
        <mesh material={padMat} position={[-0.042, -0.02, -0.016]} rotation={[0.2, 0.3, 0]}>
          <capsuleGeometry args={[0.007, 0.018, 4, 8]} />
        </mesh>
        <mesh material={padMat} position={[0.042, -0.02, -0.016]} rotation={[0.2, -0.3, 0]}>
          <capsuleGeometry args={[0.007, 0.018, 4, 8]} />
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

      {/* 4. Left Temple Arm (pivoted at left hinge; positive Y rotation folds inward) */}
      <group
        ref={partRefs?.armL}
        name="ArmL"
        position={[-0.272, 0.024, -0.02]}
        rotation={[0, defaultArmFoldAngle, 0]}
      >
        <mesh geometry={armCurveGeoL} material={frameMat} castShadow={castShadow} receiveShadow />
        {/* Optical Sensor Module Pod along outer left temple */}
        <mesh material={accentMetalMat} position={[-0.01, 0.002, -0.095]} castShadow={castShadow}>
          <boxGeometry args={[0.018, 0.022, 0.095]} />
        </mesh>
      </group>

      {/* 5. Right Temple Arm (pivoted at right hinge; negative Y rotation folds inward) */}
      <group
        ref={partRefs?.armR}
        name="ArmR"
        position={[0.272, 0.024, -0.02]}
        rotation={[0, -defaultArmFoldAngle, 0]}
      >
        <mesh geometry={armCurveGeoR} material={frameMat} castShadow={castShadow} receiveShadow />
        {/* Optical Battery / Audio Pod along outer right temple */}
        <mesh material={accentMetalMat} position={[0.01, 0.002, -0.095]} castShadow={castShadow}>
          <boxGeometry args={[0.018, 0.022, 0.095]} />
        </mesh>
      </group>
    </group>
  );
};

export default VisionGlassesModel;
