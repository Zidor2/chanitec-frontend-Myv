import { TutorialDefinition } from '../types/experience-engine.types';

export const demoTutorials: TutorialDefinition[] = [
  {
    id: 'cee-player-demo',
    title: 'Tutorial Player demo',
    description: 'A three-step test of the tutorial controls, ending with a harmless dashboard refresh.',
    category: 'Demonstration',
    estimatedDurationMinutes: 1,
    applicableRoutes: [],
    version: 1,
    isDemo: true,
    steps: [
      {
        id: 'welcome',
        title: 'Welcome',
        body: 'Tutorials guide you through the page with short, focused steps.',
        type: 'information',
      },
      {
        id: 'controls',
        title: 'You are in control',
        body: 'Go back, continue, skip this step, or exit at any time. Skipping and exiting are not recorded as completion.',
        type: 'information',
      },
      {
        id: 'refresh-dashboard',
        title: 'Refresh the dashboard',
        body: 'Click Actualiser. The dashboard refresh button is the only page control available during this step.',
        type: 'interactive',
        target: {
          strategy: 'text-match',
          selector: 'button::text-hash(60bec188)',
          route: '/home',
          reliability: 'low',
          score: 45,
          reason: 'Demo target matches the existing Actualiser button text on the Chanitec home page.',
          status: 'unique',
          matchCount: 1,
          generatedAt: '2026-12-25T00:00:00.000Z',
          summary: { tag: 'button', role: 'button', text: null },
          fingerprint: 'button:div',
        },
      },
    ],
  },
];
