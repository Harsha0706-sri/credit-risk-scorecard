import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiService } from '../services/api';
import {
  ApplicantFeatures,
  BatchApplicantResult,
  HealthResponse,
  PredictionHistoryEntry,
  PredictResponse,
} from '../types/api';
import { extractApplicantPayload } from '../constants/features';

const HISTORY_STORAGE_KEY = 'credit_risk_scorecard_history_v1';
const MAX_HISTORY_ENTRIES = 500;

export interface SessionNotification {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  kind: 'info' | 'success' | 'warning';
}

interface PredictionHistoryContextValue {
  history: PredictionHistoryEntry[];
  addIndividualPrediction: (features: ApplicantFeatures, response: PredictResponse) => void;
  addBatchPredictions: (results: BatchApplicantResult[], filename: string) => void;
  clearHistory: () => void;
  health: HealthResponse | null;
  healthLoading: boolean;
  healthError: string | null;
  refreshHealth: () => Promise<void>;
  notifications: SessionNotification[];
  clearNotifications: () => void;
}

const PredictionHistoryContext = createContext<PredictionHistoryContextValue | undefined>(
  undefined
);

function loadStoredHistory(): PredictionHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PredictionHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export const PredictionHistoryProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [history, setHistory] = useState<PredictionHistoryEntry[]>(loadStoredHistory);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(true);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<SessionNotification[]>([]);

  const pushNotification = useCallback(
    (title: string, detail: string, kind: SessionNotification['kind'] = 'info') => {
      setNotifications((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title,
          detail,
          timestamp: new Date().toISOString(),
          kind,
        },
        ...prev.slice(0, 14),
      ]);
    },
    []
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [history]);

  const refreshHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const res = await apiService.getHealth();
      setHealth(res);
      pushNotification(
        'Backend Connected',
        `FastAPI service healthy · Active model: ${res.model.toUpperCase()}`,
        'success'
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach FastAPI /health endpoint.';
      setHealthError(message);
      pushNotification('Backend Connection Issue', message, 'warning');
    } finally {
      setHealthLoading(false);
    }
  }, [pushNotification]);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  const addIndividualPrediction = useCallback(
    (features: ApplicantFeatures, response: PredictResponse) => {
      const predictedDefault = response.probability_default >= 0.5 ? 1 : 0;
      const entry: PredictionHistoryEntry = {
        id: response.prediction_id || `ind-${Date.now()}`,
        applicantId: response.prediction_id,
        source: 'individual',
        prediction: predictedDefault,
        predictionLabel: predictedDefault === 1 ? 'Default' : 'No Default',
        probabilityDefault: response.probability_default,
        creditScore: typeof response.credit_score === 'number' ? response.credit_score : null,
        riskLevel: String(response.risk_level || 'UNKNOWN').toUpperCase(),
        model: response.model || 'xgboost',
        timestamp: new Date().toISOString(),
        features: extractApplicantPayload(features),
      };

      setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY_ENTRIES));
      pushNotification(
        `Individual Score Generated (${entry.riskLevel})`,
        `Score: ${entry.creditScore ?? 'N/A'} · Default Prob: ${(
          entry.probabilityDefault * 100
        ).toFixed(1)}%`,
        entry.riskLevel === 'HIGH' ? 'warning' : 'success'
      );
    },
    [pushNotification]
  );

  const addBatchPredictions = useCallback(
    (results: BatchApplicantResult[], filename: string) => {
      const now = new Date().toISOString();
      const batchId = Date.now().toString(36).toUpperCase();
      const entries: PredictionHistoryEntry[] = results.map((row, index) => ({
        id: `batch-${batchId}-${index + 1}`,
        applicantId: `BATCH-${batchId}-${String(index + 1).padStart(3, '0')}`,
        source: 'batch',
        prediction: row.prediction,
        predictionLabel: row.prediction_label,
        probabilityDefault: row.probability,
        creditScore: typeof row.credit_score === 'number' ? row.credit_score : null,
        riskLevel: String(row.risk_level || 'UNKNOWN').toUpperCase(),
        model: health?.model || 'xgboost',
        timestamp: now,
        features: extractApplicantPayload(row),
      }));

      setHistory((prev) => [...entries, ...prev].slice(0, MAX_HISTORY_ENTRIES));
      pushNotification(
        `Batch Scoring Complete (${results.length} rows)`,
        `Processed ${filename} via POST /batch_predict`,
        'info'
      );
    },
    [health?.model, pushNotification]
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Ignore
    }
    pushNotification('Local History Cleared', 'Cleared client-side prediction log.', 'info');
  }, [pushNotification]);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <PredictionHistoryContext.Provider
      value={{
        history,
        addIndividualPrediction,
        addBatchPredictions,
        clearHistory,
        health,
        healthLoading,
        healthError,
        refreshHealth,
        notifications,
        clearNotifications,
      }}
    >
      {children}
    </PredictionHistoryContext.Provider>
  );
};

export function usePredictionHistory(): PredictionHistoryContextValue {
  const ctx = useContext(PredictionHistoryContext);
  if (!ctx) {
    throw new Error('usePredictionHistory must be used within PredictionHistoryProvider');
  }
  return ctx;
}
