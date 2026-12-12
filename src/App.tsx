import React, { useCallback, useEffect, useState } from 'react';
import { Glasses, SkipForward, ArrowRight } from 'lucide-react';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { useExperienceGuards } from './hooks/useExperienceGuards';
import { GLASSES_MENU_ITEMS, VISION_LABS_BRAND } from './data/visionLabs';
import { EnvironmentId, GlassesExperienceStage, GlassesMenuTab } from './types/vision';
import VisionLogo from './components/VisionLogo';
import ThemeToggle from './components/ThemeToggle';
import LoadingScreen from './components/LoadingScreen';
import PhoneNoticeBanner from './components/PhoneNoticeBanner';
import PlainFallbackView from './components/PlainFallbackView';
import StatusLabel from './components/StatusLabel';
import WebGLErrorBoundary from './components/WebGLErrorBoundary';
import VisionStageCanvas from './scene/VisionStageCanvas';
import DeskScene from './scene/DeskScene';
import GlassesFrameOverlay from './components/GlassesFrameOverlay';
import GlassesHud from './components/GlassesHud';

/**
 * Stage 4: Interface Inside the Glasses + Rich 3D Depth World
 * ------------------------------------------------------------
 * Combines the calm desk, 3s GSAP putting-on / taking-off transitions,
 * sculpted glasses edge bezel, spatial 3D depth world behind the lenses,
 * and floating sharp HTML glass HUD controllable by mouse and keys 1-5.
 */
