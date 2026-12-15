import { authService } from '../../../services/auth-service';
import { TutorialDefinition } from '../types/experience-engine.types';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

export interface TutorialDraft extends TutorialDefinition {
  isActive: boolean;
}

const getToken = () => {
  const token = authService.getToken();
  if (!token) {
    throw new Error('Votre session a expiré. Reconnectez-vous avant de continuer.');
  }
  return token;
};

const readResponse = async <T>(response: Response): Promise<T> => {
  let body: { error?: string; details?: string };
  try {
    body = await response.json();
  } catch {
    throw new Error('Le serveur a renvoyé une réponse invalide.');
  }
  if (!response.ok) {
    throw new Error(body.details || body.error || `La requête tutoriel a échoué (${response.status}).`);
  }
  return body as T;
};

const request = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}/experience/tutorials${path}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${getToken()}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  return readResponse<T>(response);
};

export const listTutorials = (route?: string) =>
  request<TutorialDraft[]>(route ? `?route=${encodeURIComponent(route)}` : '');

export const createTutorial = (tutorial: TutorialDraft) =>
  request<TutorialDraft>('', {
    method: 'POST',
    body: JSON.stringify(tutorial),
  });

export const updateTutorial = (id: string, tutorial: TutorialDraft) =>
  request<TutorialDraft>(`/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(tutorial),
  });

export const deleteTutorial = async (id: string): Promise<void> => {
  const response = await fetch(
    `${API_BASE_URL}/experience/tutorials/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` },
    }
  );
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.details || body.error || 'Impossible de supprimer le tutoriel.');
  }
};
