import { SelectorRecord } from '../types/experience-engine.types';
import {
  FEEDBACK_STORAGE_KEY,
  listLocalFeedback,
  saveLocalFeedback,
} from './feedbackStorage';

const selector: SelectorRecord = {
  strategy: 'existing-id',
  selector: '#save-client',
  route: '/clients',
  reliability: 'high',
  score: 95,
  reason: 'Unique match.',
  status: 'unique',
  matchCount: 1,
  generatedAt: '2026-12-13T00:00:00.000Z',
  summary: { tag: 'button', role: 'button', text: null },
  fingerprint: 'button:form',
};

describe('feedbackStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves a trimmed feedback record locally', () => {
    const saved = saveLocalFeedback(selector, '  Déplacer ce bouton à droite.  ');

    expect(saved.comment).toBe('Déplacer ce bouton à droite.');
    expect(listLocalFeedback()).toEqual([saved]);
  });

  it('rejects an empty comment without changing storage', () => {
    expect(() => saveLocalFeedback(selector, '   ')).toThrow('Ajoutez un commentaire');
    expect(localStorage.getItem(FEEDBACK_STORAGE_KEY)).toBeNull();
  });

  it('does not overwrite malformed existing feedback', () => {
    localStorage.setItem(FEEDBACK_STORAGE_KEY, '{invalid');

    expect(() => saveLocalFeedback(selector, 'Commentaire valide')).toThrow('invalide');
    expect(localStorage.getItem(FEEDBACK_STORAGE_KEY)).toBe('{invalid');
  });

  it('reports storage failures without returning a success record', () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('Quota exceeded');
      });

    expect(() => saveLocalFeedback(selector, 'Commentaire')).toThrow(
      'Impossible d’enregistrer'
    );
    setItem.mockRestore();
  });
});
