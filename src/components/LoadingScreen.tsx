import React, { useEffect, useState } from 'react';
import VisionLogo from './VisionLogo';

interface LoadingScreenProps {
  onReady: () => void;
  prefersReducedMotion: boolean;
}

/**
 * Fast, calm initial loading curtain shown before entering the 3D scene.
 * Respects reduced-motion settings by skipping progress animation delays.
 */
export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  onReady,
  prefersReducedMotion,
}) => {
  const [progress, setProgress] = useState(prefersReducedMotion ? 100 : 18);

  useEffect(() => {
    if (prefersReducedMotion) {
      const timer = window.setTimeout(onReady, 180);
      return () => window.clearTimeout(timer);
    }

    const step1 = window.setTimeout(() => setProgress(62), 140);
    const step2 = window.setTimeout(() => setProgress(100), 320);
    const done = window.setTimeout(onReady, 520);

    return () => {
      window.clearTimeout(step1);
      window.clearTimeout(step2);
      window.clearTimeout(done);
    };
  }, [onReady, prefersReducedMotion]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 bg-canvas text-primary flex flex-col items-center justify-center px-6"
    >
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="flex justify-center">
          <VisionLogo />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium text-secondary">
            Preparing Vision Labs 3D workspace...
          </p>
          <div className="w-full h-1.5 rounded-full bg-surface-subtle border border-border-subtle overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs font-mono text-muted tabular-nums">
            {progress}% loaded
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoadingScreen;
