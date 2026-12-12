export type FeatureStatus = 'Working now' | 'Concept';

export type GlassesExperienceStage = 'desk' | 'putting-on' | 'inside' | 'taking-off';

export type GlassesMenuTab = 'home' | 'classroom' | 'environments' | 'roadmap' | 'about';

export type EnvironmentId = 'space' | 'classroom' | 'grassland' | 'mountains';

export interface VisionMenuItem {
  id: GlassesMenuTab;
  keyHint: '1' | '2' | '3' | '4' | '5';
  label: string;
  status: FeatureStatus;
  shortNote: string;
}

export interface EnvironmentOption {
  id: EnvironmentId;
  name: string;
  status: FeatureStatus;
  description: string;
  skyColorLight: string;
  skyColorDark: string;
  groundColor: string;
  accentHex: string;
}

export interface DemoClassmate {
  id: string;
  name: string;
  roleLabel: string;
  badge: 'Demo character';
  topic: string;
  position: [number, number, number];
  shirtColor: string;
  baseFrequencyHz: number;
}

export interface RoadmapStep {
  stepNumber: string;
  title: string;
  status: FeatureStatus;
  summary: string;
  whyThisStep: string;
}

export interface TechnicalChoiceNote {
  title: string;
  choice: string;
  whyInPlainWords: string;
}

export interface SocialLinkItem {
  name: 'GitHub' | 'LinkedIn' | 'X' | 'Instagram' | 'Facebook';
  handle: string;
  url: string;
}

export interface BoardSlide {
  id: string;
  slideNumber: string;
  title: string;
  subtitle: string;
  bullets: string[];
}

export interface ClassroomInspection {
  kind: 'object' | 'peer' | 'desk-prop';
  id: string;
  title: string;
  subtitle: string;
  detail: string;
  status: FeatureStatus;
}

