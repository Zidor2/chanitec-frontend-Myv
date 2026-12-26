export type ExperienceEngineMode = 'idle' | 'tutorial' | 'builder' | 'feedback';

export interface ExperienceEngineConfig {
  enabled: boolean;
  mode: ExperienceEngineMode;
  tutorialCount: number;
}

export interface ExperienceEngineAdapter {
  currentPath: string;
  isAdmin: boolean;
  isSudo?: boolean;
}

export type SelectorStrategy =
  | 'existing-id'
  | 'aria-label'
  | 'named-control'
  | 'stable-class'
  | 'text-match'
  | 'dom-path';

export type SelectorReliability = 'high' | 'medium' | 'low';
export type SelectorStatus = 'unique' | 'ambiguous' | 'missing' | 'invalid';

export interface SelectorElementSummary {
  tag: string;
  role: string | null;
  text: string | null;
}

export interface SelectorRecord {
  strategy: SelectorStrategy;
  selector: string;
  route: string;
  reliability: SelectorReliability;
  score: number;
  reason: string;
  status: SelectorStatus;
  matchCount: number;
  generatedAt: string;
  summary: SelectorElementSummary;
  fingerprint: string;
}

export interface FeedbackRecord {
  id: string;
  comment: string;
  route: string;
  selector: SelectorRecord;
  createdAt: string;
}

export type TutorialLifecycleStatus =
  | 'notStarted'
  | 'inProgress'
  | 'completed'
  | 'abandoned'
  | 'skipped';

export interface TutorialStep {
  id: string;
  title: string;
  body: string;
  type: 'information' | 'interactive';
  target?: SelectorRecord;
}

export interface TutorialDefinition {
  id: string;
  title: string;
  description: string;
  category: string;
  estimatedDurationMinutes: number;
  applicableRoutes: string[];
  version: number;
  isDemo: boolean;
  steps: TutorialStep[];
}
