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
 * hinges and optical glass lenses catch realistic reflections without external HDR files.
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
 * Guards against context loss and caps DPR on software WebGL for smooth performance.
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
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{ fov: 42, near: 0.05, far: 45, position: [0, 0.92, 1.32] }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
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
