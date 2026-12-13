import { FeedbackRecord, SelectorRecord } from '../types/experience-engine.types';

export const FEEDBACK_STORAGE_KEY = 'cee.feedback.local';
export const FEEDBACK_COMMENT_LIMIT = 1000;
const FEEDBACK_STORAGE_LIMIT = 100;

const isFeedbackRecord = (value: unknown): value is FeedbackRecord => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const record = value as Partial<FeedbackRecord>;
  return typeof record.id === 'string'
    && typeof record.comment === 'string'
    && typeof record.route === 'string'
    && typeof record.createdAt === 'string'
    && Boolean(record.selector)
    && typeof record.selector?.selector === 'string';
};

export const listLocalFeedback = (): FeedbackRecord[] => {
  const stored = localStorage.getItem(FEEDBACK_STORAGE_KEY);
  if (!stored) {
    return [];
  }

  let records: unknown;
  try {
    records = JSON.parse(stored);
  } catch {
    throw new Error('Le stockage local des commentaires est invalide. Aucun commentaire existant n’a été écrasé.');
  }

  if (!Array.isArray(records) || !records.every(isFeedbackRecord)) {
    throw new Error('Le stockage local des commentaires contient des données invalides. Aucun commentaire n’a été écrasé.');
  }

  return records;
};

const createId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cee-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export const saveLocalFeedback = (
  selector: SelectorRecord,
  rawComment: string
): FeedbackRecord => {
  const comment = rawComment.trim();
  if (!comment) {
    throw new Error('Ajoutez un commentaire avant l’enregistrement.');
  }
  if (comment.length > FEEDBACK_COMMENT_LIMIT) {
    throw new Error(`Le commentaire doit contenir au maximum ${FEEDBACK_COMMENT_LIMIT} caractères.`);
  }

  const record: FeedbackRecord = {
    id: createId(),
    comment,
    route: selector.route,
    selector,
    createdAt: new Date().toISOString(),
  };
  const records = listLocalFeedback();
  const nextRecords = [...records, record].slice(-FEEDBACK_STORAGE_LIMIT);

  try {
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(nextRecords));
  } catch {
    throw new Error('Impossible d’enregistrer ce commentaire dans le stockage local.');
  }

  return record;
};
