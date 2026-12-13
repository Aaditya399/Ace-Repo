import React, { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import PhotoRoom from './PhotoRoom';
import RoomPage from './RoomPage';
import { ThemeProvider } from '../../context/ThemeContext';
import { ROOM_OBJECTS } from '../../data/roomObjects';

/** Work-in-progress view of the new room. Open the site with ?room=photo */
export const PhotoRoomPreview: React.FC = () => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [focusId, setFocusId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const hovered = ROOM_OBJECTS.find((o) => o.id === hoverId);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFocusId(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <ThemeProvider>
      <div style={{ position: 'fixed', inset: 0, background: '#0b0d14' }}>
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 0] }}
          gl={{ antialias: true }}
          style={{ cursor: hovered ? 'pointer' : 'default' }}
          onPointerMissed={() => setFocusId(null)}
        >
          <Suspense fallback={null}>
            <PhotoRoom
              still={still}
              focusId={focusId}
              hoverId={hoverId}
              onHover={setHoverId}
              onSelect={setFocusId}
            />
          </Suspense>
        </Canvas>

        {hovered && !focusId && (
          <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-slate-950/85 px-3 py-1.5 text-sm font-semibold text-white">
            {hovered.label}
          </div>
        )}

        {focusId && <RoomPage id={focusId} onClose={() => setFocusId(null)} onSelect={setFocusId} />}

        <nav aria-label="Objects in the room" className="absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
          <div className="flex min-w-0 max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-950/75 p-1.5">
            {ROOM_OBJECTS.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setFocusId(o.id)}
                aria-pressed={focusId === o.id}
                className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  focusId === o.id ? 'bg-white text-slate-950' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {o.id === 'astronaut' ? 'Me' : o.label}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </ThemeProvider>
  );
};

export default PhotoRoomPreview;
