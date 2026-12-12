import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  Eye,
  EyeOff,
  Glasses,
  Mail,
  Mountain,
  Presentation,
  RotateCcw,
  School,
  Send,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BOARD_SLIDES,
  DEMO_CLASSMATES,
  ENVIRONMENT_OPTIONS,
  FOUNDER_PROFILE,
  GLASSES_MENU_ITEMS,
  ROADMAP_STEPS,
  VISION_LABS_BRAND,
  WHAT_WORKS_TODAY,
} from '../data/visionLabs';
import { computePerceivedVoiceLevel } from '../audio/spatialVoiceEngine';
import { ClassroomInspection, EnvironmentId, GlassesMenuTab } from '../types/vision';
import StatusLabel from './StatusLabel';
import VisionLogo from './VisionLogo';
import ThemeToggle from './ThemeToggle';

interface GlassesHudProps {
  activeTab: GlassesMenuTab;
  onSelectTab: (tab: GlassesMenuTab) => void;
  activeEnvironment: EnvironmentId;
  onSelectEnvironment: (env: EnvironmentId) => void;
  peek3DOnly: boolean;
  onTogglePeek3D: () => void;
  boardSlideIndex: number;
  onAdvanceBoard: () => void;
  distances: Record<string, number>;
  voiceActive: boolean;
  onToggleVoices: () => void;
  inspection: ClassroomInspection | null;
  onClearInspection: () => void;
  onResetRoomPosition: () => void;
  onTakeOff: () => void;
  onOpenPlainView: () => void;
  prefersReducedMotion: boolean;
}

/**
 * Scene 3: Inside the Glasses — Transparent Spatial HUD (Stage 6)
 * -----------------------------------------------------------------
 * Uses transparent optical glass boxes that visibly hold the 3D Space background
 * behind them while keeping text crisp, sharp, and unmistakable. Includes
 * click-gated Web Audio spatial voice toggle + live per-peer distance loudness bars.
 */
