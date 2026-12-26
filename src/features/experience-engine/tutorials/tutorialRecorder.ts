import { TutorialStep } from '../types/experience-engine.types';

const recordingKey = 'cee-tutorial-recording';
const pendingStepsKey = 'cee-tutorial-recorded-steps';
const startEvent = 'cee-tutorial-recording-start';
const stopEvent = 'cee-tutorial-recording-stop';

interface RecordingState {
  steps: RecordedTutorialStep[];
  startedAt: string;
}

export interface RecordedTutorialStep {
  step: TutorialStep;
  route: string;
}

const readRecording = (): RecordingState | null => {
  const raw = sessionStorage.getItem(recordingKey);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as RecordingState;
  } catch {
    sessionStorage.removeItem(recordingKey);
    return null;
  }
};

export const beginTutorialRecording = () => {
  sessionStorage.removeItem(pendingStepsKey);
  sessionStorage.setItem(recordingKey, JSON.stringify({ steps: [], startedAt: new Date().toISOString() }));
  window.dispatchEvent(new CustomEvent(startEvent));
};

export const isTutorialRecording = () => readRecording() !== null;

export const getTutorialRecordingStepCount = () => readRecording()?.steps.length ?? 0;

export const appendRecordedTutorialStep = (step: TutorialStep, route: string) => {
  const recording = readRecording();
  if (!recording) return null;
  const next = { ...recording, steps: [...recording.steps, { step, route }] };
  sessionStorage.setItem(recordingKey, JSON.stringify(next));
  return next.steps.length;
};

export const finishTutorialRecording = () => {
  const recording = readRecording();
  if (!recording) return;
  sessionStorage.removeItem(recordingKey);
  sessionStorage.setItem(pendingStepsKey, JSON.stringify(recording.steps));
  window.dispatchEvent(new CustomEvent(stopEvent));
  window.location.hash = '#/tutorials';
};

export const cancelTutorialRecording = () => {
  sessionStorage.removeItem(recordingKey);
  sessionStorage.removeItem(pendingStepsKey);
  window.dispatchEvent(new CustomEvent(stopEvent));
};

export const readRecordedTutorialSteps = (): RecordedTutorialStep[] | null => {
  const raw = sessionStorage.getItem(pendingStepsKey);
  if (!raw) return null;
  try {
    const steps = JSON.parse(raw) as RecordedTutorialStep[];
    return Array.isArray(steps) ? steps : null;
  } catch {
    sessionStorage.removeItem(pendingStepsKey);
    return null;
  }
};

export const clearRecordedTutorialSteps = () => sessionStorage.removeItem(pendingStepsKey);

export const tutorialRecordingEvents = { start: startEvent, stop: stopEvent };
