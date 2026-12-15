import { SelectorRecord } from '../types/experience-engine.types';
import { TutorialDraft } from './tutorialApi';

const draftKey = 'cee-tutorial-builder-draft';
const selectionKey = 'cee-tutorial-target-selection';

export interface PendingTargetSelection {
  stepIndex: number;
  route: string;
}

export const readTutorialDraft = (): TutorialDraft | null => {
  const raw = sessionStorage.getItem(draftKey);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as TutorialDraft;
  } catch {
    sessionStorage.removeItem(draftKey);
    return null;
  }
};

export const saveTutorialDraft = (draft: TutorialDraft) => {
  sessionStorage.setItem(draftKey, JSON.stringify(draft));
};

export const clearTutorialDraft = () => {
  sessionStorage.removeItem(draftKey);
};

export const beginTargetSelection = (
  draft: TutorialDraft,
  stepIndex: number,
  route: string
) => {
  saveTutorialDraft(draft);
  sessionStorage.setItem(selectionKey, JSON.stringify({ stepIndex, route }));
  window.location.hash = `#${route}`;
};

export const readPendingTargetSelection = (): PendingTargetSelection | null => {
  const raw = sessionStorage.getItem(selectionKey);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PendingTargetSelection;
  } catch {
    sessionStorage.removeItem(selectionKey);
    return null;
  }
};

export const completeTargetSelection = (target: SelectorRecord) => {
  const pending = readPendingTargetSelection();
  const draft = readTutorialDraft();
  if (!pending || !draft || !draft.steps[pending.stepIndex]) {
    sessionStorage.removeItem(selectionKey);
    return false;
  }
  draft.steps = draft.steps.map((step, index) =>
    index === pending.stepIndex ? { ...step, target } : step
  );
  saveTutorialDraft(draft);
  sessionStorage.removeItem(selectionKey);
  window.location.hash = '#/tutorials';
  return true;
};

export const cancelTargetSelection = () => {
  sessionStorage.removeItem(selectionKey);
};
