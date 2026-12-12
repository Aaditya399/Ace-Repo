import React, { useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface VisionStageCanvasProps {
  isSoftwareGl: boolean;
  onContextLost: (reason: string) => void;
  children: React.ReactNode;
}

/**
 * Generates a procedural RoomEnvironment map using PMREMGenerator so metallic
 * hinges, cosmic glass decks, and optical lenses catch crisp reflections.
 */
const StudioEnvironmentLight: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;

    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
};

/**
 * Single shared WebGL Canvas wrapper for Vision Labs.
 * Caps DPR cleanly ([1, 1.5]) for steady 60fps animations on laptops.
 */
export const VisionStageCanvas: React.FC<VisionStageCanvasProps> = ({
  isSoftwareGl,
  onContextLost,
  children,
}) => {
  return (
    <div className="absolute inset-0 w-full h-full">
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 1.5]}
        camera={{ fov: 44, near: 0.04, far: 75, position: [-0.24, 0.44, 1.24] }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.12,
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          const canvasEl = gl.domElement;
          const handleLost = (e: Event) => {
            e.preventDefault();
            onContextLost('The browser 3D graphics context was interrupted.');
          };
          canvasEl.addEventListener('webglcontextlost', handleLost, false);
        }}
      >
        <StudioEnvironmentLight />
        {children}
      </Canvas>
    </div>
  );
};

export default VisionStageCanvas;