export const GlassesHud: React.FC<GlassesHudProps> = ({
  activeTab,
  onSelectTab,
  activeEnvironment,
  onSelectEnvironment,
  peek3DOnly,
  onTogglePeek3D,
  boardSlideIndex,
  onAdvanceBoard,
  distances,
  voiceActive,
  onToggleVoices,
  inspection,
  onClearInspection,
  onResetRoomPosition,
  onTakeOff,
  onOpenPlainView,
  prefersReducedMotion,
}) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [formState, setFormState] = useState({ name: '', email: '', message: '' });
  const [formSubmitted, setFormSubmitted] = useState(false);

  const isCenteredCardTab =
    activeTab === 'home' || activeTab === 'roadmap' || activeTab === 'about';
  const isOpenRoomTab = activeTab === 'classroom' || activeTab === 'environments';

  useEffect(() => {
    if (prefersReducedMotion || isOpenRoomTab) {
      setTilt({ rx: 0, ry: 0 });
      return;
    }

    const handleMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      setTilt({
        rx: -ny * 1.8,
        ry: nx * 2.2,
      });
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [prefersReducedMotion, isOpenRoomTab]);

  const handleCopyEmail = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(FOUNDER_PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.email.trim() || !formState.message.trim()) return;
    setFormSubmitted(true);
  };

  const currentEnvMeta =
    ENVIRONMENT_OPTIONS.find((e) => e.id === activeEnvironment) || ENVIRONMENT_OPTIONS[0];
  const currentSlide = BOARD_SLIDES[boardSlideIndex % BOARD_SLIDES.length];

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between px-6 py-5"
      style={{ perspective: '1300px' }}
    >
      {/* Subtle Optical Center Reticle when walking in open 3D views */}
      {(isOpenRoomTab || peek3DOnly) && (
        <div
          aria-hidden="true"
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-white/85 ring-2 ring-slate-950/60" />
        </div>
      )}

      {/* Top Transparent Optical Navigation Bar */}
      <header
        className="max-w-6xl w-full mx-auto transition-transform duration-150 ease-out"
        style={{
          transform:
            prefersReducedMotion || isOpenRoomTab
              ? undefined
              : `rotateX(${(tilt.rx * 0.4).toFixed(2)}deg) rotateY(${(tilt.ry * 0.4).toFixed(
                  2
                )}deg) translateZ(14px)`,
        }}
      >
        <div className="hud-panel pointer-events-auto px-4 py-2.5 rounded-2xl flex items-center justify-between gap-4">
          <VisionLogo onClick={() => onSelectTab('home')} />

          {/* 5-Tab Menu: Mouse Click + Keys 1 to 5 */}
          <nav
            aria-label="Glasses Interface Menu"
            className="flex items-center gap-1 p-1 rounded-xl bg-surface-subtle border border-border-subtle"
          >
            {GLASSES_MENU_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-accent text-white shadow-xs'
                      : 'text-secondary hover:text-primary hover:bg-surface/60'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded text-[10px] font-mono flex items-center justify-center ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-surface border border-border-subtle text-muted'
                    }`}
                  >
                    {item.keyHint}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right HUD Utility Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onTogglePeek3D}
              title="Hide panels to look freely at the 3D Space Classroom"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface border border-border-subtle text-xs font-semibold text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {peek3DOnly ? (
                <>
                  <Eye className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>Show UI</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Peek 3D</span>
                </>
              )}
            </button>

            <ThemeToggle className="hidden lg:inline-flex" />

            <button
              type="button"
              onClick={onOpenPlainView}
              className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface border border-border-subtle text-xs font-semibold text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Plain View
            </button>

            <button
              type="button"
              onClick={onTakeOff}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-slate-950 dark:bg-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Take off</span>
            </button>
          </div>
        </div>
      </header>

      {/* TRANSPARENT OPTICAL BANNER PANEL FOR HOME (1), ROADMAP (4), ABOUT (5) */}
      {!peek3DOnly && isCenteredCardTab && (
        <main
          className="flex-1 flex items-center justify-center py-4 min-h-0 transition-transform duration-150 ease-out"
          style={{
            transform: prefersReducedMotion
              ? undefined
              : `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(18px)`,
          }}
        >
          <div className="hud-panel pointer-events-auto max-w-4xl w-full max-h-[calc(100vh-11rem)] overflow-y-auto rounded-2xl p-6 sm:p-7">
            {/* TAB 1: HOME */}
            {activeTab === 'home' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-secondary">
                    <span>1 · Home</span>
                    <span aria-hidden="true">·</span>
                    <span>Transparent Optical HUD · Space Backdrop</span>
                  </div>
                  <StatusLabel status="Working now" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-4">
                    <h1
                      className="font-display text-3xl sm:text-4xl font-bold text-primary tracking-tight"
                      style={{ textWrap: 'balance' }}
                    >
                      {VISION_LABS_BRAND.headline}
                    </h1>
                    <p className="text-sm sm:text-base text-primary/90 leading-relaxed">
                      {VISION_LABS_BRAND.tagline}
                    </p>
                    <p className="text-xs sm:text-sm text-secondary leading-relaxed">
                      The 3D orbital room sits live behind this transparent frame. Enter the Classroom (Key 2) to walk with WASD, turn your head, click the board or objects, and hear classmate voices change loudness by distance.
                    </p>

                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectTab('classroom')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <School className="w-4 h-4" aria-hidden="true" />
                        <span>Enter 3D Classroom (Key 2)</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectTab('environments')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-subtle hover:bg-surface border border-border-subtle text-primary text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Sparkles className="w-4 h-4 text-accent" aria-hidden="true" />
                        <span>Switch Environments (Key 3)</span>
                      </button>
                    </div>
                  </div>

                  {/* Transparent Inner Card: Honest Working vs Concept */}
                  <div className="lg:col-span-5 p-5 rounded-xl bg-surface-subtle border border-border-subtle space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-display font-bold text-primary">
                        Honest Scope Summary
                      </span>
                      <Glasses className="w-4 h-4 text-accent" aria-hidden="true" />
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="p-3 rounded-lg bg-surface border border-border-subtle space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-primary">3D Room &amp; Voice Distance</span>
                          <StatusLabel status="Working now" />
                        </div>
                        <p className="text-secondary leading-relaxed">
                          WASD movement, clickable objects, Space/Classroom/Grassland/Mountains worlds, and click-gated Web Audio run live in your browser.
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-surface border border-border-subtle space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-primary">Glasses Hardware &amp; Live Sync</span>
                          <StatusLabel status="Concept" />
                        </div>
                        <p className="text-secondary leading-relaxed">
                          Smart-glasses frames are simulated on screen; real multi-person joining needs a server later.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: ROADMAP */}
            {activeTab === 'roadmap' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-mono text-secondary">
                    4 · Roadmap — Hardware &amp; Software Steps
                  </div>
                  <StatusLabel status="Concept" />
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary">
                    From Browser Today to Everyday Glasses
                  </h2>
                  <p className="text-sm text-secondary">
                    No invented release timelines or metrics—just the real progression from browser classrooms to lightweight eyewear.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {ROADMAP_STEPS.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="p-4 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono text-muted tabular-nums">
                            {step.stepNumber}
                          </span>
                          <StatusLabel status={step.status} />
                        </div>
                        <h3 className="font-display text-lg font-bold text-primary">
                          {step.title}
                        </h3>
                        <p className="text-xs text-primary/85 leading-relaxed">{step.summary}</p>
                      </div>
                      <p className="pt-2 border-t border-border-subtle text-[11px] text-secondary leading-relaxed">
                        {step.whyThisStep}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: ABOUT VISION LABS */}
            {activeTab === 'about' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-mono text-secondary">
                    5 · About Vision Labs &amp; Contact
                  </div>
                  <StatusLabel status="Working now" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {WHAT_WORKS_TODAY.map((item) => (
                    <div
                      key={item.title}
                      className="p-4 rounded-xl bg-surface-subtle border border-border-subtle space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-primary">
                          {item.title}
                        </span>
                        <StatusLabel status={item.status} />
                      </div>
                      <p className="text-xs text-secondary leading-relaxed">{item.detail}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-3 border-t border-border-subtle">
                  <div className="lg:col-span-5 space-y-3">
                    <div className="text-xs font-mono text-muted">Who We Are</div>
                    <h3 className="font-display text-xl font-bold text-primary">
                      {FOUNDER_PROFILE.name}
                    </h3>
                    <div className="text-xs font-mono text-accent">{FOUNDER_PROFILE.role}</div>
                    <p className="text-xs sm:text-sm text-secondary leading-relaxed">
                      {FOUNDER_PROFILE.bio}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={`mailto:${FOUNDER_PROFILE.email}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border-subtle text-xs font-mono text-primary hover:border-border-hover"
                      >
                        <Mail className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                        <span>{FOUNDER_PROFILE.email}</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-subtle border border-border-subtle text-xs font-semibold text-secondary hover:text-primary cursor-pointer"
                      >
                        {copiedEmail ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-1">
                      {FOUNDER_PROFILE.socialLinks.map((social) => (
                        <a
                          key={social.name}
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:text-primary"
                        >
                          <span>{social.name}</span>
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="p-4 rounded-xl bg-surface-subtle border border-border-subtle">
                      {formSubmitted ? (
                        <div className="py-6 text-center space-y-2.5">
                          <Check className="w-5 h-5 text-emerald-500 mx-auto" aria-hidden="true" />
                          <div className="font-display text-base font-bold text-primary">
                            Message ready for Vision Labs
                          </div>
                          <p className="text-xs text-secondary max-w-sm mx-auto">
                            Thank you, {formState.name}. Feel free to write directly anytime at{' '}
                            <a
                              href={`mailto:${FOUNDER_PROFILE.email}`}
                              className="text-accent underline"
                            >
                              {FOUNDER_PROFILE.email}
                            </a>
                            .
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setFormSubmitted(false);
                              setFormState({ name: '', email: '', message: '' });
                            }}
                            className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                          >
                            Send another message
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleContactSubmit} className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              required
                              value={formState.name}
                              onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                              placeholder="Your name"
                              className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-primary focus:outline-none focus:border-accent"
                            />
                            <input
                              type="email"
                              required
                              value={formState.email}
                              onChange={(e) =>
                                setFormState({ ...formState, email: e.target.value })
                              }
                              placeholder="you@example.com"
                              className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-primary focus:outline-none focus:border-accent"
                            />
                          </div>
                          <textarea
                            rows={2}
                            required
                            value={formState.message}
                            onChange={(e) =>
                              setFormState({ ...formState, message: e.target.value })
                            }
                            placeholder="Write to Aaditya Acharya (investor, developer, or teacher inquiry)..."
                            className="w-full px-3 py-2 rounded-lg bg-surface border border-border-subtle text-xs text-primary focus:outline-none focus:border-accent resize-none"
                          />
                          <button
                            type="submit"
                            className="w-full py-2 px-4 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Send Note to Vision Labs</span>
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      {/* OPEN 3D DOCK FOR CLASSROOM (Key 2) — Movement, Interactive Board & Spatial Voice Distance */}
      {!peek3DOnly && activeTab === 'classroom' && (
        <main className="flex-1 flex items-end justify-between gap-4 py-3 min-h-0">
          {/* Bottom-Left Transparent Room & Environment Dock */}
          <div className="hud-panel pointer-events-auto max-w-xs w-full rounded-2xl p-4 space-y-3 mb-7">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-secondary">2 · Classroom</span>
              <StatusLabel status="Working now" />
            </div>

            <div className="text-xs text-primary/90 leading-relaxed">
              Walk with <span className="font-mono font-bold text-primary">W A S D</span>, drag the
              3D room to look around (or press <span className="font-mono">← / →</span>), and click
              the board, prism, tablet, or peers.
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ENVIRONMENT_OPTIONS.map((env) => {
                const selected = activeEnvironment === env.id;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => onSelectEnvironment(env.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-accent text-white'
                        : 'bg-surface-subtle text-secondary hover:text-primary border border-border-subtle'
                    }`}
                  >
                    {env.name}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1 border-t border-border-subtle">
              <button
                type="button"
                onClick={onAdvanceBoard}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface border border-border-subtle text-[11px] font-semibold text-primary transition-colors cursor-pointer whitespace-nowrap"
              >
                <Presentation className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>Next Slide ({currentSlide.slideNumber})</span>
              </button>

              <button
                type="button"
                onClick={onResetRoomPosition}
                title="Reset position (Key R)"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface border border-border-subtle text-[11px] font-semibold text-secondary hover:text-primary transition-colors cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Bottom-Right Live Demo Classmates Voice Distance Panel (Stage 6) */}
          <div className="hud-panel pointer-events-auto max-w-sm w-full rounded-2xl p-4 space-y-3 mb-7">
            {inspection ? (
              <div className="p-3 rounded-xl bg-surface-subtle border border-accent/50 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-display font-bold text-primary">
                      {inspection.title}
                    </div>
                    <div className="text-[11px] font-mono text-accent">{inspection.subtitle}</div>
                  </div>
                  <button
                    type="button"
                    onClick={onClearInspection}
                    aria-label="Close object details"
                    className="p-1 rounded hover:bg-surface text-muted hover:text-primary cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-secondary leading-relaxed">{inspection.detail}</p>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-xs font-display font-bold text-primary block">
                  Voice Distance (Web Audio)
                </span>
                <span className="text-[10px] font-mono text-secondary block">
                  Walk closer to hear louder · Click-started
                </span>
              </div>

              <button
                type="button"
                onClick={onToggleVoices}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  voiceActive
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-accent hover:bg-accent-hover text-white'
                }`}
              >
                {voiceActive ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Voices On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Enable Voices</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-2">
              {DEMO_CLASSMATES.map((peer) => {
                const dist = distances[peer.id] ?? 0;
                const level = computePerceivedVoiceLevel(dist);
                const percent = Math.round(level * 100);
                return (
                  <div
                    key={peer.id}
                    className="px-2.5 py-2 rounded-lg bg-surface-subtle border border-border-subtle space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: peer.shirtColor }}
                        />
                        <span className="font-semibold text-primary truncate">{peer.name}</span>
                        <span className="text-[10px] font-mono text-muted shrink-0">
                          {peer.badge}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums shrink-0">
                        <span className="text-secondary">{dist.toFixed(1)} m</span>
                        <span className="text-accent font-semibold">{percent}%</span>
                      </div>
                    </div>

                    {/* Visual Distance Loudness Meter */}
                    <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
                      <div
                        className="h-full transition-all duration-100 rounded-full"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: voiceActive ? peer.shirtColor : '#64748b',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-border-subtle text-[11px] text-secondary">
              <span>Live joining needs a server later</span>
              <StatusLabel status="Concept" />
            </div>
          </div>
        </main>
      )}

      {/* OPEN HORIZON BOTTOM DOCK FOR ENVIRONMENTS (Key 3) */}
      {!peek3DOnly && activeTab === 'environments' && (
        <main className="flex-1 flex items-end justify-center py-3 min-h-0">
          <div className="hud-panel pointer-events-auto max-w-5xl w-full rounded-2xl p-4 sm:p-5 space-y-3 mb-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-secondary">
                  3 · Environments — Active: {currentEnvMeta.name} (Walk around with WASD)
                </div>
                <h2 className="font-display text-lg font-bold text-primary">
                  Switch the World Around the Classroom
                </h2>
              </div>
              <StatusLabel status="Working now" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ENVIRONMENT_OPTIONS.map((env) => {
                const selected = activeEnvironment === env.id;
                const Icon =
                  env.id === 'space'
                    ? Sparkles
                    : env.id === 'classroom'
                    ? School
                    : env.id === 'grassland'
                    ? Trees
                    : Mountain;

                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => onSelectEnvironment(env.id)}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      selected
                        ? 'bg-surface border-accent ring-1 ring-accent/50'
                        : 'bg-surface-subtle border-border-subtle hover:border-border-hover'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`w-4 h-4 ${selected ? 'text-accent' : 'text-secondary'}`}
                          aria-hidden="true"
                        />
                        <span className="font-display text-sm font-bold text-primary">
                          {env.name}
                        </span>
                      </div>
                      <StatusLabel status={env.status} />
                    </div>
                    <p className="text-[11px] text-secondary leading-relaxed line-clamp-2">
                      {env.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </main>
      )}

      {/* Quiet Bottom Hint Bar Inside Glasses */}
      <footer className="max-w-6xl w-full mx-auto flex items-center justify-end text-[11px] font-mono text-secondary">
        <div className="hud-panel pointer-events-auto px-3 py-1 rounded-lg">
          {isOpenRoomTab || peek3DOnly
            ? 'WASD walk · Drag 3D view to look · Keys 1–5 switch views · R reset'
            : 'Keys 1–5 switch views · Press 2 to walk & hear spatial voices'}
        </div>
      </footer>
    </div>
  );
};

export default GlassesHud;
