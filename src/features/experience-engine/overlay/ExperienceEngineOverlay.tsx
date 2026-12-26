import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FEEDBACK_COMMENT_LIMIT } from '../feedback/feedbackStorage';
import {
  FeedbackApiRecord,
  listRouteFeedback,
  submitFeedback,
  updateFeedbackStatus,
} from '../feedback/feedbackApi';
import { resolveSelectorElements, selectElement } from '../selectors/selectorEngine';
import { TutorialPlayer } from '../tutorials/TutorialPlayer';
import { demoTutorials } from '../tutorials/tutorialCatalog';
import { listTutorials } from '../tutorials/tutorialApi';
import { authService } from '../../../services/auth-service';
import {
  cancelTargetSelection,
  completeTargetSelection,
  readPendingTargetSelection,
} from '../tutorials/tutorialBuilderStorage';
import {
  ExperienceEngineAdapter,
  ExperienceEngineConfig,
  SelectorRecord,
} from '../types/experience-engine.types';

interface ExperienceEngineOverlayProps {
  adapter: ExperienceEngineAdapter;
  config: ExperienceEngineConfig;
}

interface Geometry {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface FeedbackPin {
  records: FeedbackApiRecord[];
  geometry: Geometry;
}

type SelectionMode = 'idle' | 'selecting' | 'selected';

const hostAttribute = 'data-chanitec-experience-engine';
const focusableSelector = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const readGeometry = (element: HTMLElement): Geometry => {
  const rect = element.getBoundingClientRect();
  return {
    top: rect.top - 5,
    left: rect.left - 5,
    width: rect.width + 10,
    height: rect.height + 10,
  };
};

const isCeeEvent = (event: Event) =>
  event.composedPath().some(
    (item) => item instanceof HTMLElement && item.hasAttribute(hostAttribute)
  );

export const ExperienceEngineOverlay = ({
  adapter,
}: ExperienceEngineOverlayProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tutorialsOpen, setTutorialsOpen] = useState(false);
  const [tutorials, setTutorials] = useState(demoTutorials);
  const [tutorialLoadError, setTutorialLoadError] = useState<string | null>(null);
  const [tutorialsLoading, setTutorialsLoading] = useState(false);
  const [tutorialTargetSelection, setTutorialTargetSelection] = useState(false);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('idle');
  const [launcherGeometry, setLauncherGeometry] = useState<Geometry | null>(null);
  const [targetGeometry, setTargetGeometry] = useState<Geometry | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<SelectorRecord | null>(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackRecords, setFeedbackRecords] = useState<FeedbackApiRecord[]>([]);
  const [feedbackPins, setFeedbackPins] = useState<FeedbackPin[]>([]);
  const [pinError, setPinError] = useState<string | null>(null);
  const [updatingFeedbackId, setUpdatingFeedbackId] = useState<number | null>(null);
  const [openPinId, setOpenPinId] = useState<number | null>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const commentRef = useRef<HTMLTextAreaElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const hoveredElementRef = useRef<HTMLElement | null>(null);
  const selectedElementRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    const previousFocus = previousFocusRef.current;
    hoveredElementRef.current = null;
    selectedElementRef.current = null;
    setSelectionMode('idle');
    setTargetGeometry(null);
    setSelectedRecord(null);
    setFeedbackComment('');
    setFeedbackMessage(null);
    setIsSubmittingFeedback(false);
    setIsOpen(false);
    setFeedbackRecords([]);
    setFeedbackPins([]);
    setOpenPinId(null);
    setPinError(null);
    if (tutorialTargetSelection) {
      cancelTargetSelection();
      window.location.hash = '#/tutorials';
      setTutorialTargetSelection(false);
    }
    requestAnimationFrame(() => {
      previousFocus?.focus();
      previousFocusRef.current = null;
    });
  }, [tutorialTargetSelection]);

  useEffect(() => {
    if (!adapter.isAdmin || !readPendingTargetSelection()) {
      return;
    }
    const pending = readPendingTargetSelection();
    if (!pending || pending.route !== adapter.currentPath) {
      return;
    }
    setTutorialTargetSelection(true);
    setIsOpen(true);
    setSelectionMode('selecting');
  }, [adapter.currentPath, adapter.isAdmin]);

  const updateGeometry = useCallback(() => {
    if (launcherRef.current) {
      setLauncherGeometry(readGeometry(launcherRef.current));
    }
    const target = selectionMode === 'selecting'
      ? hoveredElementRef.current
      : selectedElementRef.current;
    if (target?.isConnected) {
      setTargetGeometry(readGeometry(target));
    } else if (selectionMode === 'selected') {
      setTargetGeometry(null);
    }
  }, [selectionMode]);

  useLayoutEffect(() => {
    if (!isOpen || selectionMode === 'selecting') {
      return;
    }

    if (!previousFocusRef.current) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
    }
    updateGeometry();
    commentRef.current?.focus();
  }, [isOpen, selectionMode, updateGeometry]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let animationFrame = 0;
    const scheduleGeometryUpdate = () => {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(updateGeometry);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }

      if (event.key !== 'Tab' || !popoverRef.current || selectionMode === 'selecting') {
        return;
      }

      const focusable = Array.from(
        popoverRef.current.querySelectorAll<HTMLElement>(focusableSelector)
      );
      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const root = popoverRef.current.getRootNode();
      const activeElement = root instanceof ShadowRoot
        ? root.activeElement
        : document.activeElement;

      if (event.shiftKey && activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('resize', scheduleGeometryUpdate);
    window.addEventListener('scroll', scheduleGeometryUpdate, true);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener('resize', scheduleGeometryUpdate);
      window.removeEventListener('scroll', scheduleGeometryUpdate, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [close, isOpen, selectionMode, updateGeometry]);

  useEffect(() => {
    if (!isOpen || selectionMode !== 'selecting') {
      return;
    }

    const getTarget = (event: MouseEvent) => {
      if (isCeeEvent(event) || !(event.target instanceof Element)) {
        return null;
      }
      if (event.target instanceof HTMLElement) {
        return event.target;
      }
      return event.target.closest('button, a, [role="button"]') as HTMLElement | null;
    };
    const handlePointerMove = (event: MouseEvent) => {
      const target = getTarget(event);
      if (!target) {
        return;
      }
      hoveredElementRef.current = target;
      setTargetGeometry(readGeometry(target));
    };
    const handlePointerSelection = (event: MouseEvent) => {
      const target = getTarget(event);
      if (!target) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      selectedElementRef.current = target;
      setTargetGeometry(readGeometry(target));
      const selector = selectElement(target, adapter.currentPath);
      if (tutorialTargetSelection) {
        completeTargetSelection(selector);
        selectedElementRef.current = null;
        setTargetGeometry(null);
        setSelectionMode('idle');
        setTutorialTargetSelection(false);
        setIsOpen(false);
        return;
      }
      setSelectedRecord(selector);
      setFeedbackComment('');
      setFeedbackMessage(null);
      setSelectionMode('selected');
    };

    document.addEventListener('mousemove', handlePointerMove, true);
    document.addEventListener('click', handlePointerSelection, true);

    return () => {
      document.removeEventListener('mousemove', handlePointerMove, true);
      document.removeEventListener('click', handlePointerSelection, true);
      hoveredElementRef.current = null;
    };
  }, [adapter.currentPath, isOpen, selectionMode, tutorialTargetSelection]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let active = true;
    listRouteFeedback(adapter.currentPath, adapter.isSudo)
      .then((records) => {
        if (active) {
          setFeedbackRecords(records);
          setPinError(null);
        }
      })
      .catch((error) => {
        if (active) {
          setPinError(error instanceof Error ? error.message : 'Impossible de charger les commentaires.');
        }
      });

    return () => {
      active = false;
    };
  }, [adapter.currentPath, adapter.isSudo, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let animationFrame = 0;
    const resolvePins = () => {
      const pins = new Map<HTMLElement, FeedbackPin>();
      feedbackRecords.forEach((record) => {
        const elements = resolveSelectorElements(record.selector);
        if (elements.length !== 1) {
          return;
        }
        const element = elements[0];
        const existing = pins.get(element);
        if (existing) {
          existing.records.push(record);
        } else {
          pins.set(element, { records: [record], geometry: readGeometry(element) });
        }
      });
      setFeedbackPins(Array.from(pins.values()));
    };
    const schedulePins = () => {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(resolvePins);
    };

    resolvePins();
    window.addEventListener('resize', schedulePins);
    window.addEventListener('scroll', schedulePins, true);
    const observer = new MutationObserver(schedulePins);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
      window.removeEventListener('resize', schedulePins);
      window.removeEventListener('scroll', schedulePins, true);
    };
  }, [feedbackRecords, isOpen]);

  useEffect(() => {
    if (
      selectionMode !== 'selected' ||
      !selectedRecord ||
      selectedRecord.route === adapter.currentPath
    ) {
      return;
    }

    selectedElementRef.current = null;
    setTargetGeometry(null);
    setSelectedRecord({
      ...selectedRecord,
      route: adapter.currentPath,
      status: 'missing',
      matchCount: 0,
      reason: 'The route changed after selection. Revalidate, select another element, or exit.',
    });
  }, [adapter.currentPath, selectedRecord, selectionMode]);

  const handleFeedbackSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedRecord) {
      setFeedbackMessage({
        type: 'error',
        text: 'Sélectionnez un élément avant d’ajouter un commentaire.',
      });
      return;
    }

    try {
      setIsSubmittingFeedback(true);
      const created = await submitFeedback(selectedRecord, feedbackComment);
      setFeedbackRecords((current) => [created, ...current]);
      setFeedbackComment('');
      setFeedbackMessage(null);
      setSelectedRecord(null);
      setTargetGeometry(null);
      setSelectionMode('selecting');
    } catch (error) {
      setFeedbackMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Impossible d’enregistrer le commentaire.',
      });
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleFeedbackStatus = async (record: FeedbackApiRecord, status: boolean) => {
    try {
      setUpdatingFeedbackId(record.id);
      const updated = await updateFeedbackStatus(record.id, status);
      setFeedbackRecords((current) =>
        current.map((item) => item.id === updated.id ? updated : item)
      );
      setPinError(null);
    } catch (error) {
      setPinError(error instanceof Error ? error.message : 'Impossible de modifier le statut.');
    } finally {
      setUpdatingFeedbackId(null);
    }
  };

  const openTutorials = () => {
    if (isOpen) {
      previousFocusRef.current = null;
      close();
    }
    setTutorialsOpen(true);
  };

  useEffect(() => {
    if (!tutorialsOpen) {
      return;
    }
    if (!authService.getToken()) {
      setTutorialsLoading(false);
      return;
    }
    let active = true;
    setTutorialsLoading(true);
    setTutorialLoadError(null);
    listTutorials(adapter.currentPath)
      .then((records) => {
        if (active) {
          const existingIds = new Set(records.map((tutorial) => tutorial.id));
          setTutorials([
            ...records,
            ...demoTutorials.filter((tutorial) => !existingIds.has(tutorial.id)),
          ]);
        }
      })
      .catch((error) => {
        if (active) {
          setTutorials(demoTutorials);
          setTutorialLoadError(
            error instanceof Error ? error.message : 'Impossible de charger les tutoriels.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setTutorialsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [adapter.currentPath, tutorialsOpen]);

  const popoverWidth = Math.min(320, window.innerWidth - 32);
  const targetRight = targetGeometry ? targetGeometry.left + targetGeometry.width : 0;
  const availableRight = window.innerWidth - targetRight - 16;
  const anchoredLeft = targetGeometry
    ? availableRight >= popoverWidth
      ? targetRight + 12
      : targetGeometry.left - popoverWidth - 12
    : window.innerWidth - popoverWidth - 16;
  const popoverStyle: React.CSSProperties = {
    left: Math.max(16, Math.min(anchoredLeft, window.innerWidth - popoverWidth - 16)),
    top: Math.max(
      16,
      Math.min(targetGeometry?.top ?? 16, window.innerHeight - Math.min(360, window.innerHeight - 32) - 16)
    ),
  };

  const highlightGeometry = targetGeometry ?? (isOpen ? launcherGeometry : null);

  return (
    <>
      {isOpen && (
        <div
          className={`cee-backdrop${selectionMode === 'selecting' ? ' cee-backdrop--selection' : ''}`}
          data-testid="cee-backdrop"
          onMouseDown={selectionMode === 'selecting' ? undefined : close}
          aria-hidden="true"
        />
      )}

      {isOpen && highlightGeometry && (
        <div
          className="cee-highlight"
          data-testid="cee-highlight"
          style={highlightGeometry}
          aria-hidden="true"
        />
      )}

      {isOpen && feedbackPins.map(({ records, geometry }) => {
        const pinId = records[0].id;
        const isExpanded = openPinId === pinId;
        const isDone = records.every((record) => record.status);
        const markerStyle: React.CSSProperties = {
          left: geometry.left + geometry.width - 9,
          top: geometry.top - 9,
        };
        const pinWidth = Math.min(260, window.innerWidth - 32);
        const targetRight = geometry.left + geometry.width;
        const left = window.innerWidth - targetRight - 16 >= pinWidth
          ? targetRight + 12
          : geometry.left - pinWidth - 12;
        const top = Math.max(16, Math.min(geometry.top, window.innerHeight - 150));
        const style: React.CSSProperties = {
          left: Math.max(16, Math.min(left, window.innerWidth - pinWidth - 16)),
          top,
          maxHeight: Math.max(0, window.innerHeight - top - 16),
        };
        return (
          <React.Fragment key={pinId}>
            <button
              type="button"
              className={`cee-pin-marker${isDone ? ' cee-pin-marker--done' : ''}`}
              style={markerStyle}
              aria-label={records.length > 1
                ? `${records.length} commentaires`
                : isDone ? 'Commentaire résolu' : 'Commentaire à traiter'}
              aria-expanded={isExpanded}
              onClick={() => setOpenPinId(isExpanded ? null : pinId)}
            >
              {records.length > 1 ? records.length : isDone ? '✓' : ''}
            </button>
            {isExpanded && (
              <div
                className={`cee-feedback-pin${isDone ? ' cee-feedback-pin--done' : ''}`}
                style={style}
                role="note"
              >
                {records.map((record) => (
                  <div key={record.id} className="cee-feedback-pin-entry">
                    <p>{record.comment}</p>
                    <label>
                      <input
                        type="checkbox"
                        checked={record.status}
                        disabled={updatingFeedbackId === record.id}
                        onChange={(event) => handleFeedbackStatus(record, event.target.checked)}
                      />
                      {record.status ? 'Résolu' : 'Marquer comme résolu'}
                    </label>
                  </div>
                ))}
              </div>
            )}
          </React.Fragment>
        );
      })}

      {isOpen && pinError && (
        <div className="cee-pin-error" role="alert">{pinError}</div>
      )}

      {tutorialTargetSelection && isOpen && (
        <div className="cee-target-picker" role="status">
          <strong>Choisissez un élément</strong>
          <span>Cliquez sur le bouton ou le lien qui fera avancer le tutoriel.</span>
          <button type="button" onClick={close}>Annuler</button>
        </div>
      )}

      <button
        ref={launcherRef}
        type="button"
        className="cee-launcher"
        aria-label={isOpen ? 'Fermer Chanitec Experience Engine' : 'Ouvrir Chanitec Experience Engine'}
        aria-expanded={isOpen}
        disabled={tutorialsOpen}
        onClick={() => {
          if (isOpen) {
            close();
            return;
          }
          previousFocusRef.current = document.activeElement as HTMLElement | null;
          setIsOpen(true);
          setSelectionMode('selecting');
        }}
      >
        CEE
      </button>

      <button
        type="button"
        className="cee-tutorial-launcher"
        aria-label="Open tutorials"
        aria-expanded={tutorialsOpen}
        disabled={tutorialsOpen}
        onClick={openTutorials}
      >
        Tutorials
      </button>

      {tutorialsOpen && (
        <>
          <TutorialPlayer
            tutorials={tutorials}
            currentPath={adapter.currentPath}
            loading={tutorialsLoading}
            loadError={tutorialLoadError}
            onClose={() => setTutorialsOpen(false)}
          />
        </>
      )}

      {isOpen && selectionMode === 'selected' && selectedRecord && (
        <div
          ref={popoverRef}
          className="cee-popover"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cee-prototype-title"
          aria-describedby="cee-prototype-description"
          style={popoverStyle}
          onMouseDown={(event) => event.stopPropagation()}
        >
          <div className="cee-heading-row">
            <div>
              <p className="cee-eyebrow">Feedback frontend</p>
              <h2 id="cee-prototype-title" className="cee-title">
                Ajouter un commentaire
              </h2>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              className="cee-close"
              aria-label="Fermer"
              onClick={close}
            >
              ×
            </button>
          </div>

          <p id="cee-prototype-description" className="cee-copy cee-feedback-context">
            Décrivez ce que vous souhaitez changer sur cet élément.
          </p>
          <form className="cee-feedback" onSubmit={handleFeedbackSubmit}>
            <label htmlFor="cee-feedback-comment">Commentaire</label>
            <textarea
              ref={commentRef}
              id="cee-feedback-comment"
              value={feedbackComment}
              maxLength={FEEDBACK_COMMENT_LIMIT}
              rows={4}
              placeholder="Que faut-il améliorer ou modifier ?"
              onChange={(event) => {
                setFeedbackComment(event.target.value);
                setFeedbackMessage(null);
              }}
              required
            />
            <div className="cee-feedback-footer">
              <span>{feedbackComment.length}/{FEEDBACK_COMMENT_LIMIT}</span>
              <div className="cee-feedback-buttons">
                <button type="button" className="cee-secondary" onClick={close}>
                  Annuler
                </button>
                <button type="submit" className="cee-primary" disabled={isSubmittingFeedback}>
                  {isSubmittingFeedback ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </div>
            {feedbackMessage && (
              <p
                className={`cee-feedback-status cee-feedback-status--${feedbackMessage.type}`}
                role={feedbackMessage.type === 'error' ? 'alert' : 'status'}
              >
                {feedbackMessage.text}
              </p>
            )}
          </form>
        </div>
      )}
    </>
  );
};
