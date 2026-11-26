import {
  ApplicantFeatures,
  BatchApplicantResult,
  BatchPredictResponse,
  FairnessResponse,
  GlobalExplanationResponse,
  HealthResponse,
  IndividualExplanationResponse,
  MetricsResponse,
  PredictResponse,
} from '../types/api';

const DEFAULT_API_BASE_URL = 'https://credit-risk-ml-stage4.onrender.com';

export const API_BASE_URL = (
  import.meta.env.VITE_ML_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

const REQUEST_TIMEOUT_MS = 65000;

export class ApiError extends Error {
  status?: number;
  details?: string;

  constructor(message: string, status?: number, details?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

// Deduplicate concurrent GET requests for the same endpoint
const inFlightGets = new Map<string, Promise<unknown>>();

function parseFastApiError(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const record = payload as Record<string, unknown>;
  if (typeof record.detail === 'string') return record.detail;
  if (Array.isArray(record.detail)) {
    return record.detail
      .map((item) => {
        if (item && typeof item === 'object') {
          const err = item as { loc?: unknown[]; msg?: string };
          const loc = Array.isArray(err.loc) ? err.loc.join('.') : 'input';
          return `${loc}: ${err.msg ?? 'Validation error'}`;
        }
        return String(item);
      })
      .join('; ');
  }
  if (typeof record.message === 'string') return record.message;
  return undefined;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  dedupeKey?: string
): Promise<T> {
  if (dedupeKey && inFlightGets.has(dedupeKey)) {
    return inFlightGets.get(dedupeKey) as Promise<T>;
  }

  const execute = async (): Promise<T> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const headers = new Headers(options.headers);
      if (!(options.body instanceof FormData) && !headers.has('Content-Type') && options.method === 'POST') {
        headers.set('Content-Type', 'application/json');
      }
      if (!headers.has('Accept')) {
        headers.set('Accept', 'application/json');
      }

      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') ?? '';
      const isJson = contentType.includes('application/json');
      const body = isJson ? await response.json().catch(() => null) : await response.text().catch(() => null);

      if (!response.ok) {
        const detailMsg = parseFastApiError(body);
        throw new ApiError(
          detailMsg || `Backend request failed with status ${response.status}`,
          response.status,
          typeof body === 'string' ? body : undefined
        );
      }

      return body as T;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiError(
          'Request timed out while waiting for the FastAPI server. Free-tier Render instances may take up to 50 seconds on cold start — please retry.'
        );
      }
      throw new ApiError(
        'Unable to reach the FastAPI backend. Please verify network connectivity or CORS access to the service.'
      );
    } finally {
      window.clearTimeout(timer);
      if (dedupeKey) {
        inFlightGets.delete(dedupeKey);
      }
    }
  };

  const promise = execute();
  if (dedupeKey) {
    inFlightGets.set(dedupeKey, promise);
  }
  return promise;
}

function normalizeBatchResponse(raw: unknown): BatchPredictResponse {
  if (!raw || typeof raw !== 'object') {
    throw new ApiError('Unexpected empty response received from /batch_predict.');
  }
  const obj = raw as Record<string, unknown>;
  const rawResults = Array.isArray(obj.results) ? obj.results : [];

  const results: BatchApplicantResult[] = rawResults.map((row) => {
    const item = (row ?? {}) as Record<string, unknown>;
    const probability = Number(item.probability ?? item.probability_default ?? 0);
    const prediction =
      typeof item.prediction === 'number'
        ? item.prediction
        : probability >= 0.5
        ? 1
        : 0;

    return {
      LIMIT_BAL: Number(item.LIMIT_BAL ?? 0),
      SEX: Number(item.SEX ?? 1),
      EDUCATION: Number(item.EDUCATION ?? 2),
      MARRIAGE: Number(item.MARRIAGE ?? 1),
      AGE: Number(item.AGE ?? 30),
      PAY_0: Number(item.PAY_0 ?? 0),
      PAY_2: Number(item.PAY_2 ?? 0),
      PAY_3: Number(item.PAY_3 ?? 0),
      PAY_4: Number(item.PAY_4 ?? 0),
      PAY_5: Number(item.PAY_5 ?? 0),
      PAY_6: Number(item.PAY_6 ?? 0),
      BILL_AMT1: Number(item.BILL_AMT1 ?? 0),
      BILL_AMT2: Number(item.BILL_AMT2 ?? 0),
      BILL_AMT3: Number(item.BILL_AMT3 ?? 0),
      BILL_AMT4: Number(item.BILL_AMT4 ?? 0),
      BILL_AMT5: Number(item.BILL_AMT5 ?? 0),
      BILL_AMT6: Number(item.BILL_AMT6 ?? 0),
      PAY_AMT1: Number(item.PAY_AMT1 ?? 0),
      PAY_AMT2: Number(item.PAY_AMT2 ?? 0),
      PAY_AMT3: Number(item.PAY_AMT3 ?? 0),
      PAY_AMT4: Number(item.PAY_AMT4 ?? 0),
      PAY_AMT5: Number(item.PAY_AMT5 ?? 0),
      PAY_AMT6: Number(item.PAY_AMT6 ?? 0),
      prediction,
      prediction_label:
        typeof item.prediction_label === 'string'
          ? item.prediction_label
          : prediction === 1
          ? 'Default'
          : 'No Default',
      probability,
      credit_score: Number(item.credit_score ?? 0),
      risk_level: String(item.risk_level ?? 'UNKNOWN').toUpperCase(),
    };
  });

  return {
    total_applicants:
      typeof obj.total_applicants === 'number' ? obj.total_applicants : results.length,
    results,
  };
}

export const apiService = {
  getHealth(): Promise<HealthResponse> {
    return request<HealthResponse>('/health', { method: 'GET' }, 'GET:/health');
  },

  getMetrics(): Promise<MetricsResponse> {
    return request<MetricsResponse>('/metrics', { method: 'GET' }, 'GET:/metrics');
  },

  getFairness(): Promise<FairnessResponse> {
    return request<FairnessResponse>('/fairness', { method: 'GET' }, 'GET:/fairness');
  },

  getGlobalExplanation(): Promise<GlobalExplanationResponse> {
    return request<GlobalExplanationResponse>(
      '/explanation',
      { method: 'GET' },
      'GET:/explanation'
    );
  },

  predict(applicant: ApplicantFeatures): Promise<PredictResponse> {
    return request<PredictResponse>('/predict', {
      method: 'POST',
      body: JSON.stringify(applicant),
    });
  },

  explainApplicant(
    applicant: ApplicantFeatures
  ): Promise<IndividualExplanationResponse> {
    return request<IndividualExplanationResponse>('/explanation', {
      method: 'POST',
      body: JSON.stringify(applicant),
    });
  },

  async batchPredict(file: File): Promise<BatchPredictResponse> {
    const formData = new FormData();
    formData.append('file', file);
    const raw = await request<unknown>('/batch_predict', {
      method: 'POST',
      body: formData,
    });
    return normalizeBatchResponse(raw);
  },
};
