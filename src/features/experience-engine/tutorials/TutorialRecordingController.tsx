import React, { useEffect, useState } from 'react';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { selectElement } from '../selectors/selectorEngine';
import { TutorialStep } from '../types/experience-engine.types';
import {
  appendRecordedTutorialStep,
  cancelTutorialRecording,
  finishTutorialRecording,
  getTutorialRecordingStepCount,
  isTutorialRecording,
  tutorialRecordingEvents,
} from './tutorialRecorder';

interface TutorialRecordingControllerProps {
  enabled: boolean;
  currentPath: string;
}

const describeTarget = (element: HTMLElement) => {
  const labelled = element.getAttribute('aria-label')
    || element.getAttribute('title')
    || (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
      ? element.labels?.[0]?.textContent
      : null)
    || element.getAttribute('placeholder')
    || element.textContent
    || element.id
    || element.getAttribute('name')
    || element.tagName.toLowerCase();
  return labelled.replace(/\s+/g, ' ').trim().slice(0, 80) || element.tagName.toLowerCase();
};

export const TutorialRecordingController = ({ enabled, currentPath }: TutorialRecordingControllerProps) => {
  const [recording, setRecording] = useState(false);
  const [stepCount, setStepCount] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    const syncRecording = () => {
      setRecording(isTutorialRecording());
      setStepCount(getTutorialRecordingStepCount());
    };
    syncRecording();
    window.addEventListener(tutorialRecordingEvents.start, syncRecording);
    window.addEventListener(tutorialRecordingEvents.stop, syncRecording);
    return () => {
      window.removeEventListener(tutorialRecordingEvents.start, syncRecording);
      window.removeEventListener(tutorialRecordingEvents.stop, syncRecording);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !recording) return undefined;
    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('[data-chanitec-tutorial-recorder], [data-chanitec-experience-engine]')) return;
      const element = target.closest<HTMLElement>('button, a, input, textarea, select, [role="button"], [role="tab"], label')
        || target.closest<HTMLElement>('[onclick]');
      if (!element || element.matches(':disabled, [aria-disabled="true"]')) return;

      const label = describeTarget(element);
      const selector = selectElement(element, currentPath);
      const step: TutorialStep = {
        id: `step-${Date.now()}-${stepCount + 1}`,
        title: label,
        body: `Cliquez sur « ${label} » pour effectuer cette action.`,
        type: selector.status === 'unique' ? 'interactive' : 'information',
        ...(selector.status === 'unique' ? { target: selector } : {}),
      };
      const count = appendRecordedTutorialStep(step, currentPath);
      if (count !== null) setStepCount(count);
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [currentPath, enabled, recording, stepCount]);

  if (!enabled || !recording) return null;

  return (
    <Paper
      data-chanitec-tutorial-recorder="true"
      elevation={12}
      role="region"
      aria-label="Enregistrement du tutoriel"
      sx={{
        position: 'fixed',
        zIndex: 20000,
        left: '50%',
        bottom: 20,
        transform: 'translateX(-50%)',
        p: 1.5,
        border: '2px solid',
        borderColor: 'error.main',
        minWidth: 360,
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <FiberManualRecordIcon color="error" fontSize="small" />
        <Box sx={{ flex: 1 }}>
          <Typography fontWeight={700}>Enregistrement en cours</Typography>
          <Typography variant="caption" color="text.secondary">
            Cliquez dans l’application. Les valeurs saisies ne sont pas enregistrées.
          </Typography>
        </Box>
        <Chip size="small" label={`${stepCount} clic${stepCount === 1 ? '' : 's'}`} />
        <Button size="small" variant="contained" startIcon={<StopCircleOutlinedIcon />} onClick={finishTutorialRecording}>
          Terminer et nommer
        </Button>
        <Button size="small" aria-label="Annuler l’enregistrement" onClick={cancelTutorialRecording}>
          <CloseIcon fontSize="small" />
        </Button>
      </Stack>
    </Paper>
  );
};
