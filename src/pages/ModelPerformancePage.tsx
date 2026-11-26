import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, BarChart3, CheckCircle2, RefreshCw, Target } from 'lucide-react';
import { apiService } from '../services/api';
import { MetricsResponse } from '../types/api';
import {
  ErrorCard,
  LoadingCard,
  PageHeader,
  StatCard,
} from '../components/ui/GlassPrimitives';

function formatModelLabel(key: string): string {
  return key
    .split('_')
    .map((part) =>
      part.toLowerCase() === 'xgboost'
        ? 'XGBoost'
        : part[0].toUpperCase() + part.slice(1)
    )
    .join(' ');
}

export const ModelPerformancePage: React.FC = () => {
  const [data, setData] = useState<MetricsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiService.getMetrics();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch evaluation metrics from GET /metrics.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  const primaryModelKey = useMemo(() => {
    if (!data) return 'xgboost';
    return data.metrics[data.best_model] ? data.best_model : Object.keys(data.metrics)[0];
  }, [data]);

  const primaryMetrics = useMemo(
    () => (data ? data.metrics[primaryModelKey] : null),
    [data, primaryModelKey]
  );

  const comparisonData = useMemo(() => {
    if (!data?.metrics) return [];
    return Object.entries(data.metrics).map(([modelKey, m]) => ({
      model: formatModelLabel(modelKey),
      Accuracy: Number((m.accuracy * 100).toFixed(2)),
      Precision: Number((m.precision * 100).toFixed(2)),
      Recall: Number((m.recall * 100).toFixed(2)),
      'F1-Score': Number((m.f1 * 100).toFixed(2)),
      'ROC-AUC': Number((m.roc_auc * 100).toFixed(2)),
    }));
  }, [data]);

  const cm = primaryMetrics?.confusion_matrix;
  const tn = cm?.[0]?.[0] ?? 0;
  const fp = cm?.[0]?.[1] ?? 0;
  const fn = cm?.[1]?.[0] ?? 0;
  const tp = cm?.[1]?.[1] ?? 0;
  const cmTotal = Math.max(1, tn + fp + fn + tp);
  const actualNegativeTotal = Math.max(1, tn + fp);
  const actualPositiveTotal = Math.max(1, fn + tp);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="GET /metrics · Trained XGBoost Evaluation"
        title="Model Performance & Benchmarks"
        subtitle="Verified holdout test-set evaluation metrics reported directly by the trained XGBoost credit-risk model and baseline comparisons."
        actions={
          <button
            type="button"
            onClick={() => void loadMetrics()}
            className="btn-secondary-glass text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Metrics
          </button>
        }
      />

      {loading && <LoadingCard label="Loading Trained Model Evaluation Metrics..." />}
      {error && !loading && (
        <ErrorCard
          title="Model Metrics Error"
          message={error}
          onRetry={() => void loadMetrics()}
        />
      )}

      {data && primaryMetrics && !loading && (
        <>
          {/* Active Model Banner */}
          <div className="glass-card-gold flex flex-wrap items-center justify-between gap-4 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Displayed Primary Metrics: Trained {formatModelLabel(primaryModelKey)} Model
                </p>
                <p className="text-xs text-slate-300">
                  Dataset: {data.dataset} · Target: <span className="font-mono">{data.target}</span> · Test Split: {(data.test_size * 100).toFixed(0)}% (seed {data.random_state})
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Production Active Model
            </span>
          </div>

          {/* Primary XGBoost Metric Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard
              label="Accuracy"
              value={`${(primaryMetrics.accuracy * 100).toFixed(2)}%`}
              subtext="XGBoost holdout"
              icon={<Target className="h-4 w-4" />}
              accent="emerald"
            />
            <StatCard
              label="Precision"
              value={`${(primaryMetrics.precision * 100).toFixed(2)}%`}
              subtext="Positive predictive value"
              icon={<Target className="h-4 w-4" />}
              accent="blue"
            />
            <StatCard
              label="Recall"
              value={`${(primaryMetrics.recall * 100).toFixed(2)}%`}
              subtext="Default capture rate"
              icon={<Target className="h-4 w-4" />}
              accent="amber"
            />
            <StatCard
              label="F1-Score"
              value={`${(primaryMetrics.f1 * 100).toFixed(2)}%`}
              subtext="Harmonic mean (P/R)"
              icon={<BarChart3 className="h-4 w-4" />}
              accent="purple"
            />
            <StatCard
              label="ROC-AUC"
              value={primaryMetrics.roc_auc.toFixed(4)}
              subtext="Discrimination index"
              icon={<Award className="h-4 w-4" />}
              accent="gold"
            />
            <StatCard
              label="PR-AUC"
              value={
                typeof primaryMetrics.pr_auc === 'number'
                  ? primaryMetrics.pr_auc.toFixed(4)
                  : 'N/A'
              }
              subtext="Precision-Recall AUC"
              icon={<Award className="h-4 w-4" />}
              accent="purple"
            />
          </div>

          {/* Confusion Matrix + Model Comparison Chart */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Structured 2x2 Confusion Matrix */}
            <div className="glass-card p-6 lg:col-span-5">
              <h2 className="text-sm font-semibold text-white">
                XGBoost Confusion Matrix
              </h2>
              <p className="text-xs text-slate-400">
                Holdout test evaluation across {(tn + fp + fn + tp).toLocaleString()} test samples
              </p>

              <div className="mt-5">
                <div className="mb-2 grid grid-cols-12 gap-2 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <div className="col-span-4" />
                  <div className="col-span-4">Pred: No Default</div>
                  <div className="col-span-4">Pred: Default</div>
                </div>

                {/* Row 0: Actual No Default */}
                <div className="mb-2 grid grid-cols-12 items-stretch gap-2">
                  <div className="col-span-4 flex items-center justify-end pr-2 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Actual: No Default
                  </div>
                  <div className="col-span-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                      True Negative
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-white">
                      {tn.toLocaleString()}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-emerald-200/80">
                      {((tn / actualNegativeTotal) * 100).toFixed(1)}% TNR · {((tn / cmTotal) * 100).toFixed(1)}% total
                    </p>
                  </div>
                  <div className="col-span-4 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                      False Positive
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-white">
                      {fp.toLocaleString()}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-amber-200/80">
                      {((fp / actualNegativeTotal) * 100).toFixed(1)}% FPR · {((fp / cmTotal) * 100).toFixed(1)}% total
                    </p>
                  </div>
                </div>

                {/* Row 1: Actual Default */}
                <div className="grid grid-cols-12 items-stretch gap-2">
                  <div className="col-span-4 flex items-center justify-end pr-2 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Actual: Default
                  </div>
                  <div className="col-span-4 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                      False Negative
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-white">
                      {fn.toLocaleString()}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-rose-200/80">
                      {((fn / actualPositiveTotal) * 100).toFixed(1)}% FNR · {((fn / cmTotal) * 100).toFixed(1)}% total
                    </p>
                  </div>
                  <div className="col-span-4 rounded-xl border border-blue-400/30 bg-blue-500/10 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-300">
                      True Positive
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-white">
                      {tp.toLocaleString()}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-blue-200/80">
                      {((tp / actualPositiveTotal) * 100).toFixed(1)}% TPR · {((tp / cmTotal) * 100).toFixed(1)}% total
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Comparative Benchmark Chart */}
            <div className="glass-card p-6 lg:col-span-7">
              <h2 className="text-sm font-semibold text-white">
                Model Benchmark Comparison (%)
              </h2>
              <p className="text-xs text-slate-400">
                XGBoost vs Logistic Regression &amp; Random Forest baselines returned by GET /metrics
              </p>

              <div className="mt-4 h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="model" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} unit="%" domain={[0, 100]} />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={{
                        backgroundColor: 'rgba(13, 14, 22, 0.96)',
                        border: '1px solid rgba(255,255,255,0.14)',
                        borderRadius: '12px',
                        color: '#f4f4f6',
                      }}
                      itemStyle={{ color: '#f4f4f6' }}
                      labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                      formatter={(val: number) => `${val}%`}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="Accuracy" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Precision" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Recall" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="F1-Score" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="ROC-AUC" fill="#d4af37" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Model Feature Schema */}
          <div className="glass-card p-6">
            <h3 className="text-sm font-semibold text-white">
              Feature Pipeline Metadata ({data.features.length} Input Features)
            </h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                  Categorical Features ({data.categorical_features.length})
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {data.categorical_features.map((f) => (
                    <span
                      key={f}
                      className="rounded-lg border border-purple-400/25 bg-purple-500/10 px-2.5 py-1 font-mono text-xs text-purple-200"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Numeric Features ({data.numeric_features.length})
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {data.numeric_features.map((f) => (
                    <span
                      key={f}
                      className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-xs text-slate-200"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
