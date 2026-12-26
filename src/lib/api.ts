import type {
  AnalyticsResponse,
  CompareAskingResponse,
  ComparePhonesResponse,
  ForecastResponse,
  ModelInfoResponse,
  OptionsMap,
  Phone,
  PredictResponse,
  RecommendRequest,
  RecommendResponse,
  ValueFactorsResponse,
} from '../types';
import { normalizeApiUrl } from './format';

export const N8N_CHAT_URL =
  'https://rwu1234.app.n8n.cloud/webhook/e68e9eb7-ef3d-4d29-a319-5d37ca5b7aac/chat';

export const API_URL_STORAGE_KEY = 'phoneworth_api_url';

export function getSavedApiUrl(): string {
  try {
    return normalizeApiUrl(window.localStorage.getItem(API_URL_STORAGE_KEY) || '');
  } catch {
    return '';
  }
}

export function saveApiUrl(rawUrl: string): string {
  const cleaned = normalizeApiUrl(rawUrl);
  try {
    if (cleaned) {
      window.localStorage.setItem(API_URL_STORAGE_KEY, cleaned);
    } else {
      window.localStorage.removeItem(API_URL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
  return cleaned;
}

async function apiRequest<T>(
  baseUrl: string,
  path: string,
  init?: RequestInit
): Promise<T> {
  const cleanBase = normalizeApiUrl(baseUrl);
  if (!cleanBase) {
    throw new Error('No API URL configured. Open Settings to add your FastAPI server URL.');
  }

  const response = await fetch(`${cleanBase}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (!response.ok) {
    let detail = '';
    try {
      const errBody = await response.json();
      detail = errBody?.detail
        ? typeof errBody.detail === 'string'
          ? errBody.detail
          : JSON.stringify(errBody.detail)
        : '';
    } catch {
      // Fallback to status text
    }
    throw new Error(
      detail
        ? `Request failed (${response.status}): ${detail}`
        : `Request failed with status ${response.status}.`
    );
  }

  return response.json() as Promise<T>;
}

export function fetchOptions(baseUrl: string): Promise<OptionsMap> {
  return apiRequest<OptionsMap>(baseUrl, '/options', { method: 'GET' });
}

export function predictPrice(baseUrl: string, phone: Phone): Promise<PredictResponse> {
  return apiRequest<PredictResponse>(baseUrl, '/predict', {
    method: 'POST',
    body: JSON.stringify(phone),
  });
}

export function compareAskingPrice(
  baseUrl: string,
  phone: Phone,
  askingPricePkr: number
): Promise<CompareAskingResponse> {
  return apiRequest<CompareAskingResponse>(baseUrl, '/compare', {
    method: 'POST',
    body: JSON.stringify({
      ...phone,
      asking_price_pkr: askingPricePkr,
    }),
  });
}

export function fetchForecast(baseUrl: string, phone: Phone): Promise<ForecastResponse> {
  return apiRequest<ForecastResponse>(baseUrl, '/forecast', {
    method: 'POST',
    body: JSON.stringify(phone),
  });
}

export function fetchValueFactors(
  baseUrl: string,
  phone: Phone
): Promise<ValueFactorsResponse> {
  return apiRequest<ValueFactorsResponse>(baseUrl, '/value-factors', {
    method: 'POST',
    body: JSON.stringify(phone),
  });
}

export function fetchRecommendations(
  baseUrl: string,
  payload: RecommendRequest
): Promise<RecommendResponse> {
  return apiRequest<RecommendResponse>(baseUrl, '/recommend', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function compareTwoPhones(
  baseUrl: string,
  first: Phone,
  second: Phone
): Promise<ComparePhonesResponse> {
  return apiRequest<ComparePhonesResponse>(baseUrl, '/compare-phones', {
    method: 'POST',
    body: JSON.stringify({ first, second }),
  });
}

export function fetchAnalytics(baseUrl: string): Promise<AnalyticsResponse> {
  return apiRequest<AnalyticsResponse>(baseUrl, '/analytics', { method: 'GET' });
}

export function fetchModelInfo(baseUrl: string): Promise<ModelInfoResponse> {
  return apiRequest<ModelInfoResponse>(baseUrl, '/model-info', { method: 'GET' });
}

/**
 * Send a chat message to Backend 1 (n8n webhook).
 */
export async function sendChatMessage(
  sessionId: string,
  chatInput: string
): Promise<string> {
  const response = await fetch(N8N_CHAT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      action: 'sendMessage',
      sessionId,
      chatInput,
    }),
  });

  if (!response.ok) {
    throw new Error(`Chat server returned status ${response.status}.`);
  }

  const data = await response.json();
  if (typeof data?.output === 'string') {
    return data.output;
  }
  if (Array.isArray(data) && typeof data[0]?.output === 'string') {
    return data[0].output;
  }
  throw new Error('Received an unexpected reply format from the chat service.');
}
