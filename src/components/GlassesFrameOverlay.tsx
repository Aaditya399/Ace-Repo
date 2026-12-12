import React from 'react';
import { GlassesExperienceStage } from '../types/vision';
import { VISION_LABS_BRAND } from '../data/visionLabs';

interface GlassesFrameOverlayProps {
  stage: GlassesExperienceStage;
  glowOverlayRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Simulated Glasses Optics & 3D Depth Bezel Overlay
 * -------------------------------------------------
 * Uses a direct DOM ref for the startup glow pulse so GSAP updates opacity
 * at 60fps without causing React component re-renders.
 */
export const GlassesFrameOverlay: React.FC<GlassesFrameOverlayProps> = ({
  stage,
  glowOverlayRef,
}) => {
  const showFrameEdges = stage === 'inside' || stage === 'putting-on' || stage === 'taking-off';
  const isSeated = stage === 'inside';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Direct-DOM Controlled Startup Optical Glow Pulse */}
      <div
        ref={glowOverlayRef}
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          opacity: 0,
          background:
            'radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.16) 0%, rgba(37, 99, 235, 0.36) 68%, rgba(4, 7, 20, 0.45) 100%)',
        }}
      />

      {/* Sculpted Optical Rim Bezel & Nose Bridge Depth */}
      {showFrameEdges && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity duration-300 ${
            isSeated ? 'opacity-100' : 'opacity-50'
          }`}
          style={{
            boxShadow:
              'inset 0 0 0 11px rgba(6, 10, 22, 0.84), inset 0 0 64px 12px rgba(4, 7, 20, 0.28)',
          }}
        >
          <div className="absolute inset-x-0 top-0 h-2.5 bg-gradient-to-b from-slate-950/75 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-slate-950/75 to-transparent" />

          <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-16 h-2 rounded-b-full bg-slate-950/80 border-b border-blue-400/35" />

          {isSeated && (
            <>
              <div className="absolute top-5 left-5 w-4 h-4 border-t border-l border-blue-400/40 rounded-tl-sm" />
              <div className="absolute top-5 right-5 w-4 h-4 border-t border-r border-blue-400/40 rounded-tr-sm" />
              <div className="absolute bottom-5 left-5 w-4 h-4 border-b border-l border-blue-400/40 rounded-bl-sm" />
              <div className="absolute bottom-5 right-5 w-4 h-4 border-b border-r border-blue-400/40 rounded-br-sm" />
            </>
          )}
        </div>
      )}

      {/* Small Persistent Simulated Hardware Label */}
      {isSeated && (
        <div className="hud-panel absolute bottom-4 left-6 flex items-center gap-2 px-3 py-1 rounded-lg text-primary text-[11px] font-mono shadow-sm">
          <span>{VISION_LABS_BRAND.simulatedBadgeText}</span>
        </div>
      )}
    </div>
  );
};

export default GlassesFrameOverlay;
