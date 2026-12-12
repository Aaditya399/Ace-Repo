import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  Glasses,
  Mail,
  Mountain,
  RotateCcw,
  School,
  Send,
  Trees,
  Volume2,
} from 'lucide-react';
import {
  DEMO_CLASSMATES,
  ENVIRONMENT_OPTIONS,
  FOUNDER_PROFILE,
  GLASSES_MENU_ITEMS,
  ROADMAP_STEPS,
  VISION_LABS_BRAND,
  WHAT_WORKS_TODAY,
} from '../data/visionLabs';
import { EnvironmentId, GlassesMenuTab } from '../types/vision';
import StatusLabel from './StatusLabel';
import VisionLogo from './VisionLogo';
import ThemeToggle from './ThemeToggle';

interface GlassesHudProps {
  activeTab: GlassesMenuTab;
  onSelectTab: (tab: GlassesMenuTab) => void;
  activeEnvironment: EnvironmentId;
  onSelectEnvironment: (env: EnvironmentId) => void;
  onTakeOff: () => void;
  onOpenPlainView: () => void;
  prefersReducedMotion: boolean;
}

/**
 * Scene 3: Inside the Glasses — Floating Glass HTML Interface
 * -----------------------------------------------------------
 * Sharp HTML panels layered over the live 3D scene with subtle CSS 3D
 * perspective depth, mouse + keys 1-5 navigation, "Take off" reverse action,
 * "Peek 3D" collapse toggle, and strict Working now / Concept labels.
 */
