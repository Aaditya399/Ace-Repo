import React, { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowUpRight, Mail } from 'lucide-react';
import {
  ARCHITECTURE_NOTES,
  BOARD_SLIDES,
  ENVIRONMENT_OPTIONS,
  FOUNDER_PROFILE,
  ROADMAP_STEPS,
  VISION_LABS_BRAND,
  WHAT_WORKS_TODAY,
} from '../../data/visionLabs';
import { DEVELOPER_EXTRAS, ROOM_OBJECTS } from '../../data/roomObjects';
import StatusLabel from '../../components/StatusLabel';
import ThemeToggle from '../../components/ThemeToggle';
import type { FeatureStatus } from '../../types/vision';

const Card: React.FC<{ title: string; status?: FeatureStatus; children: React.ReactNode }> = ({
  title,
  status,
  children,
}) => (
  <div className="rounded-xl border border-border-subtle bg-surface-subtle p-4 space-y-1.5">
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-display text-sm font-bold text-primary">{title}</h3>
      {status && <StatusLabel status={status} />}
    </div>
    <div className="text-sm text-secondary leading-relaxed">{children}</div>
  </div>
);

const Chips: React.FC<{ items: string[] }> = ({ items }) => (
  <div className="flex flex-wrap gap-1.5">
    {items.map((item) => (
      <span key={item} className="rounded-md border border-border-subtle bg-surface px-2 py-0.5 text-xs font-mono text-primary">
        {item}
      </span>
    ))}
  </div>
);

const Links = () => (
  <div className="space-y-3">
    <a href={`mailto:${FOUNDER_PROFILE.email}`} className="inline-flex items-center gap-2 text-sm font-mono text-primary break-all">
      <Mail className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
      {FOUNDER_PROFILE.email}
    </a>
    <div className="flex flex-wrap gap-3">
      {FOUNDER_PROFILE.socialLinks.map((s) => (
        <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-accent">
          {s.name}
          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
        </a>
      ))}
    </div>
  </div>
);

function Developer() {
  const { skills, education, location, lookingFor, siteStack } = DEVELOPER_EXTRAS;
  const projects = WHAT_WORKS_TODAY.filter((w) => /Lernex|Classroom/.test(w.title));
  return (
    <>
      <p className="text-xs font-mono text-accent">{FOUNDER_PROFILE.role}</p>
      <p className="text-sm text-secondary leading-relaxed">{FOUNDER_PROFILE.bio}</p>
      {location && <Card title="Based in">{location}</Card>}
      {education && <Card title="Studying">{education}</Card>}
      {skills.length > 0 && <Card title="Skills"><Chips items={skills} /></Card>}
      {projects.map((p) => (
        <Card key={p.title} title={p.title} status={p.status}>{p.detail}</Card>
      ))}
      <Card title="This site is built with"><Chips items={siteStack} /></Card>
      {lookingFor && <Card title="Looking for">{lookingFor}</Card>}
      <Links />
    </>
  );
}

function body(id: string, onSelect: (id: string) => void): React.ReactNode {
  switch (id) {
    case 'astronaut':
      return <Developer />;
    case 'glasses':
      return (
        <Card title={VISION_LABS_BRAND.glassesModelName} status="Concept">
          Picking these up and putting them on is the next part being built. The classroom is on the main site today.
        </Card>
      );
    case 'notebook':
      return BOARD_SLIDES.map((s) => (
        <Card key={s.id} title={s.title}>
          <ul className="list-disc pl-4">{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
        </Card>
      ));
    case 'telescope':
      return ROADMAP_STEPS.map((s) => (
        <Card key={s.stepNumber} title={`${s.stepNumber} · ${s.title}`} status={s.status}>{s.summary}</Card>
      ));
    case 'window':
      return ENVIRONMENT_OPTIONS.map((e) => (
        <Card key={e.id} title={e.name} status={e.status}>{e.description}</Card>
      ));
    case 'phone':
      return <Links />;
    case 'mug':
      return <Card title={FOUNDER_PROFILE.name}>{FOUNDER_PROFILE.bio}</Card>;
    case 'rocket':
      return <Card title={VISION_LABS_BRAND.headline}>{VISION_LABS_BRAND.tagline}</Card>;
    case 'starchart':
      return (
        <div className="grid grid-cols-2 gap-2">
          {ROOM_OBJECTS.filter((o) => o.id !== 'starchart').map((o) => (
            <button key={o.id} type="button" onClick={() => onSelect(o.id)} className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-left text-sm font-semibold text-primary hover:border-accent cursor-pointer">
              {o.label}
            </button>
          ))}
        </div>
      );
    case 'bookshelf':
      return WHAT_WORKS_TODAY.filter((w) => w.title.startsWith('Lernex')).map((w) => (
        <Card key={w.title} title={w.title} status={w.status}>{w.detail}</Card>
      ));
    case 'keyboard':
      return ARCHITECTURE_NOTES.map((n) => <Card key={n.title} title={n.title}>{n.whyInPlainWords}</Card>);
    case 'mouse':
      return (
        <Card title="How to look around">
          Move the pointer to shift your view. Click any object, or use the buttons along the bottom, to travel there. Press Esc to come back.
        </Card>
      );
    case 'lamp':
      return (
        <Card title="Page colours">
          <p className="pb-2">Switch these pages between light and dark.</p>
          <ThemeToggle />
        </Card>
      );
    default:
      return <Card title="Empty for now">Nothing has been added to this object yet.</Card>;
  }
}

const TITLES: Record<string, string> = {
  notebook: 'Lesson notes',
  telescope: 'Roadmap',
  window: 'Environments',
  phone: 'Contact',
  mug: 'About the founder',
  rocket: 'Vision',
  starchart: 'Map of the room',
  bookshelf: 'Lernex',
  keyboard: 'How it is built',
  mouse: 'Controls',
};

export const RoomPage: React.FC<{ id: string; onClose: () => void; onSelect: (id: string) => void }> = ({
  id,
  onClose,
  onSelect,
}) => {
  const heading = useRef<HTMLHeadingElement>(null);
  const label = ROOM_OBJECTS.find((o) => o.id === id)?.label ?? id;

  useEffect(() => {
    heading.current?.focus();
  }, [id]);

  return (
    <aside
      aria-label={label}
      className="hud-panel absolute z-20 inset-x-3 bottom-16 max-h-[55%] md:inset-x-auto md:right-4 md:top-4 md:bottom-16 md:max-h-none md:w-[400px] overflow-y-auto rounded-2xl p-5 space-y-3 shadow-2xl"
    >
      <button type="button" onClick={onClose} className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-primary cursor-pointer">
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Back to room (Esc)
      </button>
      <h2 ref={heading} tabIndex={-1} className="font-display text-2xl font-bold text-primary outline-none">
        {id === 'astronaut' ? `Hi, I'm ${label.split(' ')[0]}` : (TITLES[id] ?? label)}
      </h2>
      {body(id, onSelect)}
    </aside>
  );
};

export default RoomPage;
