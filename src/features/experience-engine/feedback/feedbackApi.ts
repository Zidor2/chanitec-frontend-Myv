import { authService } from '../../../services/auth-service';
import { SelectorRecord } from '../types/experience-engine.types';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

export interface FeedbackApiRecord {
  id: number;
  userId: number;
  route: string;
  selector: SelectorRecord;
  comment: string;
  createdAt: string;
  status: boolean;
}

const readResponse = async <T>(response: Response): Promise<T> => {
  let body: { error?: string; details?: string };
  try {
    body = await response.json();
  } catch {
    throw new Error('Le serveur a renvoyé une réponse invalide.');
  }

  if (!response.ok) {
    throw new Error(body.details || body.error || `La requête CEE a échoué (${response.status}).`);
  }

  return body as T;
};

const getToken = () => {
  const token = authService.getToken();
  if (!token) {
    throw new Error('Votre session a expiré. Reconnectez-vous avant de continuer.');
  }
  return token;
};

export const submitFeedback = async (
  selector: SelectorRecord,
  rawComment: string
): Promise<FeedbackApiRecord> => {
  const token = getToken();

  const response = await fetch(`${API_BASE_URL}/experience/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      route: selector.route,
      selector,
      comment: rawComment.trim(),
    }),
  });

  return readResponse<FeedbackApiRecord>(response);
};

export const listRouteFeedback = async (route: string, includeAllUsers = false): Promise<FeedbackApiRecord[]> => {
  const token = getToken();
  const endpoint = includeAllUsers ? '/experience/feedback/all' : '/experience/feedback';
  const response = await fetch(
    `${API_BASE_URL}${endpoint}?route=${encodeURIComponent(route)}&limit=100`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return readResponse<FeedbackApiRecord[]>(response);
};

export const listAllFeedback = async (): Promise<FeedbackApiRecord[]> => {
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}/experience/feedback/all?limit=500`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return readResponse<FeedbackApiRecord[]>(response);
};

export const updateFeedbackStatus = async (
  id: number,
  status: boolean
): Promise<FeedbackApiRecord> => {
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}/experience/feedback/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  return readResponse<FeedbackApiRecord>(response);
};
