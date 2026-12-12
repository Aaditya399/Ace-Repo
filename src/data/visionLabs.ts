import {
  DemoClassmate,
  EnvironmentOption,
  FeatureStatus,
  RoadmapStep,
  SocialLinkItem,
  TechnicalChoiceNote,
  VisionMenuItem,
} from '../types/vision';

export const VISION_LABS_BRAND = {
  companyName: 'Vision Labs',
  glassesModelName: 'Vision One (Placeholder Frame)',
  headline: 'A classroom without walls.',
  tagline:
    'Vision Labs is building a shared 3D classroom for smart glasses and XR: people join as avatars, hear who is near them, and change the environment around them.',
  simulatedBadgeText: 'Simulated glasses view',
  mobileNoticeTitle: 'Best viewed on a laptop',
  mobileNoticeBody:
    'This experience uses WASD keys and mouse look inside a 3D room (designed for 1366x768 and 1920x1080 laptops). You can still read everything or open the plain view below.',
  serverScopeNote:
    'Demo characters run locally in your browser today. Real multi-person joining comes later because it needs a live server.',
};

export const GLASSES_MENU_ITEMS: VisionMenuItem[] = [
  {
    id: 'home',
    keyHint: '1',
    label: 'Home',
    status: 'Working now',
    shortNote: 'Overview and what is real today',
  },
  {
    id: 'classroom',
    keyHint: '2',
    label: 'Classroom',
    status: 'Working now',
    shortNote: '3D room, WASD movement, demo classmates & audio distance',
  },
  {
    id: 'environments',
    keyHint: '3',
    label: 'Environments',
    status: 'Working now',
    shortNote: 'Switch between Classroom, Grassland, and Mountains',
  },
  {
    id: 'roadmap',
    keyHint: '4',
    label: 'Roadmap',
    status: 'Concept',
    shortNote: 'Web -> Headset -> Glasses -> Everyday glasses',
  },
  {
    id: 'about',
    keyHint: '5',
    label: 'About',
    status: 'Working now',
    shortNote: 'Vision Labs, what works today, founder & contact',
  },
];

export const ENVIRONMENT_OPTIONS: EnvironmentOption[] = [
  {
    id: 'space',
    name: 'Space',
    status: 'Working now',
    description:
      'An open orbital observatory beneath deep stars and cosmic horizon glow—built as a calm classroom without walls.',
    skyColorLight: '#e0e7ff',
    skyColorDark: '#040714',
    groundColor: '#0f172a',
    accentHex: '#3b82f6',
  },
  {
    id: 'classroom',
    name: 'Classroom',
    status: 'Working now',
    description:
      'A calm indoor study room with a front shared-style board, warm desk light, and clean spatial boundaries.',
    skyColorLight: '#edf2f7',
    skyColorDark: '#0f1624',
    groundColor: '#cbd5e1',
    accentHex: '#2563eb',
  },
  {
    id: 'grassland',
    name: 'Grassland',
    status: 'Working now',
    description:
      'An open green meadow under bright daylight so your study group keeps the same board and voices without indoor walls.',
    skyColorLight: '#dff1ff',
    skyColorDark: '#122238',
    groundColor: '#6da36c',
    accentHex: '#16a34a',
  },
  {
    id: 'mountains',
    name: 'Mountains',
    status: 'Working now',
    description:
      'High-altitude alpine ridges and crisp sky light, showing how the same room can move anywhere instantly.',
    skyColorLight: '#e2ebf7',
    skyColorDark: '#0c1322',
    groundColor: '#7c8ba1',
    accentHex: '#4f46e5',
  },
];

export const DEMO_CLASSMATES: DemoClassmate[] = [
  {
    id: 'mentor-aya',
    name: 'Maya (Guide)',
    roleLabel: 'Standing near the front board',
    badge: 'Demo character',
    topic: 'Walk near the front board to test object focus and spatial presence.',
    position: [-1.9, 0, -3.6],
    shirtColor: '#2563eb',
    baseFrequencyHz: 220,
  },
  {
    id: 'peer-rohan',
    name: 'Rohan (Peer)',
    roleLabel: 'Standing beside the right study desk',
    badge: 'Demo character',
    topic: 'Checking how classroom notes stay anchored when the world changes.',
    position: [2.4, 0, -1.2],
    shirtColor: '#0f766e',
    baseFrequencyHz: 277.18,
  },
  {
    id: 'peer-sana',
    name: 'Sana (Peer)',
    roleLabel: 'Standing in the foreground study circle',
    badge: 'Demo character',
    topic: 'Comparing indoor room scale against open Grassland and Mountains.',
    position: [-2.1, 0, 1.4],
    shirtColor: '#7c3aed',
    baseFrequencyHz: 329.63,
  },
];

export const BOARD_SLIDES = [
  {
    id: 'welcome',
    slideNumber: 'Slide 1 / 3',
    title: 'Welcome to Vision Labs',
    subtitle: 'First-Person Browser Classroom (Working now)',
    bullets: [
      'Walk around with W A S D keys',
      'Drag anywhere to look · Arrow Left/Right turns',
      'Click this board, prism, notebook, or peers',
    ],
  },
  {
    id: 'environments',
    slideNumber: 'Slide 2 / 3',
    title: 'A Classroom Without Walls',
    subtitle: 'Instant Environment Switching (Working now)',
    bullets: [
      'Classroom: focused indoor acoustic studio',
      'Grassland: open meadow with natural sky',
      'Mountains: alpine ridge horizon around you',
    ],
  },
  {
    id: 'audio-preview',
    slideNumber: 'Slide 3 / 3',
    title: 'Next Up: Spatial Voice Distance',
    subtitle: 'Local Web Audio Demo (Stage 6)',
    bullets: [
      'Walk closer to Maya, Rohan, or Sana',
      'Real Web Audio starts only after your click',
      'Live multi-person joining needs a server later',
    ],
  },
];

