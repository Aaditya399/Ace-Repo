import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import PhotoRoom from './PhotoRoom';

/** Work-in-progress view of the new room. Open the site with ?room=photo */
export const PhotoRoomPreview: React.FC = () => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0b0d14' }}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 0] }} gl={{ antialias: true }}>
        <Suspense fallback={null}>
          <PhotoRoom still={still} />
        </Suspense>
      </Canvas>
    </div>
  );
};

export default PhotoRoomPreview;
