import {
  appendRecordedTutorialStep,
  beginTutorialRecording,
  cancelTutorialRecording,
  finishTutorialRecording,
  isTutorialRecording,
  readRecordedTutorialSteps,
} from './tutorialRecorder';

describe('tutorialRecorder', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('records click steps with the route and hands them to the naming flow', () => {
    beginTutorialRecording();
    expect(isTutorialRecording()).toBe(true);
    expect(appendRecordedTutorialStep({
      id: 'step-1',
      title: 'Nouveau Devis',
      body: 'Cliquez sur « Nouveau Devis » pour effectuer cette action.',
      type: 'information',
    }, '/quote')).toBe(1);

    finishTutorialRecording();

    expect(isTutorialRecording()).toBe(false);
    expect(readRecordedTutorialSteps()).toEqual([{
      route: '/quote',
      step: {
        id: 'step-1',
        title: 'Nouveau Devis',
        body: 'Cliquez sur « Nouveau Devis » pour effectuer cette action.',
        type: 'information',
      },
    }]);
  });

  it('clears an abandoned recording', () => {
    beginTutorialRecording();
    cancelTutorialRecording();
    expect(isTutorialRecording()).toBe(false);
    expect(readRecordedTutorialSteps()).toBeNull();
  });
});
