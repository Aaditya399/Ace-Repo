import { useEffect, useState } from 'react';

export interface ExperienceGuards {
  webglAvailable: boolean;
  isSoftwareGl: boolean;
  rendererLabel: string;
  prefersReducedMotion: boolean;
  viewportWidth: number;
  viewportHeight: number;
  isPhoneViewport: boolean;
}

/**
 * Detects WebGL readiness, software rasterizers (for rendering cost scaling),
 * reduced-motion preference, and laptop vs. phone viewport dimensions.
 */
export function useExperienceGuards(): ExperienceGuards {
  const [guards, setGuards] = useState<ExperienceGuards>(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1366;
    const height = typeof window !== 'undefined' ? window.innerHeight : 768;
    const reduced =
      typeof window !== 'undefined'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;

    return {
      webglAvailable: true,
      isSoftwareGl: false,
      rendererLabel: 'Checking graphics context...',
      prefersReducedMotion: reduced,
      viewportWidth: width,
      viewportHeight: height,
      isPhoneViewport: width < 900,
    };
  });

  useEffect(() => {
    // 1. Probe WebGL2 / WebGL1 and detect software rendering cleanly
    let webglAvailable = false;
    let isSoftwareGl = false;
    let rendererLabel = 'Unavailable';

    try {
      const probeCanvas = document.createElement('canvas');
      const gl =
        (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
        (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);

      if (gl) {
        webglAvailable = true;
        const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
        const param = debugExt ? debugExt.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpuName = String(gl.getParameter(param) || 'WebGL Device');
        rendererLabel = gpuName;
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuName);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      webglAvailable = false;
    }

    // 2. Listen to reduced motion setting changes
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateState = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setGuards({
        webglAvailable,
        isSoftwareGl,
        rendererLabel,
        prefersReducedMotion: motionQuery.matches,
        viewportWidth: w,
        viewportHeight: h,
        isPhoneViewport: w < 900,
      });
    };

    updateState();

    window.addEventListener('resize', updateState, { passive: true });
    motionQuery.addEventListener('change', updateState);
    return () => {
      window.removeEventListener('resize', updateState);
      motionQuery.removeEventListener('change', updateState);
    };
  }, []);

  return guards;
}