export const ROADMAP_STEPS: RoadmapStep[] = [
  {
    stepNumber: '01',
    title: 'Web',
    status: 'Working now',
    summary:
      'Runs straight inside a normal laptop browser using WebGL and Web Audio. No downloads, no accounts.',
    whyThisStep:
      'Anyone—student, teacher, or investor—can test spatial sound and 3D rooms today on hardware they already own.',
  },
  {
    stepNumber: '02',
    title: 'Headset',
    status: 'Concept',
    summary:
      'Full-scale immersive classrooms with stereoscopic depth and natural head tracking inside standalone XR headsets.',
    whyThisStep:
      'Tests full room comfort and hand/board interactions while everyday glasses optics are still maturing.',
  },
  {
    stepNumber: '03',
    title: 'Glasses',
    status: 'Concept',
    summary:
      'Lightweight optical smart glasses that project floating study panels and spatial audio over your real desk.',
    whyThisStep:
      'Removes the heavy visor so learners stay comfortable for full 60-minute classes.',
  },
  {
    stepNumber: '04',
    title: 'Everyday glasses',
    status: 'Concept',
    summary:
      'Normal prescription-weight frames that let you step into a shared learning space anytime you put them on.',
    whyThisStep:
      'The classroom stops being a separate screen you stare at and becomes part of everyday life.',
  },
];

export interface WorkingItem {
  title: string;
  status: FeatureStatus;
  detail: string;
}

export const WHAT_WORKS_TODAY: WorkingItem[] = [
  {
    title: 'Simulated Glasses & Browser 3D Classroom',
    status: 'Working now',
    detail:
      'The interactive desk, putting-on sequence, WASD room navigation, switchable environments, and click-gated Web Audio distance demo all run live in your browser.',
  },
  {
    title: 'Lernex (AI Learning & Progress Foundation)',
    status: 'Working now',
    detail:
      'Built by Aaditya Acharya prior to Vision Labs—an existing study tracker with transcript comprehension and structured study milestones that informs how Vision Labs organizes lessons.',
  },
  {
    title: 'Multi-Person Live Joining',
    status: 'Concept',
    detail:
      'Joining the same 3D room with real remote classmates requires a multiplayer server and voice relay, which comes in a later stage.',
  },
  {
    title: 'Physical Vision One Smart Glasses Hardware',
    status: 'Concept',
    detail:
      'The glasses shown in Scene 1 are a visual hardware simulation. No physical hardware is manufactured or shipping yet.',
  },
];

export const FOUNDER_PROFILE = {
  name: 'Aaditya Acharya',
  role: 'Founder & Solo Builder, Vision Labs',
  email: 'aadityaacharya399@gmail.com',
  bio: 'Aaditya Acharya is an independent software builder and student focused on calm, human-centered learning tools. After building Lernex to help learners track real study progress, he started Vision Labs to explore how 3D space and natural audio can replace flat video-call classrooms.',
  socialLinks: [
    {
      name: 'GitHub',
      handle: '@Aaditya399',
      url: 'https://github.com/Aaditya399',
    },
    {
      name: 'LinkedIn',
      handle: 'Aaditya Acharya',
      url: 'https://www.linkedin.com/in/aaditya-acharya-6798793b0?utm_source=share_via&utm_content=profile&utm_medium=member_android',
    },
    {
      name: 'X',
      handle: '@990Aaditya',
      url: 'https://x.com/990Aaditya',
    },
    {
      name: 'Instagram',
      handle: '@aadityaa.with',
      url: 'https://www.instagram.com/aadityaa.with?obrf=NjBidHkyd2J2NWpu',
    },
    {
      name: 'Facebook',
      handle: 'Aaditya Acharya',
      url: 'https://www.facebook.com/share/1E47XX4ZPu/',
    },
  ] as SocialLinkItem[],
};

export const ARCHITECTURE_NOTES: TechnicalChoiceNote[] = [
  {
    title: 'HTML interface over the 3D scene',
    choice: 'Sharp HTML + Tailwind panels layered on top of the WebGL canvas',
    whyInPlainWords:
      'Text drawn inside a 3D texture often looks blurry on 1366x768 laptop screens. Real HTML stays razor-sharp, works with screen readers, and responds fast to mouse and keyboard.',
  },
  {
    title: 'Placeholder glasses with Blender-ready part names',
    choice: 'Grouped meshes named Frame, LensL, LensR, ArmL, and ArmR',
    whyInPlainWords:
      'When your custom glasses.glb is ready from Blender, each named part swaps right into the existing GSAP animation without rewriting how the arms open.',
  },
  {
    title: 'Single 3D canvas + loading guard + plain fallback',
    choice: 'One React Three Fiber stage with WebGL detection and plain HTML mode',
    whyInPlainWords:
      'Running multiple 3D canvases slows down laptops and can crash browser memory. One stage keeps loading fast, and a plain HTML fallback ensures everyone can still read and test the site.',
  },
  {
    title: 'Click-started Web Audio proximity sound',
    choice: 'Web Audio API distance gain unlocked only after a user click',
    whyInPlainWords:
      'Browsers block sound until you click a button. Once clicked, we compute distance to each demo classmate in real time so nearby voices sound louder.',
  },
];
