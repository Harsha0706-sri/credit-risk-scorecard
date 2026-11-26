import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowRight,
  Award,
  Calculator,
  FileSpreadsheet,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { usePredictionHistory } from '../context/PredictionHistoryContext';
import { apiService } from '../services/api';
import { MetricsResponse, PredictionHistoryEntry } from '../types/api';
import { ExplanationModal } from '../components/ExplanationModal';
import {
  EmptyStateCard,
  PageHeader,
  RiskBadge,
  StatCard,
} from '../components/ui/GlassPrimitives';

const RISK_COLORS: Record<string, string> = {
  LOW: '#10b981',
  MEDIUM: '#f59e0b',
  MODERATE: '#f59e0b',
  HIGH: '#f43f5e',
};

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(13, 14, 22, 0.96)',
  border: '1px solid rgba(255,255,255,0.14)',
  borderRadius: '12px',
  color: '#f4f4f6',
  fontSize: '12px',
};

export const DashboardPage: React.FC = () => {
  const { history, health } = usePredictionHistory();
  const [metricsMeta, setMetricsMeta] = useState<MetricsResponse | null>(null);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<PredictionHistoryEntry | null>(null);

  useEffect(() => {
    let active = true;
    apiService
      .getMetrics()
      .then((res) => {
        if (active) setMetricsMeta(res);
      })
      .catch((err) => {
        if (active) {
          setMetricsError(err instanceof Error ? err.message : 'Unable to load model metadata');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = history.length;
    const low = history.filter((h) => h.riskLevel === 'LOW').length;
    const medium = history.filter(
      (h) => h.riskLevel === 'MEDIUM' || h.riskLevel === 'MODERATE'
    ).length;
    const high = history.filter((h) => h.riskLevel === 'HIGH').length;
    const scored = history.filter((h) => typeof h.creditScore === 'number');
    const avgScore =
      scored.length > 0
        ? Math.round(scored.reduce((sum, h) => sum + (h.creditScore ?? 0), 0) / scored.length)
        : null;

    return { total, low, medium, high, avgScore };
  }, [history]);

  const riskDistribution = useMemo(() => {
    if (history.length === 0) return [];
    const counts: Record<string, number> = {};
    for (const item of history) {
      const key = item.riskLevel || 'UNKNOWN';
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      pct: ((value / history.length) * 100).toFixed(1),
      color: RISK_COLORS[name] || '#8b5cf6',
    }));
  }, [history]);

  const predictionDistribution = useMemo(() => {
    if (history.length === 0) return [];
    const noDefault = history.filter((h) => h.prediction === 0).length;
    const def = history.filter((h) => h.prediction === 1).length;
    return [
      {
        name: 'No Default (0)',
        count: noDefault,
        pct: ((noDefault / history.length) * 100).toFixed(1),
        fill: '#10b981',
      },
      {
        name: 'Default (1)',
        count: def,
        pct: ((def / history.length) * 100).toFixed(1),
        fill: '#f43f5e',
      },
    ];
  }, [history]);

  const scoreDistribution = useMemo(() => {
    const scored = history.filter((h) => typeof h.creditScore === 'number');
    if (scored.length === 0) return [];
    const buckets = [
      { range: '300-499', min: 0, max: 499, count: 0 },
      { range: '500-599', min: 500, max: 599, count: 0 },
      { range: '600-699', min: 600, max: 699, count: 0 },
      { range: '700-799', min: 700, max: 799, count: 0 },
      { range: '800-900', min: 800, max: 950, count: 0 },
    ];
    for (const item of scored) {
      const s = item.creditScore ?? 0;
      const bucket = buckets.find((b) => s >= b.min && s <= b.max);
      if (bucket) bucket.count += 1;
    }
    return buckets;
  }, [history]);

  const recentActivity = useMemo(() => history.slice(0, 8), [history]);
  const xgbMetrics = metricsMeta?.metrics?.[metricsMeta.best_model] ?? metricsMeta?.metrics?.xgboost;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Live Telemetry & Session Scorecard"
        title="Executive Credit Risk Dashboard"
        subtitle="Real-time overview of applicants evaluated through the XGBoost credit scoring engine, live model health, and risk segmentation."
        actions={
          <>
            <Link to="/predict" className="btn-primary-gold">
              <Calculator className="h-4 w-4" />
              New Prediction
            </Link>
            <Link to="/batch" className="btn-secondary-glass">
              <FileSpreadsheet className="h-4 w-4" />
              Batch CSV Upload
            </Link>
          </>
        }
      />

      {/* Live Backend Model Strip */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-400" />
            <span className="text-slate-400">Active Model:</span>
            <span className="font-mono font-semibold uppercase text-amber-300">
              {health?.model || metricsMeta?.best_model || 'Connecting...'}
            </span>
          </div>
          {metricsMeta && (
            <>
              <span className="hidden text-slate-600 sm:inline">|</span>
              <div>
                <span className="text-slate-400">Dataset:</span>{' '}
                <span className="font-medium text-slate-200">{metricsMeta.dataset}</span>
              </div>
            </>
          )}
          {xgbMetrics && (
            <>
              <span className="hidden text-slate-600 md:inline">|</span>
              <div>
                <span className="text-slate-400">ROC-AUC:</span>{' '}
                <span className="font-mono font-semibold text-purple-300">
                  {xgbMetrics.roc_auc.toFixed(4)}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Accuracy:</span>{' '}
                <span className="font-mono font-semibold text-blue-300">
                  {(xgbMetrics.accuracy * 100).toFixed(2)}%
                </span>
              </div>
            </>
          )}
          {metricsError && <span className="text-rose-300">{metricsError}</span>}
        </div>
        <Link
          to="/performance"
          className="inline-flex items-center gap-1 font-medium text-amber-300 hover:text-amber-200"
        >
          Model Metrics <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total Applications"
          value={stats.total}
          subtext={stats.total > 0 ? 'Real backend predictions' : 'No predictions run yet'}
          icon={<Users className="h-5 w-5" />}
          accent="purple"
        />
        <StatCard
          label="Low Risk Applicants"
          value={stats.low}
          subtext={
            stats.total > 0
              ? `${((stats.low / stats.total) * 100).toFixed(1)}% of evaluated`
              : 'Awaiting evaluation'
          }
          icon={<ShieldCheck className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Medium Risk Applicants"
          value={stats.medium}
          subtext={
            stats.total > 0
              ? `${((stats.medium / stats.total) * 100).toFixed(1)}% of evaluated`
              : 'Awaiting evaluation'
          }
          icon={<Sparkles className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="High Risk Applicants"
          value={stats.high}
          subtext={
            stats.total > 0
              ? `${((stats.high / stats.total) * 100).toFixed(1)}% of evaluated`
              : 'Awaiting evaluation'
          }
          icon={<ShieldAlert className="h-5 w-5" />}
          accent="rose"
        />
        <StatCard
          label="Average Credit Score"
          value={stats.avgScore !== null ? stats.avgScore : '—'}
          subtext={
            stats.avgScore !== null ? 'Scale 300–900 · Scored apps' : 'Populated after /predict'
          }
          icon={<Award className="h-5 w-5" />}
          accent="gold"
        />
      </div>

      {history.length === 0 ? (
        <EmptyStateCard
          title="No Live Predictions Recorded Yet"
          description="This dashboard displays real statistics from predictions executed against the FastAPI XGBoost backend (never synthetic demo numbers). Run an individual applicant assessment or upload a CSV batch to populate all risk distributions and scorecards."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/predict" className="btn-primary-gold">
                <Calculator className="h-4 w-4" />
                Run Credit Prediction
              </Link>
              <Link to="/batch" className="btn-secondary-glass">
                <FileSpreadsheet className="h-4 w-4" />
                Upload Batch CSV
              </Link>
            </div>
          }
        />
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Risk Distribution */}
            <div className="glass-card flex flex-col p-5">
              <div>
                <h2 className="text-sm font-semibold text-white">Risk Distribution</h2>
                <p className="text-xs text-slate-400">
                  Breakdown by backend-assigned risk tier
                </p>
              </div>
              <div className="mt-4 h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={riskDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={84}
                      paddingAngle={4}
                    >
                      {riskDistribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={{ color: '#f4f4f6' }}
                      labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                      formatter={(val: number, name: string, item) => [
                        `${val} applicants (${item.payload.pct}%)`,
                        name,
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-auto flex flex-wrap justify-center gap-x-4 gap-y-2 border-t border-white/[0.06] pt-3 text-xs">
                {riskDistribution.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-300">
                      {item.name}: <strong className="text-white">{item.value}</strong> ({item.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Credit Score Distribution */}
            <div className="glass-card flex flex-col p-5">
              <div>
                <h2 className="text-sm font-semibold text-white">Credit Score Distribution</h2>
                <p className="text-xs text-slate-400">
                  Score bands (300–900) computed by XGBoost scoring service
                </p>
              </div>
              <div className="mt-4 h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scoreDistribution} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis
                      dataKey="range"
                      stroke="#94a3b8"
                      tick={{ fill: '#cbd5e1', fontSize: 11 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke="#94a3b8"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={{ color: '#f4f4f6' }}
                      labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                      formatter={(val: number) => [`${val} applicants`, 'Count']}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                    <Bar
                      dataKey="count"
                      name="Scored Applicants"
                      fill="#d4af37"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Prediction Distribution */}
            <div className="glass-card flex flex-col p-5">
              <div>
                <h2 className="text-sm font-semibold text-white">Prediction Distribution</h2>
                <p className="text-xs text-slate-400">
                  Binary default classification outcomes across evaluated records
                </p>
              </div>
              <div className="mt-4 h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={predictionDistribution} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis
                      dataKey="name"
                      stroke="#94a3b8"
                      tick={{ fill: '#cbd5e1', fontSize: 11 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke="#94a3b8"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={{ color: '#f4f4f6' }}
                      labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                      formatter={(val: number, _, item) => [
                        `${val} applicants (${item.payload.pct}%)`,
                        'Outcome',
                      ]}
                    />
                    <Bar dataKey="count" name="Applicants" radius={[6, 6, 0, 0]}>
                      {predictionDistribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-auto flex justify-center gap-5 border-t border-white/[0.06] pt-3 text-xs">
                {predictionDistribution.map((entry) => (
                  <div key={entry.name} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: entry.fill }}
                    />
                    <span className="text-slate-300">
                      {entry.name}: <strong className="text-white">{entry.count}</strong> ({entry.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Prediction Activity */}
          <div className="glass-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-6 py-4">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Recent Prediction Activity
                </h2>
                <p className="text-xs text-slate-400">
                  Latest {recentActivity.length} real predictions from POST /predict and POST /batch_predict
                </p>
              </div>
              <Link
                to="/history"
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200"
              >
                View Full History <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-3">Applicant ID</th>
                    <th className="px-6 py-3">Source</th>
                    <th className="px-6 py-3">Credit Limit (Rs.)</th>
                    <th className="px-6 py-3">Prediction</th>
                    <th className="px-6 py-3">Default Prob</th>
                    <th className="px-6 py-3">Credit Score</th>
                    <th className="px-6 py-3">Risk Category</th>
                    <th className="px-6 py-3">Timestamp</th>
                    <th className="px-6 py-3 text-right">SHAP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {recentActivity.map((item) => (
                    <tr key={item.id} className="transition hover:bg-white/[0.03]">
                      <td className="px-6 py-3.5 font-mono text-slate-200">
                        {item.applicantId.slice(0, 18)}
                      </td>
                      <td className="px-6 py-3.5 capitalize text-slate-300">{item.source}</td>
                      <td className="px-6 py-3.5 font-mono text-slate-300">
                        Rs. {item.features.LIMIT_BAL.toLocaleString('en-IN')}
                      </td>
                      <td className="px-6 py-3.5 font-medium text-white">
                        {item.predictionLabel}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-amber-200">
                        {(item.probabilityDefault * 100).toFixed(2)}%
                      </td>
                      <td className="px-6 py-3.5 font-mono font-semibold text-white">
                        {item.creditScore ?? '—'}
                      </td>
                      <td className="px-6 py-3.5">
                        <RiskBadge risk={item.riskLevel} />
                      </td>
                      <td className="px-6 py-3.5 text-slate-400">
                        {new Date(item.timestamp).toLocaleString()}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedActivity(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-purple-400/30 bg-purple-500/15 px-2.5 py-1 text-[11px] font-medium text-purple-200 transition hover:border-amber-400/40 hover:text-white"
                        >
                          <Sparkles className="h-3 w-3 text-amber-300" />
                          Explain
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <ExplanationModal
        applicant={selectedActivity ? selectedActivity.features : null}
        applicantLabel={
          selectedActivity ? `Applicant: ${selectedActivity.applicantId}` : undefined
        }
        creditScore={selectedActivity?.creditScore}
        riskLevel={selectedActivity?.riskLevel}
        onClose={() => setSelectedActivity(null)}
      />
    </div>
  );
};