export const GlassesHud: React.FC<GlassesHudProps> = ({
  activeTab,
  onSelectTab,
  activeEnvironment,
  onSelectEnvironment,
  onTakeOff,
  onOpenPlainView,
  prefersReducedMotion,
}) => {
  const [peek3DOnly, setPeek3DOnly] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [formState, setFormState] = useState({ name: '', email: '', message: '' });
  const [formSubmitted, setFormSubmitted] = useState(false);

  // Subtle 3D spatial tilt on floating HUD planes following pointer when motion is enabled
  useEffect(() => {
    if (prefersReducedMotion) {
      setTilt({ rx: 0, ry: 0 });
      return;
    }

    const handleMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      setTilt({
        rx: -ny * 2.4,
        ry: nx * 3.0,
      });
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [prefersReducedMotion]);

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

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between px-6 py-5"
      style={{ perspective: '1250px' }}
    >
      {/* Top Floating Spatial Glass Dock */}
      <header
        className="max-w-6xl w-full mx-auto transition-transform duration-150 ease-out"
        style={{
          transform: prefersReducedMotion
            ? undefined
            : `rotateX(${(tilt.rx * 0.45).toFixed(2)}deg) rotateY(${(tilt.ry * 0.45).toFixed(
                2
              )}deg) translateZ(18px)`,
        }}
      >
        <div
          className="hud-panel pointer-events-auto px-4 py-2.5 rounded-2xl flex items-center justify-between gap-4 shadow-lg"
          style={{
            boxShadow:
              '0 14px 36px -10px rgba(15, 23, 42, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
          }}
        >
          <VisionLogo onClick={() => onSelectTab('home')} />

          {/* 5-Tab Menu: Mouse Click + Keys 1 to 5 */}
          <nav
            aria-label="Glasses Interface Menu"
            className="flex items-center gap-1 p-1 rounded-xl bg-surface-subtle/90 border border-border-subtle"
          >
            {GLASSES_MENU_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    if (peek3DOnly) setPeek3DOnly(false);
                  }}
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
              onClick={() => setPeek3DOnly((prev) => !prev)}
              title="Toggle HUD panel to look freely at the 3D depth scene"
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Take off</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Spatial Content Floating Panel (Layered in 3D Depth) */}
      {!peek3DOnly && (
        <main
          className="flex-1 flex items-center justify-center py-4 min-h-0 transition-transform duration-150 ease-out"
          style={{
            transform: prefersReducedMotion
              ? undefined
              : `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(24px)`,
          }}
        >
          <div
            className="hud-panel pointer-events-auto max-w-4xl w-full max-h-[calc(100vh-11rem)] overflow-y-auto rounded-2xl p-6 sm:p-7"
            style={{
              boxShadow:
                '0 26px 60px -15px rgba(15, 23, 42, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
            }}
          >
            {/* TAB 1: HOME */}
            {activeTab === 'home' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-muted">
                    <span>1 · Home</span>
                    <span aria-hidden="true">·</span>
                    <span>Press keys 1–5 to switch panels</span>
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
                    <p className="text-sm sm:text-base text-secondary leading-relaxed">
                      {VISION_LABS_BRAND.tagline}
                    </p>
                    <p className="text-xs sm:text-sm text-muted leading-relaxed">
                      What you are wearing right now is a simulated smart-glasses lens view built in pure WebGL + sharp HTML. Move your mouse to feel the 3D spatial depth behind this panel, or jump into the classroom and environments tabs.
                    </p>

                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectTab('classroom')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <School className="w-4 h-4" aria-hidden="true" />
                        <span>Open Classroom (Key 2)</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectTab('environments')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-subtle hover:bg-surface border border-border-subtle text-primary text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Trees className="w-4 h-4 text-accent" aria-hidden="true" />
                        <span>Switch Environments (Key 3)</span>
                      </button>
                    </div>
                  </div>

                  {/* Depth Layer Card: Real Browser vs Simulated Hardware */}
                  <div
                    className="lg:col-span-5 p-5 rounded-xl bg-surface-subtle border border-border-subtle space-y-3.5"
                    style={{
                      boxShadow: '0 10px 24px -10px rgba(15, 23, 42, 0.2)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-display font-bold text-primary">
                        Honest Scope Summary
                      </span>
                      <Glasses className="w-4 h-4 text-accent" aria-hidden="true" />
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="p-3 rounded-lg bg-surface border border-border-subtle space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-primary">Browser 3D &amp; Audio</span>
                          <StatusLabel status="Working now" />
                        </div>
                        <p className="text-secondary leading-relaxed">
                          3D room depth, switchable environments, and distance-based browser sound run live without logins.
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

            {/* TAB 2: CLASSROOM */}
            {activeTab === 'classroom' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-muted">
                    <span>2 · Classroom</span>
                    <span aria-hidden="true">·</span>
                    <span>Active scene: {currentEnvMeta.name}</span>
                  </div>
                  <StatusLabel status="Working now" />
                </div>

                <div className="space-y-2">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary">
                    First-Person 3D Classroom
                  </h2>
                  <p className="text-sm text-secondary leading-relaxed max-w-2xl">
                    Look behind this panel to see the spatial study podium, front shared-style board silhouette, and depth horizon. In Stage 5 we will unlock free WASD walking and mouse-look across the room, followed by distance-based Web Audio voices in Stage 6.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {DEMO_CLASSMATES.map((peer) => (
                    <div
                      key={peer.id}
                      className="p-4 rounded-xl bg-surface-subtle border border-border-subtle space-y-1.5"
                      style={{
                        boxShadow: '0 8px 20px -10px rgba(15, 23, 42, 0.16)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted">
                        <span>{peer.badge}</span>
                        <Volume2 className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      </div>
                      <div className="font-display font-bold text-sm text-primary">{peer.name}</div>
                      <div className="text-xs text-muted">{peer.roleLabel}</div>
                      <p className="text-xs text-secondary leading-relaxed pt-1">{peer.topic}</p>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-surface-subtle border border-border-subtle flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-secondary">{VISION_LABS_BRAND.serverScopeNote}</span>
                  <div className="flex items-center gap-3">
                    <StatusLabel status="Concept" />
                    <button
                      type="button"
                      onClick={() => setPeek3DOnly(true)}
                      className="px-3 py-1.5 rounded-lg bg-accent text-white font-semibold hover:bg-accent-hover transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Inspect 3D Space
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: ENVIRONMENTS */}
            {activeTab === 'environments' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-mono text-muted">
                    3 · Environments — Live 3D Backdrop Switcher
                  </div>
                  <StatusLabel status="Working now" />
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary">
                    Change the World Around the Class
                  </h2>
                  <p className="text-sm text-secondary">
                    Select any environment below—the 3D depth lighting, landmarks, and horizon behind your glasses update immediately.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {ENVIRONMENT_OPTIONS.map((env) => {
                    const selected = activeEnvironment === env.id;
                    const Icon =
                      env.id === 'classroom'
                        ? School
                        : env.id === 'grassland'
                        ? Trees
                        : Mountain;

                    return (
                      <button
                        key={env.id}
                        type="button"
                        onClick={() => onSelectEnvironment(env.id)}
                        className={`text-left p-5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                          selected
                            ? 'bg-surface border-accent ring-1 ring-accent/40'
                            : 'bg-surface-subtle border-border-subtle hover:border-border-hover'
                        }`}
                        style={{
                          boxShadow: selected
                            ? '0 14px 28px -10px rgba(37, 99, 235, 0.25)'
                            : undefined,
                        }}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <Icon
                              className={`w-5 h-5 ${selected ? 'text-accent' : 'text-secondary'}`}
                              aria-hidden="true"
                            />
                            <StatusLabel status={env.status} />
                          </div>
                          <div className="font-display text-lg font-bold text-primary">
                            {env.name}
                          </div>
                          <p className="text-xs text-secondary leading-relaxed">{env.description}</p>
                        </div>
                        <div className="text-xs font-mono font-semibold text-accent">
                          {selected ? 'Active right now' : 'Switch to ' + env.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 4: ROADMAP */}
            {activeTab === 'roadmap' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-mono text-muted">
                    4 · Roadmap — Hardware &amp; Software Steps
                  </div>
                  <StatusLabel status="Concept" />
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary">
                    From Browser Today to Everyday Glasses
                  </h2>
                  <p className="text-sm text-secondary">
                    No fake release dates or invented hardware numbers—just the clear order from browser software to lightweight eyewear.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {ROADMAP_STEPS.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="p-4 rounded-xl bg-surface-subtle border border-border-subtle flex flex-col justify-between gap-3"
                      style={{
                        boxShadow: '0 8px 18px -10px rgba(15, 23, 42, 0.16)',
                      }}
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
                        <p className="text-xs text-secondary leading-relaxed">{step.summary}</p>
                      </div>
                      <p className="pt-2 border-t border-border-subtle text-[11px] text-muted leading-relaxed">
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
                  <div className="text-xs font-mono text-muted">
                    5 · About Vision Labs &amp; Contact
                  </div>
                  <StatusLabel status="Working now" />
                </div>

                {/* What works today vs Concept */}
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

                {/* Founder Bio + Contact Form */}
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

      {/* Quiet Bottom Hint Bar Inside Glasses */}
      <footer className="max-w-6xl w-full mx-auto flex items-center justify-end text-[11px] font-mono text-muted">
        <div className="hud-panel pointer-events-auto px-3 py-1 rounded-lg">
          Keys 1–5 switch views · Move mouse for 3D depth
        </div>
      </footer>
    </div>
  );
};

export default GlassesHud;
