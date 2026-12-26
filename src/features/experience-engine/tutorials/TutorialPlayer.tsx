import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveSelectorElements, validateSelectorRecord } from '../selectors/selectorEngine';
import {
  SelectorStatus,
  TutorialDefinition,
  TutorialLifecycleStatus,
  TutorialStep,
} from '../types/experience-engine.types';

interface TutorialPlayerProps {
  tutorials: TutorialDefinition[];
  currentPath: string;
  loading?: boolean;
  loadError?: string | null;
  onClose: () => void;
}

interface Geometry {
  top: number;
  left: number;
  width: number;
  height: number;
}

const readGeometry = (element: HTMLElement): Geometry => {
  const rect = element.getBoundingClientRect();
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
};

const statusMessage: Record<Exclude<TutorialLifecycleStatus, 'notStarted' | 'inProgress'>, string> = {
  completed: 'Tutorial completed.',
  abandoned: 'Tutorial exited before completion.',
  skipped: 'Tutorial skipped and not marked as completed.',
};

const targetStatus = (step: TutorialStep, currentPath: string): SelectorStatus | null => {
  if (!step.target) {
    return null;
  }
  if (step.target.route !== currentPath) {
    return 'missing';
  }
  return validateSelectorRecord(step.target).status;
};

export const TutorialPlayer = ({
  tutorials,
  currentPath,
  loading = false,
  loadError = null,
  onClose,
}: TutorialPlayerProps) => {
  const availableTutorials = useMemo(
    () => tutorials.filter(
      (tutorial) =>
        tutorial.applicableRoutes.length === 0 ||
        tutorial.applicableRoutes.includes(currentPath)
    ),
    [currentPath, tutorials]
  );
  const [selectedTutorialId, setSelectedTutorialId] = useState<string | null>(null);
  const [status, setStatus] = useState<TutorialLifecycleStatus>('notStarted');
  const [stepIndex, setStepIndex] = useState(0);
  const [completedStepIds, setCompletedStepIds] = useState<Set<string>>(new Set());
  const [skippedStepIds, setSkippedStepIds] = useState<Set<string>>(new Set());
  const [targetGeometry, setTargetGeometry] = useState<Geometry | null>(null);
  const targetElementRef = useRef<HTMLElement | null>(null);

  const selectedTutorial = availableTutorials.find(
    (tutorial) => tutorial.id === selectedTutorialId
  ) ?? null;
  const currentStep = selectedTutorial?.steps[stepIndex] ?? null;
  const isRunning = status === 'inProgress' && Boolean(selectedTutorial && currentStep);
  const targetState = currentStep ? targetStatus(currentStep, currentPath) : null;

  const finishStep = useCallback(() => {
    if (!currentStep || !selectedTutorial) {
      return;
    }

    setCompletedStepIds((current) => new Set(current).add(currentStep.id));
    setSkippedStepIds((current) => {
      const next = new Set(current);
      next.delete(currentStep.id);
      return next;
    });

    if (stepIndex === selectedTutorial.steps.length - 1) {
      const remainingSkipped = new Set(skippedStepIds);
      remainingSkipped.delete(currentStep.id);
      setStatus(remainingSkipped.size > 0 ? 'skipped' : 'completed');
      setTargetGeometry(null);
      return;
    }
    setStepIndex((current) => current + 1);
  }, [currentStep, selectedTutorial, skippedStepIds, stepIndex]);

  const refreshTarget = useCallback(() => {
    if (!currentStep?.target || currentStep.target.route !== currentPath) {
      setTargetGeometry(null);
      targetElementRef.current = null;
      return;
    }

    const matches = resolveSelectorElements(currentStep.target);
    const validation = validateSelectorRecord(currentStep.target);
    setTargetGeometry(
      matches.length === 1 && validation.status === 'unique'
        ? readGeometry(matches[0])
        : null
    );
    targetElementRef.current =
      matches.length === 1 && validation.status === 'unique' ? matches[0] : null;
  }, [currentPath, currentStep]);

  useEffect(() => {
    if (!isRunning || !currentStep?.target) {
      setTargetGeometry(null);
      targetElementRef.current = null;
      return;
    }
    refreshTarget();
  }, [currentStep, isRunning, refreshTarget]);

  useEffect(() => {
    if (!isRunning || currentStep?.type !== 'interactive') {
      return;
    }

    const target = targetElementRef.current;
    if (!target) {
      return;
    }

    // Let the user's real click reach the business control. Advance after its
    // own click handlers have had a chance to run; never synthesize a click.
    const handleTargetClick = () => {
      Promise.resolve().then(finishStep);
    };
    target.addEventListener('click', handleTargetClick, true);
    return () => target.removeEventListener('click', handleTargetClick, true);
  }, [currentStep, finishStep, isRunning]);

  const startTutorial = () => {
    if (!selectedTutorial || selectedTutorial.steps.length === 0) {
      return;
    }
    setStepIndex(0);
    setCompletedStepIds(new Set());
    setSkippedStepIds(new Set());
    setStatus('inProgress');
  };

  const skipStep = () => {
    if (!currentStep || !selectedTutorial) {
      return;
    }
    setSkippedStepIds((current) => new Set(current).add(currentStep.id));
    if (stepIndex === selectedTutorial.steps.length - 1) {
      setStatus('skipped');
      setTargetGeometry(null);
      return;
    }
    setStepIndex((current) => current + 1);
  };

  const exitTutorial = () => {
    if (isRunning) {
      setStatus('abandoned');
      setTargetGeometry(null);
      return;
    }
    onClose();
  };

  const returnToList = () => {
    setSelectedTutorialId(null);
    setStatus('notStarted');
    setStepIndex(0);
    setCompletedStepIds(new Set());
    setSkippedStepIds(new Set());
    setTargetGeometry(null);
  };

  const restartTutorial = () => {
    setStatus('notStarted');
    startTutorial();
  };

  const panelWidth = Math.min(360, window.innerWidth - 32);
  const panelLeft = targetGeometry
    ? targetGeometry.left + targetGeometry.width + panelWidth + 24 <= window.innerWidth
      ? targetGeometry.left + targetGeometry.width + 12
      : targetGeometry.left - panelWidth - 12
    : window.innerWidth - panelWidth - 16;
  const panelStyle: React.CSSProperties = {
    left: Math.max(16, Math.min(panelLeft, window.innerWidth - panelWidth - 16)),
    top: Math.max(
      16,
      Math.min(targetGeometry?.top ?? 16, window.innerHeight - Math.min(420, window.innerHeight - 32) - 16)
    ),
  };

  return (
    <div className="cee-tutorial-surface">
      {targetGeometry && isRunning && currentStep?.type === 'interactive' && (
        <>
          <div
            className="cee-tutorial-blocker"
            aria-hidden="true"
            style={{ top: 0, left: 0, right: 0, height: targetGeometry.top }}
          />
          <div
            className="cee-tutorial-blocker"
            aria-hidden="true"
            style={{ top: targetGeometry.top, left: 0, width: targetGeometry.left, height: targetGeometry.height }}
          />
          <div
            className="cee-tutorial-blocker"
            aria-hidden="true"
            style={{
              top: targetGeometry.top,
              left: targetGeometry.left + targetGeometry.width,
              right: 0,
              height: targetGeometry.height,
            }}
          />
          <div
            className="cee-tutorial-blocker"
            aria-hidden="true"
            style={{ top: targetGeometry.top + targetGeometry.height, left: 0, right: 0, bottom: 0 }}
          />
          <div
            className="cee-highlight cee-tutorial-target"
            style={targetGeometry}
            aria-hidden="true"
          />
        </>
      )}
      <section
        className="cee-tutorial-panel"
        role="dialog"
        aria-labelledby="cee-tutorial-title"
        style={panelStyle}
      >
        <header className="cee-tutorial-heading">
          <div>
            <p className="cee-eyebrow">Tutorials</p>
            <h2 id="cee-tutorial-title" className="cee-title">
              {isRunning && currentStep
                ? currentStep.title
                : selectedTutorial?.title ?? 'Choose a tutorial'}
            </h2>
          </div>
          <button
            type="button"
            className="cee-close"
            aria-label={isRunning ? 'Exit tutorial' : 'Close tutorials'}
            onClick={exitTutorial}
          >
            ×
          </button>
        </header>

        {!selectedTutorial && (
          <>
            <p className="cee-copy">Start a tutorial when you are ready.</p>
            {loadError && <p className="cee-target-warning" role="alert">{loadError}</p>}
            {loading && <p className="cee-meta">Chargement des tutoriels…</p>}
            {availableTutorials.length === 0 ? (
              <p className="cee-meta">No tutorials are available for this page yet.</p>
            ) : (
              <div className="cee-tutorial-list">
                {availableTutorials.map((tutorial) => (
                  <button
                    key={tutorial.id}
                    type="button"
                    className="cee-tutorial-card"
                    onClick={() => setSelectedTutorialId(tutorial.id)}
                  >
                    <strong>{tutorial.title}</strong>
                    <span>{tutorial.description}</span>
                    <small>
                      {tutorial.category} · {tutorial.estimatedDurationMinutes} min
                      {tutorial.isDemo ? ' · Demo' : ''}
                    </small>
                  </button>
                ))}
              </div>
            )}
            <div className="cee-actions">
              <button type="button" className="cee-secondary" onClick={onClose}>Close</button>
            </div>
          </>
        )}

        {selectedTutorial && !isRunning && status === 'notStarted' && (
          <>
            <p className="cee-copy">{selectedTutorial.description}</p>
            <p className="cee-meta">
              {selectedTutorial.steps.length} steps · {selectedTutorial.estimatedDurationMinutes} min
              {selectedTutorial.isDemo ? ' · Demonstration content only' : ''}
            </p>
            <div className="cee-actions cee-tutorial-actions">
              <button type="button" className="cee-secondary" onClick={returnToList}>Back</button>
              <button
                type="button"
                className="cee-primary"
                onClick={startTutorial}
                disabled={selectedTutorial.steps.length === 0}
              >
                Start tutorial
              </button>
            </div>
          </>
        )}

        {selectedTutorial && isRunning && currentStep && (
          <>
            <p className="cee-copy">{currentStep.body}</p>
            <p className="cee-meta" aria-live="polite">
              Step {stepIndex + 1} of {selectedTutorial.steps.length}
              {currentStep.type === 'interactive' ? ' · Click the highlighted control to perform this action.' : ''}
            </p>
            {targetState && targetState !== 'unique' && (
              <div className="cee-target-warning" role="status">
                <p>
                  {targetState === 'ambiguous'
                    ? 'This step target matches more than one element.'
                    : 'This step target is not available on the current page.'}
                </p>
                <button type="button" className="cee-secondary" onClick={refreshTarget}>
                  Retry target
                </button>
              </div>
            )}
            <div className="cee-actions cee-tutorial-actions">
              <button
                type="button"
                className="cee-secondary"
                onClick={() => setStepIndex((current) => current - 1)}
                disabled={stepIndex === 0}
              >
                Previous
              </button>
              <button type="button" className="cee-secondary" onClick={skipStep}>
                Skip step
              </button>
              <button
                type="button"
                className="cee-primary"
                onClick={finishStep}
                disabled={
                  currentStep.type === 'interactive' ||
                  Boolean(currentStep.target && targetState !== 'unique')
                }
              >
                {currentStep.type === 'interactive'
                  ? 'Click the highlighted control'
                  : stepIndex === selectedTutorial.steps.length - 1
                    ? 'Finish'
                    : 'Next'}
              </button>
            </div>
            <button type="button" className="cee-tutorial-skip" onClick={() => {
              setStatus('skipped');
              setTargetGeometry(null);
            }}>
              Skip tutorial
            </button>
          </>
        )}

        {selectedTutorial && status !== 'notStarted' && status !== 'inProgress' && (
          <>
            <p className="cee-copy" role="status">{statusMessage[status]}</p>
            {status === 'completed' && (
              <p className="cee-meta">
                {completedStepIds.size} of {selectedTutorial.steps.length} steps completed.
              </p>
            )}
            {status === 'skipped' && skippedStepIds.size > 0 && (
              <p className="cee-meta">
                {skippedStepIds.size} step{skippedStepIds.size === 1 ? '' : 's'} skipped.
              </p>
            )}
            <div className="cee-actions cee-tutorial-actions">
              <button type="button" className="cee-secondary" onClick={returnToList}>Tutorial list</button>
              <button type="button" className="cee-primary" onClick={restartTutorial}>Restart</button>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
