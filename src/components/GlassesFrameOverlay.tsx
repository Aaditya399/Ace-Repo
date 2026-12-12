import React from 'react';
import { GlassesExperienceStage } from '../types/vision';
import { VISION_LABS_BRAND } from '../data/visionLabs';

interface GlassesFrameOverlayProps {
  stage: GlassesExperienceStage;
  startupGlowOpacity: number;
}

/**
 * Simulated Glasses Optics & 3D Depth Bezel Overlay
 * -------------------------------------------------
 * Renders sculpted optical perimeter rims, nose-bridge curvature, subtle corner
 * depth reticles, startup glow, and the "Simulated glasses view" badge.
 */
export const GlassesFrameOverlay: React.FC<GlassesFrameOverlayProps> = ({
  stage,
  startupGlowOpacity,
}) => {
  const showFrameEdges = stage === 'inside' || stage === 'putting-on' || stage === 'taking-off';
  const isSeated = stage === 'inside';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Brief Startup Optical Glow Pulse */}
      {startupGlowOpacity > 0.01 && (
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            opacity: startupGlowOpacity,
            background:
              'radial-gradient(circle at 50% 50%, rgba(59, 130, 246, 0.14) 0%, rgba(37, 99, 235, 0.34) 68%, rgba(15, 23, 42, 0.45) 100%)',
          }}
        />
      )}

      {/* Sculpted Optical Rim Bezel & Nose Bridge Depth */}
      {showFrameEdges && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity duration-500 ${
            isSeated ? 'opacity-100' : 'opacity-50'
          }`}
          style={{
            boxShadow:
              'inset 0 0 0 12px rgba(15, 23, 42, 0.78), inset 0 0 72px 16px rgba(15, 23, 42, 0.32)',
          }}
        >
          {/* Top and Bottom Sculpted Inner Temple Bevels */}
          <div className="absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-slate-950/75 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-3.5 bg-gradient-to-t from-slate-950/75 to-transparent" />

          {/* Subtle Optical Bridge Shadow Dip at Top-Center */}
          <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-16 h-2 rounded-b-full bg-slate-950/75 border-b border-blue-400/25" />

          {/* Corner Optical Alignment Marks for Spatial Depth */}
          {isSeated && (
            <>
              <div className="absolute top-5 left-5 w-4 h-4 border-t border-l border-blue-400/35 rounded-tl-sm" />
              <div className="absolute top-5 right-5 w-4 h-4 border-t border-r border-blue-400/35 rounded-tr-sm" />
              <div className="absolute bottom-5 left-5 w-4 h-4 border-b border-l border-blue-400/35 rounded-bl-sm" />
              <div className="absolute bottom-5 right-5 w-4 h-4 border-b border-r border-blue-400/35 rounded-br-sm" />
            </>
          )}
        </div>
      )}

      {/* Small Persistent Simulated Hardware Label */}
      {isSeated && (
        <div className="absolute bottom-4 left-6 flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-950/85 text-slate-200 border border-slate-700/70 text-[11px] font-mono shadow-sm">
          <span>{VISION_LABS_BRAND.simulatedBadgeText}</span>
        </div>
      )}
    </div>
  );
};

export default GlassesFrameOverlay;