function VisionLabsStageFourApp() {
  const guards = useExperienceGuards();
  const { resolvedTheme } = useTheme();

  const [isLoading, setIsLoading] = useState(true);
  const [usePlainMode, setUsePlainMode] = useState(false);
  const [contextLossReason, setContextLossReason] = useState<string | null>(null);
  const [phoneNoticeDismissed, setPhoneNoticeDismissed] = useState(false);

  const [stage, setStage] = useState<GlassesExperienceStage>('desk');
  const [activeTab, setActiveTab] = useState<GlassesMenuTab>('home');
  const [activeEnvironment, setActiveEnvironment] = useState<EnvironmentId>('classroom');
  const [blurPx, setBlurPx] = useState(0);
  const [startupGlow, setStartupGlow] = useState(0);

  const shouldRenderPlain = usePlainMode || !guards.webglAvailable || contextLossReason !== null;

  const handleOpticalEffectsChange = useCallback((blur: number, glow: number) => {
    setBlurPx(blur);
    setStartupGlow(glow);
  }, []);

  const handlePutOnComplete = useCallback(() => {
    setStage('inside');
  }, []);

  const handleTakeOffComplete = useCallback(() => {
    setStage('desk');
  }, []);

  // Keyboard shortcuts 1 to 5 inside the glasses (ignored while typing inside inputs)
  useEffect(() => {
    if (stage !== 'inside' || shouldRenderPlain) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const matched = GLASSES_MENU_ITEMS.find((item) => item.keyHint === e.key);
      if (matched) {
        setActiveTab(matched.id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [stage, shouldRenderPlain]);

  if (isLoading) {
    return (
      <LoadingScreen
        prefersReducedMotion={guards.prefersReducedMotion}
        onReady={() => setIsLoading(false)}
      />
    );
  }

  if (shouldRenderPlain) {
    return (
      <>
        {guards.isPhoneViewport && !phoneNoticeDismissed && (
          <PhoneNoticeBanner
            isPlainView={true}
            onOpenPlainView={() => setUsePlainMode(true)}
            onDismiss={() => setPhoneNoticeDismissed(true)}
          />
        )}
        <PlainFallbackView
          reason={
            contextLossReason ||
            (!guards.webglAvailable
              ? 'WebGL is unavailable on this browser, so we opened the plain version automatically.'
              : 'You are viewing the Plain HTML fallback version.')
          }
          canTry3D={guards.webglAvailable && contextLossReason === null}
          onTry3D={() => setUsePlainMode(false)}
        />
      </>
    );
  }

  const isTransitioning = stage === 'putting-on' || stage === 'taking-off';

  return (
    <WebGLErrorBoundary
      fallback={(errorReason) => (
        <PlainFallbackView
          reason={`3D fallback triggered (${errorReason}).`}
          canTry3D={false}
        />
      )}
    >
      <div className="relative w-full h-screen min-h-[600px] overflow-hidden bg-canvas text-primary flex flex-col">
        {guards.isPhoneViewport && !phoneNoticeDismissed && (
          <div className="relative z-40">
            <PhoneNoticeBanner
              isPlainView={false}
              onOpenPlainView={() => setUsePlainMode(true)}
              onDismiss={() => setPhoneNoticeDismissed(true)}
            />
          </div>
        )}

        <div className="relative flex-1 w-full h-full">
          {/* Shared 3D Canvas Stage */}
          <div
            className="absolute inset-0 w-full h-full"
            style={{
              filter:
                !guards.prefersReducedMotion && !guards.isSoftwareGl && blurPx > 0.05
                  ? `blur(${blurPx.toFixed(1)}px)`
                  : undefined,
            }}
          >
            <VisionStageCanvas
              isSoftwareGl={guards.isSoftwareGl}
              onContextLost={(reason) => setContextLossReason(reason)}
            >
              <DeskScene
                isDark={resolvedTheme === 'dark'}
                isSoftwareGl={guards.isSoftwareGl}
                prefersReducedMotion={guards.prefersReducedMotion}
                stage={stage}
                environmentId={activeEnvironment}
                onPutOnComplete={handlePutOnComplete}
                onTakeOffComplete={handleTakeOffComplete}
                onOpticalEffectsChange={handleOpticalEffectsChange}
              />
            </VisionStageCanvas>
          </div>

          {/* Sculpted Simulated Glasses Rim Overlay */}
          <GlassesFrameOverlay stage={stage} startupGlowOpacity={startupGlow} />

          {/* SCENE 1 Top Bar & Desk Controls (Visible on desk, smoothly hidden inside glasses where HUD takes over) */}
          {stage !== 'inside' && (
            <header
              className={`relative z-30 pointer-events-none px-6 pt-5 transition-opacity duration-300 ${
                isTransitioning ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <div className="max-w-6xl mx-auto flex items-center justify-between gap-6">
                <div className="hud-panel pointer-events-auto px-3.5 py-2 rounded-xl flex items-center gap-3 shadow-xs">
                  <VisionLogo />
                </div>

                <div className="hud-panel pointer-events-auto hidden md:flex items-center gap-3 px-4 py-2 rounded-xl text-xs font-mono text-secondary shadow-xs whitespace-nowrap shrink-0">
                  <span>Stage 4 of 7</span>
                  <span aria-hidden="true">·</span>
                  <span>The Desk</span>
                  <span aria-hidden="true">·</span>
                  <StatusLabel status="Concept" />
                </div>

                <div className="hud-panel pointer-events-auto px-2.5 py-1.5 rounded-xl flex items-center gap-2.5 shadow-xs shrink-0">
                  <ThemeToggle />
                  <button
                    type="button"
                    onClick={() => setUsePlainMode(true)}
                    className="px-3 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface border border-border-subtle text-xs font-semibold text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Plain View
                  </button>
                </div>
              </div>
            </header>
          )}

          {stage === 'desk' && (
            <div className="absolute inset-x-0 bottom-6 z-30 px-6 pointer-events-none">
              <div className="max-w-xl mx-auto">
                <div className="hud-panel pointer-events-auto px-5 py-3.5 rounded-2xl shadow-md flex flex-col sm:flex-row items-center justify-between gap-4 w-full">
                  <div className="text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-mono text-muted">
                      <span>{VISION_LABS_BRAND.glassesModelName}</span>
                      <span aria-hidden="true">·</span>
                      <span>Move mouse to look</span>
                    </div>
                    <div className="text-sm font-display font-bold text-primary">
                      {VISION_LABS_BRAND.headline}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => setStage('inside')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Skip intro</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStage('putting-on')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Glasses className="w-4 h-4" aria-hidden="true" />
                      <span>Put on the glasses</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SCENE 3 Floating HTML Glass HUD Inside the Glasses */}
          {stage === 'inside' && (
            <GlassesHud
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              activeEnvironment={activeEnvironment}
              onSelectEnvironment={setActiveEnvironment}
              onTakeOff={() => setStage('taking-off')}
              onOpenPlainView={() => setUsePlainMode(true)}
              prefersReducedMotion={guards.prefersReducedMotion}
            />
          )}
        </div>
      </div>
    </WebGLErrorBoundary>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <VisionLabsStageFourApp />
    </ThemeProvider>
  );
}
