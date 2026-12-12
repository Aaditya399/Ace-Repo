import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Glasses, SkipForward, ArrowRight, Compass, X } from 'lucide-react';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { useExperienceGuards } from './hooks/useExperienceGuards';
import {
  BOARD_SLIDES,
  DEMO_CLASSMATES,
  GLASSES_MENU_ITEMS,
  VISION_LABS_BRAND,
} from './data/visionLabs';
import { SpatialVoiceEngine } from './audio/spatialVoiceEngine';
import {
  ClassroomInspection,
  EnvironmentId,
  GlassesExperienceStage,
  GlassesMenuTab,
} from './types/vision';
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

function getInitialDistances(): Record<string, number> {
  const initial: Record<string, number> = {};
  for (const peer of DEMO_CLASSMATES) {
    initial[peer.id] = Math.hypot(0 - peer.position[0], 3.4 - peer.position[2]);
  }
  return initial;
}

/**
 * Scene 1 (Explorable 3D Space Bedroom Desk) -> Scene 2 (Pick Up & Put On)
 * -> Scene 3 (Space Classroom & Click-Gated Voice Distance)
 */
function VisionLabsAppContent() {
  const guards = useExperienceGuards();
  const { resolvedTheme } = useTheme();

  const [isLoading, setIsLoading] = useState(true);
  const [usePlainMode, setUsePlainMode] = useState(false);
  const [contextLossReason, setContextLossReason] = useState<string | null>(null);
  const [phoneNoticeDismissed, setPhoneNoticeDismissed] = useState(false);

  const [stage, setStage] = useState<GlassesExperienceStage>('desk');
  const [activeTab, setActiveTab] = useState<GlassesMenuTab>('home');
  const [activeEnvironment, setActiveEnvironment] = useState<EnvironmentId>('space');
  const [peek3DOnly, setPeek3DOnly] = useState(false);

  const [boardSlideIndex, setBoardSlideIndex] = useState(0);
  const [prismBoosted, setPrismBoosted] = useState(false);
  const [distances, setDistances] = useState<Record<string, number>>(getInitialDistances);
  const [inspection, setInspection] = useState<ClassroomInspection | null>(null);
  const [resetSignal, setResetSignal] = useState(0);

  const voiceEngineRef = useRef<SpatialVoiceEngine | null>(null);
  const [voiceActive, setVoiceActive] = useState(false);

  const canvasWrapperRef = useRef<HTMLDivElement | null>(null);
  const glowOverlayRef = useRef<HTMLDivElement | null>(null);

  const shouldRenderPlain = usePlainMode || !guards.webglAvailable || contextLossReason !== null;

  useEffect(() => {
    return () => {
      voiceEngineRef.current?.dispose();
      voiceEngineRef.current = null;
    };
  }, []);

  const handleToggleVoices = useCallback(async () => {
    if (!voiceEngineRef.current) {
      voiceEngineRef.current = new SpatialVoiceEngine();
    }

    if (voiceEngineRef.current.isRunning()) {
      voiceEngineRef.current.disable();
      setVoiceActive(false);
    } else {
      const ok = await voiceEngineRef.current.enable();
      setVoiceActive(ok);
    }
  }, []);

  const handlePickUpGlasses = useCallback(() => {
    setInspection(null);
    setStage('putting-on');
  }, []);

  const handlePutOnComplete = useCallback(() => {
    setInspection(null);
    setStage('inside');
  }, []);

  const handleTakeOff = useCallback(() => {
    if (voiceEngineRef.current?.isRunning()) {
      voiceEngineRef.current.disable();
      setVoiceActive(false);
    }
    setInspection(null);
    setStage('taking-off');
  }, []);

  const handleTakeOffComplete = useCallback(() => {
    setStage('desk');
    setPeek3DOnly(false);
  }, []);

  const handleSelectTab = useCallback((tab: GlassesMenuTab) => {
    setActiveTab(tab);
    setPeek3DOnly(false);
  }, []);

  const handleAdvanceBoard = useCallback(() => {
    setBoardSlideIndex((prev) => (prev + 1) % BOARD_SLIDES.length);
  }, []);

  const handleTogglePrism = useCallback(() => {
    setPrismBoosted((prev) => !prev);
  }, []);

  const handleResetView = useCallback(() => {
    setResetSignal((prev) => prev + 1);
  }, []);

  // Keyboard shortcuts 1 to 5 inside the glasses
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
        setPeek3DOnly(false);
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
            ref={canvasWrapperRef}
            className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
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
                boardSlideIndex={boardSlideIndex}
                prismBoosted={prismBoosted}
                distances={distances}
                selectedId={inspection?.id ?? null}
                voiceActive={voiceActive}
                voiceEngineRef={voiceEngineRef}
                canvasWrapperRef={canvasWrapperRef}
                glowOverlayRef={glowOverlayRef}
                resetSignal={resetSignal}
                onAdvanceBoard={handleAdvanceBoard}
                onTogglePrism={handleTogglePrism}
                onInspect={setInspection}
                onPickUpGlasses={handlePickUpGlasses}
                onDistancesUpdate={setDistances}
                onPutOnComplete={handlePutOnComplete}
                onTakeOffComplete={handleTakeOffComplete}
              />
            </VisionStageCanvas>
          </div>

          {/* Sculpted Simulated Glasses Rim Overlay */}
          <GlassesFrameOverlay stage={stage} glowOverlayRef={glowOverlayRef} />

          {/* SCENE 1 Top Bar & Explorable Space Room Controls */}
          {stage !== 'inside' && (
            <header
              className={`relative z-30 pointer-events-none px-6 pt-5 transition-opacity duration-300 ${
                isTransitioning ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <div className="max-w-6xl mx-auto flex items-center justify-between gap-6">
                <div className="hud-panel pointer-events-auto px-3.5 py-2 rounded-xl flex items-center gap-3">
                  <VisionLogo />
                </div>

                <div className="hud-panel pointer-events-auto hidden md:flex items-center gap-3 px-4 py-2 rounded-xl text-xs font-mono text-secondary whitespace-nowrap shrink-0">
                  <span>3D Space Room</span>
                  <span aria-hidden="true">·</span>
                  <span>Drag &amp; scroll to explore · Click objects</span>
                  <span aria-hidden="true">·</span>
                  <StatusLabel status="Working now" />
                </div>

                <div className="hud-panel pointer-events-auto px-2.5 py-1.5 rounded-xl flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetView}
                    title="Reset room camera (Key R)"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface border border-border-subtle text-xs font-semibold text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Reset view</span>
                  </button>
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

          {/* Scene 1 Clickable 3D Prop Inspection Card */}
          {stage === 'desk' && inspection && inspection.kind === 'desk-prop' && (
            <div className="absolute top-24 right-6 z-30 max-w-xs w-full pointer-events-none">
              <div className="hud-panel pointer-events-auto rounded-2xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-display font-bold text-primary">
                      {inspection.title}
                    </div>
                    <div className="text-[11px] font-mono text-accent">{inspection.subtitle}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspection(null)}
                    aria-label="Close object card"
                    className="p-1 rounded hover:bg-surface text-muted hover:text-primary cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-secondary leading-relaxed">{inspection.detail}</p>
              </div>
            </div>
          )}

          {/* Scene 1 Bottom Pickup & Put On Bar */}
          {stage === 'desk' && (
            <div className="absolute inset-x-0 bottom-6 z-30 px-6 pointer-events-none">
              <div className="max-w-2xl mx-auto">
                <div className="hud-panel pointer-events-auto px-5 py-3.5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 w-full">
                  <div className="text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-mono text-secondary">
                      <span>{VISION_LABS_BRAND.glassesModelName}</span>
                      <span aria-hidden="true">·</span>
                      <span>Click the glasses on the desk or press below</span>
                    </div>
                    <div className="text-sm font-display font-bold text-primary">
                      {VISION_LABS_BRAND.headline}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setInspection(null);
                        setStage('inside');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Skip intro</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePickUpGlasses}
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

          {/* SCENE 3 Transparent Optical Glass HUD Inside the Glasses */}
          {stage === 'inside' && (
            <GlassesHud
              activeTab={activeTab}
              onSelectTab={handleSelectTab}
              activeEnvironment={activeEnvironment}
              onSelectEnvironment={setActiveEnvironment}
              peek3DOnly={peek3DOnly}
              onTogglePeek3D={() => setPeek3DOnly((prev) => !prev)}
              boardSlideIndex={boardSlideIndex}
              onAdvanceBoard={handleAdvanceBoard}
              distances={distances}
              voiceActive={voiceActive}
              onToggleVoices={handleToggleVoices}
              inspection={inspection}
              onClearInspection={() => setInspection(null)}
              onResetRoomPosition={handleResetView}
              onTakeOff={handleTakeOff}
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
      <VisionLabsAppContent />
    </ThemeProvider>
  );
}
