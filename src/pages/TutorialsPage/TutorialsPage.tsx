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
  Divider,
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
import {
  FeedbackApiRecord,
  listAllFeedback,
  updateFeedbackStatus,
} from '../../features/experience-engine/feedback/feedbackApi';
import {
  beginTutorialRecording,
  clearRecordedTutorialSteps,
  readRecordedTutorialSteps,
  RecordedTutorialStep,
} from '../../features/experience-engine/tutorials/tutorialRecorder';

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

const feedbackPageName = (route: string) => {
  const pathname = route.split('?')[0].replace(/\/$/, '') || '/';
  const pageNames: Record<string, string> = {
    '/': 'Accueil',
    '/home': 'Accueil',
    '/quote': 'Nouveau devis',
    '/history': 'Historique',
    '/clients': 'Clients',
    '/items': 'Articles',
    '/planning': 'Planning',
    '/intervention': 'Intervention',
    '/interventions': 'Interventions',
    '/org-chart': 'Organigramme',
    '/users': 'Utilisateurs',
    '/tutorials': 'CEE',
    '/logs': 'Journal',
    '/financial': 'Financier',
    '/help': 'Aide',
  };
  return pageNames[pathname] ?? (pathname.split('/').filter(Boolean).join(' › ') || 'Page inconnue');
};

