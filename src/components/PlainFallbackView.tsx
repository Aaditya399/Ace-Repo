import React, { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Mail,
  Send,
  Volume2,
  Glasses,
  Box,
} from 'lucide-react';
import {
  DEMO_CLASSMATES,
  ENVIRONMENT_OPTIONS,
  FOUNDER_PROFILE,
  ROADMAP_STEPS,
  VISION_LABS_BRAND,
  WHAT_WORKS_TODAY,
} from '../data/visionLabs';
import StatusLabel from './StatusLabel';
import VisionLogo from './VisionLogo';
import ThemeToggle from './ThemeToggle';

interface PlainFallbackViewProps {
  reason?: string;
  canTry3D: boolean;
  onTry3D?: () => void;
}

/**
 * Plain HTML fallback view when 3D WebGL is unavailable, fails, or when a
 * visitor prefers a lightweight non-3D reading experience.
 */
export const PlainFallbackView: React.FC<PlainFallbackViewProps> = ({
  reason,
  canTry3D,
  onTry3D,
}) => {
  const [selectedEnv, setSelectedEnv] = useState(ENVIRONMENT_OPTIONS[0].id);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [formState, setFormState] = useState({ name: '', email: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const activeEnv =
    ENVIRONMENT_OPTIONS.find((env) => env.id === selectedEnv) || ENVIRONMENT_OPTIONS[0];

  const handleCopyEmail = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(FOUNDER_PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.email.trim() || !formState.message.trim()) {
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-canvas text-primary">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-surface/95 border-b border-border-subtle">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <VisionLogo />

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-secondary">
            <a href="#plain-home" className="hover:text-primary whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#plain-classroom" className="hover:text-primary whitespace-nowrap shrink-0">
              Classroom
            </a>
            <a href="#plain-roadmap" className="hover:text-primary whitespace-nowrap shrink-0">
              Roadmap
            </a>
            <a href="#plain-about" className="hover:text-primary whitespace-nowrap shrink-0">
              About
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggle />
            {canTry3D && onTry3D && (
              <button
                type="button"
                onClick={onTry3D}
                className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Switch to 3D View
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-16">
        {reason && (
          <div className="p-4 rounded-xl bg-surface-subtle border border-border-subtle text-sm text-secondary">
            <span className="font-semibold text-primary">Plain mode active: </span>
            {reason}
          </div>
        )}

        {/* Section 1: Hero */}
        <section id="plain-home" className="space-y-5 pt-2">
          <div className="flex items-center gap-2 text-xs font-mono text-muted">
            <span>Plain HTML Mode</span>
            <span aria-hidden="true">·</span>
            <StatusLabel status="Working now" />
          </div>

          <h1
            className="font-display text-4xl sm:text-5xl font-bold text-primary tracking-tight max-w-2xl"
            style={{ textWrap: 'balance' }}
          >
            {VISION_LABS_BRAND.headline}
          </h1>

          <p className="text-base sm:text-lg text-secondary max-w-2xl leading-relaxed">
            {VISION_LABS_BRAND.tagline}
          </p>

          <div className="p-5 rounded-2xl bg-surface border border-border-subtle flex items-start gap-4 max-w-2xl">
            <Glasses className="w-5 h-5 text-accent mt-0.5 shrink-0" aria-hidden="true" />
            <div className="space-y-1 text-sm">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold text-primary">
                  {VISION_LABS_BRAND.glassesModelName}
                </span>
                <StatusLabel status="Concept" />
              </div>
              <p className="text-secondary leading-relaxed">
                In the 3D view, visitors sit at a desk, put on simulated Vision Labs smart glasses, and explore the working browser classroom from inside the lenses.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Classroom & Environments Overview */}
        <section id="plain-classroom" className="pt-10 border-t border-border-subtle space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <StatusLabel status="Working now" />
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary">
                Shared 3D Classroom &amp; Environments
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Preview environment presets"
              className="flex items-center gap-1 p-1 rounded-xl bg-surface-subtle border border-border-subtle"
            >
              {ENVIRONMENT_OPTIONS.map((env) => (
                <button
                  key={env.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedEnv === env.id}
                  onClick={() => setSelectedEnv(env.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedEnv === env.id
                      ? 'bg-surface text-primary shadow-2xs'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  {env.name}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-surface border border-border-subtle space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Box className="w-4 h-4 text-accent" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-primary">
                  {activeEnv.name} Environment
                </h3>
              </div>
              <StatusLabel status={activeEnv.status} />
            </div>
            <p className="text-sm text-secondary leading-relaxed">{activeEnv.description}</p>

            <div className="pt-3 border-t border-border-subtle space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-muted">
                <Volume2 className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>Demo characters in room (real multi-person joining is Concept / server-based)</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {DEMO_CLASSMATES.map((peer) => (
                  <div
                    key={peer.id}
                    className="p-4 rounded-xl bg-surface-subtle border border-border-subtle space-y-1.5"
                  >
                    <div className="text-xs font-mono text-muted">{peer.badge}</div>
                    <div className="font-semibold text-sm text-primary">{peer.name}</div>
                    <p className="text-xs text-secondary leading-relaxed">{peer.topic}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Roadmap */}
        <section id="plain-roadmap" className="pt-10 border-t border-border-subtle space-y-6">
          <div className="space-y-1">
            <StatusLabel status="Concept" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary">
              Roadmap: Web to Everyday Glasses
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ROADMAP_STEPS.map((step) => (
              <div
                key={step.stepNumber}
                className="p-5 rounded-2xl bg-surface border border-border-subtle flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-muted tabular-nums">
                      Step {step.stepNumber}
                    </span>
                    <StatusLabel status={step.status} />
                  </div>
                  <h3 className="font-display text-lg font-bold text-primary">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-secondary leading-relaxed">
                    {step.summary}
                  </p>
                </div>
                <p className="pt-3 border-t border-border-subtle text-xs text-muted leading-relaxed">
                  {step.whyThisStep}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: About Vision Labs, What Works Today & Contact */}
        <section id="plain-about" className="pt-10 border-t border-border-subtle space-y-10">
          <div className="space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary">
              What works today vs. Concept
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {WHAT_WORKS_TODAY.map((item) => (
                <div
                  key={item.title}
                  className="p-5 rounded-2xl bg-surface border border-border-subtle space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-base font-bold text-primary">
                      {item.title}
                    </h3>
                    <StatusLabel status={item.status} />
                  </div>
                  <p className="text-sm text-secondary leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
            <div className="lg:col-span-5 space-y-4">
              <div className="text-xs font-mono text-muted">Founder &amp; Contact</div>
              <h3 className="font-display text-2xl font-bold text-primary">
                {FOUNDER_PROFILE.name}
              </h3>
              <p className="text-xs font-mono text-secondary">{FOUNDER_PROFILE.role}</p>
              <p className="text-sm text-secondary leading-relaxed">{FOUNDER_PROFILE.bio}</p>

              <div className="pt-2 flex flex-wrap items-center gap-2">
                <a
                  href={`mailto:${FOUNDER_PROFILE.email}`}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-border-subtle text-xs font-mono text-primary hover:border-border-hover"
                >
                  <Mail className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>{FOUNDER_PROFILE.email}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-semibold text-secondary hover:text-primary cursor-pointer"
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

              <div className="flex flex-wrap gap-3 pt-2">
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
              <div className="p-6 rounded-2xl bg-surface border border-border-subtle">
                {submitted ? (
                  <div className="py-8 text-center space-y-3">
                    <Check className="w-6 h-6 text-emerald-500 mx-auto" aria-hidden="true" />
                    <h4 className="font-display text-lg font-bold text-primary">
                      Note prepared for Vision Labs
                    </h4>
                    <p className="text-sm text-secondary max-w-sm mx-auto">
                      Thank you, {formState.name}. For direct email replies, reach out anytime at{' '}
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
                        setSubmitted(false);
                        setFormState({ name: '', email: '', message: '' });
                      }}
                      className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                    >
                      Write another note
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-secondary mb-1">
                          Your name
                        </label>
                        <input
                          type="text"
                          required
                          value={formState.name}
                          onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                          placeholder="Your name"
                          className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-accent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-secondary mb-1">
                          Email address
                        </label>
                        <input
                          type="email"
                          required
                          value={formState.email}
                          onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                          placeholder="you@example.com"
                          className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-accent"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-secondary mb-1">
                        Message
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={formState.message}
                        onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                        placeholder="Investor, developer, or teacher inquiry..."
                        className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-border-subtle text-sm text-primary focus:outline-none focus:border-accent resize-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>Send Message</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default PlainFallbackView;
