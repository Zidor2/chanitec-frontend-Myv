import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Mouse as MouseIcon,
  Replay as ReplayIcon,
} from '@mui/icons-material';
import Layout from '../../components/Layout/Layout';
import { useAuth } from '../../contexts/AuthContext';
import {
  createTutorial,
  deleteTutorial,
  listTutorials,
  TutorialDraft,
  updateTutorial,
} from '../../features/experience-engine/tutorials/tutorialApi';
import {
  beginTargetSelection,
  clearTutorialDraft,
  readTutorialDraft,
  saveTutorialDraft,
} from '../../features/experience-engine/tutorials/tutorialBuilderStorage';
import { TutorialStep } from '../../features/experience-engine/types/experience-engine.types';

interface TutorialsPageProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
  onLogout?: () => void;
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const emptyDraft = (): TutorialDraft => ({
  id: '',
  title: '',
  description: '',
  category: 'General',
  estimatedDurationMinutes: 1,
  applicableRoutes: [],
  version: 1,
  isDemo: false,
  isActive: true,
  steps: [],
});

const makeStep = (number: number): TutorialStep => ({
  id: `step-${number}`,
  title: '',
  body: '',
  type: 'information',
});

const TutorialsPage: React.FC<TutorialsPageProps> = ({
  currentPath = '/tutorials',
  onNavigate,
  onLogout,
}) => {
  const { user, isAdmin } = useAuth();
  const [tutorials, setTutorials] = useState<TutorialDraft[]>([]);
  const [draft, setDraft] = useState<TutorialDraft>(() => readTutorialDraft() ?? emptyDraft());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [targetRoutes, setTargetRoutes] = useState<Record<number, string>>({});
  const [dialogOpen, setDialogOpen] = useState(() => Boolean(readTutorialDraft()));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [routesInput, setRoutesInput] = useState(() =>
    (readTutorialDraft()?.applicableRoutes ?? []).join(', ')
  );

  const isStrictAdmin = user?.role === 'admin' && isAdmin;

  const loadTutorials = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const records = await listTutorials();
      setTutorials(records);
      const restored = readTutorialDraft();
      if (restored) {
        setEditingId(records.some((item) => item.id === restored.id) ? restored.id : null);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger les tutoriels.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin || !isStrictAdmin) {
      onNavigate?.('/home');
      return;
    }
    loadTutorials();
  }, [isAdmin, isStrictAdmin, loadTutorials, onNavigate]);

  const { steps: draftSteps, applicableRoutes: draftRoutes } = draft;

  useEffect(() => {
    if (!draftSteps.length) return;
    setTargetRoutes((current) => {
      const next = { ...current };
      draftSteps.forEach((step, index) => {
        if (!next[index]) {
          next[index] = step.target?.route ?? draftRoutes[0] ?? '/home';
        }
      });
      return next;
    });
  }, [draftRoutes, draftSteps]);

  const closeDialog = () => {
    if (saving) return;
    clearTutorialDraft();
    setDialogOpen(false);
    setDraft(emptyDraft());
    setEditingId(null);
    setRoutesInput('');
    setTargetRoutes({});
  };

  const openCreate = () => {
    clearTutorialDraft();
    setDraft({
      ...emptyDraft(),
      id: '',
      steps: [makeStep(1)],
    });
    setEditingId(null);
    setRoutesInput('');
    setTargetRoutes({ 0: '/home' });
    setDialogOpen(true);
  };

  const openEdit = (tutorial: TutorialDraft) => {
    clearTutorialDraft();
    setDraft(tutorial);
    setEditingId(tutorial.id);
    setRoutesInput(tutorial.applicableRoutes.join(', '));
    setTargetRoutes(
      Object.fromEntries(
        tutorial.steps.map((step, index) => [
          index,
          step.target?.route ?? tutorial.applicableRoutes[0] ?? '/home',
        ])
      )
    );
    setDialogOpen(true);
  };

  const updateDraft = <K extends keyof TutorialDraft>(key: K, value: TutorialDraft[K]) => {
    setDraft((current) => {
      const next = { ...current, [key]: value };
      saveTutorialDraft(next);
      return next;
    });
  };

  const updateStep = (index: number, patch: Partial<TutorialStep>) => {
    setDraft((current) => {
      const next = {
        ...current,
        steps: current.steps.map((step, stepIndex) =>
          stepIndex === index ? { ...step, ...patch } : step
        ),
      };
      saveTutorialDraft(next);
      return next;
    });
  };

  const removeStep = (index: number) => {
    updateDraft(
      'steps',
      draft.steps
        .filter((_, stepIndex) => stepIndex !== index)
        .map((step, stepIndex) => ({ ...step, id: step.id || `step-${stepIndex + 1}` }))
    );
    setTargetRoutes((current) =>
      Object.fromEntries(
        Object.entries(current)
          .filter(([key]) => Number(key) !== index)
          .map(([key, value]) => [Number(key) > index ? Number(key) - 1 : Number(key), value])
      )
    );
  };

  const selectTarget = (index: number) => {
    const route = targetRoutes[index]?.trim();
    if (!route?.startsWith('/')) {
      setError('La page cible doit commencer par /.');
      return;
    }
    saveTutorialDraft(draft);
    beginTargetSelection(draft, index, route);
  };

  const normalizedRoutes = useMemo(
    () =>
      Array.from(
        new Set(
          routesInput
            .split(',')
            .map((route) => route.trim())
            .filter(Boolean)
        )
      ),
    [routesInput]
  );

  const save = async () => {
    const payload: TutorialDraft = {
      ...draft,
      id: draft.id.trim(),
      title: draft.title.trim(),
      applicableRoutes: normalizedRoutes,
    };
    const validationError =
      !payload.id
        ? 'Identifiant requis.'
        : !payload.title
          ? 'Titre requis.'
          : payload.steps.length === 0
            ? 'Ajoutez au moins une étape.'
          : payload.steps.some(
              (step) =>
                step.type === 'interactive' &&
                (!step.target || step.target.status !== 'unique' || step.target.matchCount !== 1)
            )
              ? 'Chaque étape interactive doit avoir une cible visuelle.'
              : null;
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const saved = editingId
        ? await updateTutorial(editingId, payload)
        : await createTutorial(payload);
      setNotice(`Tutoriel « ${saved.title} » enregistré.`);
      closeDialog();
      await loadTutorials();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  };

  const removeTutorial = async (tutorial: TutorialDraft) => {
    if (!window.confirm(`Supprimer le tutoriel « ${tutorial.title} » ?`)) return;
    try {
      setError(null);
      await deleteTutorial(tutorial.id);
      setNotice(`Tutoriel « ${tutorial.title} » supprimé.`);
      await loadTutorials();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Suppression impossible.');
    }
  };

  if (!isStrictAdmin) return null;

  return (
    <Layout
      currentPath={currentPath}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <Box sx={{ display: 'grid', gap: 3 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" gap={2}>
          <Box>
            <Typography variant="h4" gutterBottom>Gestion des tutoriels</Typography>
            <Typography color="text.secondary">
              Créez des parcours guidés et choisissez visuellement les boutons à mettre en évidence.
            </Typography>
          </Box>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Nouveau tutoriel
          </Button>
        </Stack>

        {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}

        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Tutoriel</TableCell>
                <TableCell>Catégorie</TableCell>
                <TableCell>Étapes</TableCell>
                <TableCell>Pages</TableCell>
                <TableCell>Statut</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} align="center"><CircularProgress size={24} /></TableCell></TableRow>
              ) : tutorials.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center">Aucun tutoriel enregistré.</TableCell></TableRow>
              ) : tutorials.map((tutorial) => (
                <TableRow key={tutorial.id} hover>
                  <TableCell>
                    <Typography fontWeight={600}>{tutorial.title}</Typography>
                    <Typography variant="body2" color="text.secondary">{tutorial.description}</Typography>
                  </TableCell>
                  <TableCell>{tutorial.category}</TableCell>
                  <TableCell>{tutorial.steps.length}</TableCell>
                  <TableCell>{tutorial.applicableRoutes.length ? tutorial.applicableRoutes.join(', ') : 'Toutes'}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={tutorial.isActive ? 'success' : 'default'}
                      label={tutorial.isActive ? 'Actif' : 'Inactif'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Modifier">
                      <IconButton aria-label={`Modifier ${tutorial.title}`} onClick={() => openEdit(tutorial)}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Supprimer">
                      <IconButton aria-label={`Supprimer ${tutorial.title}`} onClick={() => removeTutorial(tutorial)} color="error">
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth="lg">
        <DialogTitle>{editingId ? 'Modifier le tutoriel' : 'Créer un tutoriel'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 2fr 1fr' }, gap: 2 }}>
              <TextField
                label="Identifiant"
                value={draft.id}
                disabled={Boolean(editingId)}
                onChange={(event) => updateDraft('id', slugify(event.target.value))}
                required
                helperText="Minuscules et tirets"
              />
              <TextField
                label="Titre"
                value={draft.title}
                onChange={(event) => updateDraft('title', event.target.value)}
                required
              />
              <TextField
                label="Catégorie"
                value={draft.category}
                onChange={(event) => updateDraft('category', event.target.value)}
              />
            </Box>
            <TextField
              label="Description"
              value={draft.description}
              onChange={(event) => updateDraft('description', event.target.value)}
              multiline
              minRows={2}
              required
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1fr' }, gap: 2 }}>
              <TextField
                label="Pages applicables"
                value={routesInput}
                onChange={(event) => setRoutesInput(event.target.value)}
                helperText="Séparez les routes par des virgules. Vide = toutes les pages."
              />
              <TextField
                label="Durée (minutes)"
                type="number"
                inputProps={{ min: 1 }}
                value={draft.estimatedDurationMinutes}
                onChange={(event) => updateDraft('estimatedDurationMinutes', Number(event.target.value))}
              />
              <TextField
                label="Version"
                type="number"
                inputProps={{ min: 1 }}
                value={draft.version}
                onChange={(event) => updateDraft('version', Number(event.target.value))}
              />
            </Box>
            <Stack direction="row" spacing={2}>
              <FormControlLabel
                control={<Checkbox checked={draft.isActive} onChange={(event) => updateDraft('isActive', event.target.checked)} />}
                label="Tutoriel actif"
              />
              <FormControlLabel
                control={<Checkbox checked={draft.isDemo} onChange={(event) => updateDraft('isDemo', event.target.checked)} />}
                label="Démonstration"
              />
            </Stack>

            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="h6">Étapes</Typography>
              <Button
                startIcon={<AddIcon />}
                onClick={() => updateDraft('steps', [...draft.steps, makeStep(draft.steps.length + 1)])}
              >
                Ajouter une étape
              </Button>
            </Stack>

            {draft.steps.map((step, index) => (
              <Paper key={`${index}-${step.id}`} variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={2}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Typography fontWeight={600}>Étape {index + 1}</Typography>
                    <Tooltip title="Supprimer l'étape">
                      <span>
                        <IconButton onClick={() => removeStep(index)} disabled={draft.steps.length === 1}>
                          <DeleteIcon />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Stack>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 2fr 1fr' }, gap: 2 }}>
                    <TextField
                      label="Identifiant étape"
                      value={step.id}
                      onChange={(event) => updateStep(index, { id: slugify(event.target.value) })}
                      required
                    />
                    <TextField
                      label="Titre de l'étape"
                      value={step.title}
                      onChange={(event) => updateStep(index, { title: event.target.value })}
                      required
                    />
                    <FormControl>
                      <TextField
                        select
                        label="Type"
                        value={step.type}
                        onChange={(event) => updateStep(index, {
                          type: event.target.value as TutorialStep['type'],
                          target: event.target.value === 'interactive' ? step.target : undefined,
                        })}
                      >
                        <MenuItem value="information">Information</MenuItem>
                        <MenuItem value="interactive">Action obligatoire</MenuItem>
                      </TextField>
                    </FormControl>
                  </Box>
                  <TextField
                    label="Instruction"
                    value={step.body}
                    onChange={(event) => updateStep(index, { body: event.target.value })}
                    multiline
                    minRows={2}
                    required
                  />
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr auto' }, gap: 2, alignItems: 'center' }}>
                    <TextField
                      label="Page de la cible"
                      value={targetRoutes[index] ?? '/home'}
                      onChange={(event) => setTargetRoutes((current) => ({ ...current, [index]: event.target.value }))}
                      helperText={step.target
                        ? `${step.target.summary.tag} · ${step.target.strategy} · ${step.target.status}`
                        : step.type === 'interactive'
                          ? 'Une cible visuelle est obligatoire.'
                          : 'Optionnel pour une étape informative.'}
                    />
                    <Button
                      variant="outlined"
                      startIcon={<MouseIcon />}
                      onClick={() => selectTarget(index)}
                    >
                      Choisir visuellement
                    </Button>
                  </Box>
                  {step.target && (
                    <Alert
                      severity={step.target.status === 'unique' ? 'success' : 'warning'}
                      action={
                        <Button
                          size="small"
                          startIcon={<ReplayIcon />}
                          onClick={() => selectTarget(index)}
                        >
                          Resélectionner
                        </Button>
                      }
                    >
                      Cible sélectionnée : {step.target.selector}
                    </Alert>
                  )}
                </Stack>
              </Paper>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog} disabled={saving}>Annuler</Button>
          <Button variant="contained" onClick={save} disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={Boolean(notice)} autoHideDuration={4000} onClose={() => setNotice('')}>
        <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>
      </Snackbar>
    </Layout>
  );
};

export default TutorialsPage;