const TutorialsPage: React.FC<TutorialsPageProps> = ({
  currentPath = '/tutorials',
  onNavigate,
  onLogout,
}) => {
  const { user, isAdmin } = useAuth();
  const [tutorials, setTutorials] = useState<TutorialDraft[]>([]);
  const [feedbackRecords, setFeedbackRecords] = useState<FeedbackApiRecord[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [updatingFeedbackId, setUpdatingFeedbackId] = useState<number | null>(null);
  const [recordedSteps, setRecordedSteps] = useState<RecordedTutorialStep[]>([]);
  const [recordedTitle, setRecordedTitle] = useState('');
  const [recordSaveOpen, setRecordSaveOpen] = useState(false);
  const [recordSaveLoading, setRecordSaveLoading] = useState(false);
  const [draft, setDraft] = useState<TutorialDraft>(() => readTutorialDraft() ?? emptyDraft());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [targetRoutes, setTargetRoutes] = useState<Record<number, string>>({});
  const [dialogOpen, setDialogOpen] = useState(() => Boolean(readTutorialDraft()));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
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

  const loadFeedback = useCallback(async () => {
    try {
      setFeedbackLoading(true);
      setFeedbackError(null);
      setFeedbackRecords(await listAllFeedback());
    } catch (loadError) {
      setFeedbackError(loadError instanceof Error ? loadError.message : 'Impossible de charger l’historique CEE.');
    } finally {
      setFeedbackLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin || !isStrictAdmin) {
      onNavigate?.('/home');
      return;
    }
    loadTutorials();
    loadFeedback();
  }, [isAdmin, isStrictAdmin, loadFeedback, loadTutorials, onNavigate]);

  useEffect(() => {
    const checkRecordedSteps = () => {
      const steps = readRecordedTutorialSteps();
      if (!steps) return;
      clearRecordedTutorialSteps();
      setRecordedSteps(steps);
      setRecordedTitle('');
      setRecordSaveOpen(true);
    };
    checkRecordedSteps();
    window.addEventListener('hashchange', checkRecordedSteps);
    return () => window.removeEventListener('hashchange', checkRecordedSteps);
  }, []);

  const setFeedbackChecked = async (record: FeedbackApiRecord, checked: boolean) => {
    try {
      setUpdatingFeedbackId(record.id);
      setFeedbackError(null);
      const updated = await updateFeedbackStatus(record.id, checked);
      setFeedbackRecords((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (updateError) {
      setFeedbackError(updateError instanceof Error ? updateError.message : 'Impossible de mettre à jour cette demande.');
    } finally {
      setUpdatingFeedbackId(null);
    }
  };

  const startRecording = () => {
    beginTutorialRecording();
    onNavigate?.('/quote');
  };

  const saveRecordedTutorial = async () => {
    const title = recordedTitle.trim();
    const id = slugify(title);
    if (!id) {
      setError('Donnez un nom avec au moins une lettre ou un chiffre.');
      return;
    }
    if (recordedSteps.length === 0) {
      setError('Aucun clic n’a été enregistré. Relancez l’enregistrement et effectuez les étapes dans l’application.');
      return;
    }
    const applicableRoutes = Array.from(new Set(recordedSteps.map((item) => item.route)));
    const tutorial: TutorialDraft = {
      id,
      title,
      description: `Parcours enregistré automatiquement (${recordedSteps.length} clic${recordedSteps.length === 1 ? '' : 's'}).`,
      category: 'Enregistré',
      estimatedDurationMinutes: Math.max(1, Math.ceil(recordedSteps.length / 4)),
      applicableRoutes: applicableRoutes.length ? applicableRoutes : ['/quote'],
      version: 1,
      isDemo: false,
      isActive: true,
      steps: recordedSteps.map((item) => item.step),
    };
    try {
      setRecordSaveLoading(true);
      setError(null);
      const saved = await createTutorial(tutorial);
      setRecordSaveOpen(false);
      setRecordedSteps([]);
      setNotice(`Tutoriel « ${saved.title} » enregistré avec ${saved.steps.length} clic${saved.steps.length === 1 ? '' : 's'}.`);
      await loadTutorials();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Impossible d’enregistrer le tutoriel.');
    } finally {
      setRecordSaveLoading(false);
    }
  };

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
            <Typography variant="h4" gutterBottom>Gestion CEE</Typography>
            <Typography color="text.secondary">
              Cliquez sur « Enregistrer un parcours », utilisez les pages normalement, puis arrêtez l’enregistrement et donnez un nom au tutoriel.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={() => setGuideOpen(true)}>Guide d’utilisation</Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={startRecording}>
              Enregistrer un parcours
            </Button>
          </Stack>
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

        <Box sx={{ display: 'grid', gap: 1 }}>
          <Box>
            <Typography variant="h5">Historique des demandes de changement</Typography>
            <Typography color="text.secondary">
              Les commentaires envoyés depuis les pages de l’application. Cochez une demande quand elle est traitée.
            </Typography>
          </Box>
          {feedbackError && <Alert severity="error" onClose={() => setFeedbackError(null)}>{feedbackError}</Alert>}
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Page</TableCell>
                  <TableCell>Demande / élément</TableCell>
                  <TableCell>Commentaire</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="center">Traitée</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {feedbackLoading ? (
                  <TableRow><TableCell colSpan={5} align="center"><CircularProgress size={24} /></TableCell></TableRow>
                ) : feedbackRecords.length === 0 ? (
                  <TableRow><TableCell colSpan={5} align="center">Aucune demande de changement enregistrée.</TableCell></TableRow>
                ) : feedbackRecords.map((record) => (
                  <TableRow key={record.id} hover>
                    <TableCell>
                      <Typography fontWeight={600}>Page {feedbackPageName(record.route)}</Typography>
                      <Typography variant="caption" color="text.secondary">{record.route}</Typography>
                    </TableCell>
                    <TableCell>{record.selector.summary.text || record.selector.summary.role || record.selector.selector}</TableCell>
                    <TableCell sx={{ whiteSpace: 'pre-wrap', minWidth: 220 }}>{record.comment}</TableCell>
                    <TableCell>{new Date(record.createdAt).toLocaleString()}</TableCell>
                    <TableCell align="center">
                      <Checkbox
                        checked={record.status}
                        disabled={updatingFeedbackId === record.id}
                        onChange={(event) => setFeedbackChecked(record, event.target.checked)}
                        inputProps={{ 'aria-label': `Marquer comme traitée : ${record.comment}` }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Box>

      <Dialog
        open={recordSaveOpen}
        onClose={() => { if (!recordSaveLoading) setRecordSaveOpen(false); }}
        fullWidth
        maxWidth="sm"
        aria-labelledby="recorded-tutorial-title"
      >
        <DialogTitle id="recorded-tutorial-title">Nommer le tutoriel enregistré</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              autoFocus
              label="Nom du tutoriel"
              value={recordedTitle}
              onChange={(event) => setRecordedTitle(event.target.value)}
              required
              helperText="L’identifiant sera créé automatiquement à partir du nom."
              inputProps={{ maxLength: 200 }}
            />
            <Alert severity={recordedSteps.length ? 'info' : 'warning'}>
              {recordedSteps.length
                ? `${recordedSteps.length} clic${recordedSteps.length === 1 ? '' : 's'} capturé${recordedSteps.length === 1 ? '' : 's'}. Les valeurs saisies dans les champs ne sont pas enregistrées.`
                : 'Aucun clic capturé. Fermez cette fenêtre et démarrez un nouvel enregistrement.'}
            </Alert>
            <Stack spacing={0.5}>
              {recordedSteps.slice(0, 6).map(({ step, route }, index) => (
                <Typography key={step.id} variant="body2" color="text.secondary">
                  {index + 1}. {step.title} — {route}
                </Typography>
              ))}
              {recordedSteps.length > 6 && (
                <Typography variant="caption" color="text.secondary">Et {recordedSteps.length - 6} autre(s) clic(s)…</Typography>
              )}
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={recordSaveLoading} onClick={() => setRecordSaveOpen(false)}>Annuler</Button>
          <Button
            variant="contained"
            disabled={recordSaveLoading || recordedSteps.length === 0 || !recordedTitle.trim()}
            onClick={saveRecordedTutorial}
          >
            {recordSaveLoading ? 'Enregistrement…' : 'Enregistrer le tutoriel'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={guideOpen} onClose={() => setGuideOpen(false)} fullWidth maxWidth="md" aria-labelledby="tutorial-guide-title">
        <DialogTitle id="tutorial-guide-title">Guide d’utilisation des tutoriels</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography color="text.secondary">Pour créer un tutoriel, démarrez l’enregistrement, parcourez les pages et cliquez sur les éléments à montrer. Arrêtez l’enregistrement pour nommer puis sauvegarder le tutoriel.</Typography>
            <Divider />
            <Box>
              <Typography variant="h6">1. Enregistrer un parcours</Typography>
              <Typography>Cliquez sur « Enregistrer un parcours ». L’application ouvre Nouveau Devis et mémorise les clics ainsi que leurs pages. Les valeurs tapées dans les champs ne sont pas enregistrées. Utilisez la barre rouge en bas pour terminer et nommer le tutoriel ou annuler l’enregistrement.</Typography>
            </Box>
            <Box>
              <Typography variant="h6">2. Liste des tutoriels</Typography>
              <Typography>La liste affiche le titre, la catégorie, le nombre d’étapes, les pages concernées et le statut. Utilisez « Nouveau tutoriel » pour créer un parcours, l’icône crayon pour modifier ou la corbeille pour le supprimer après confirmation. Un tutoriel inactif n’est pas proposé aux utilisateurs.</Typography>
            </Box>
            <Divider />
            <Box>
              <Typography variant="h6">3. Modifier un tutoriel existant</Typography>
              <Typography>Renseignez un identifiant court (minuscules et tirets), un titre, une description, une catégorie, la durée et la version. « Pages applicables » accepte des routes séparées par des virgules; laissez vide pour toutes les pages. Ajoutez au moins une étape, puis enregistrez. Les brouillons sont conservés dans cette session pendant le choix d’une cible.</Typography>
            </Box>
            <Divider />
            <Box>
              <Typography variant="h6">3. Éditer les étapes</Typography>
              <Typography>Chaque étape a un identifiant unique, un titre, une instruction et un type. Une étape informative explique une action et se valide avec Suivant. Une étape « Clic guidé » assombrit la page et laisse seulement sa cible accessible. Le clic réel de l’utilisateur exécute l’action du bouton et fait avancer le parcours. Ajoutez les étapes dans l’ordre du parcours; chaque étape de clic doit avoir une cible unique.</Typography>
            </Box>
            <Divider />
            <Box>
              <Typography variant="h6">4. Choisir une cible visuellement</Typography>
              <Typography>Indiquez la route de la page où se trouve l’élément puis choisissez « Choisir visuellement ». Sur la page ouverte, cliquez sur l’élément à mettre en évidence. La sélection revient au gestionnaire et affiche le résultat. Vérifiez que la cible est unique; utilisez « Resélectionner » si l’élément ou la page change.</Typography>
            </Box>
            <Divider />
            <Box>
              <Typography variant="h6">5. Lancer un tutoriel</Typography>
              <Typography>Dans l’application, ouvrez « Tutorials », sélectionnez un parcours puis « Start tutorial ». Suivez les instructions. Utilisez Précédent/Suivant, Ignorer l’étape ou Quitter; les étapes ignorées et les sorties anticipées ne sont pas comptées comme terminées. Une cible absente ou ambiguë peut être réessayée ou ignorée.</Typography>
            </Box>
            <Alert severity="info">Les tutoriels guident l’utilisateur et ne remplissent pas les formulaires à sa place. Les étapes interactives lui demandent d’effectuer lui-même l’action dans l’application.</Alert>
          </Stack>
        </DialogContent>
        <DialogActions><Button onClick={() => setGuideOpen(false)}>Fermer le guide</Button></DialogActions>
      </Dialog>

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
                        <MenuItem value="interactive">Clic guidé (action requise)</MenuItem>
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
                      <strong>{step.type === 'interactive' ? 'Clic guidé prêt.' : 'Cible informative.'}</strong>{' '}
                      {step.type === 'interactive'
                        ? 'Pendant le tutoriel, seule cette zone restera accessible et son vrai clic exécutera l’action.'
                        : 'Cette cible sera mise en évidence pendant l’explication.'}{' '}
                      Cible : {step.target.selector}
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
