import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Loader2,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  DEFAULT_APPLICANT_FEATURES,
  formatShapFeatureName,
  SAMPLE_INPUT_PROFILES,
} from '../constants/features';
import { usePredictionHistory } from '../context/PredictionHistoryContext';
import { apiService } from '../services/api';
import {
  ApplicantFeatures,
  GlobalExplanationResponse,
  IndividualExplanationResponse,
} from '../types/api';
import {
  ErrorCard,
  LoadingCard,
  PageHeader,
  RiskBadge,
} from '../components/ui/GlassPrimitives';

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(13, 14, 22, 0.96)',
  border: '1px solid rgba(255,255,255,0.14)',
  borderRadius: '12px',
  color: '#f4f4f6',
  fontSize: '12px',
};

export const ExplainabilityPage: React.FC = () => {
  const { history } = usePredictionHistory();

  // Global SHAP state (GET /explanation)
  const [globalData, setGlobalData] = useState<GlobalExplanationResponse | null>(null);
  const [globalLoading, setGlobalLoading] = useState<boolean>(true);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Individual SHAP state (POST /explanation)
  const [selectedHistoryId, setSelectedHistoryId] = useState<string>('custom');
  const [applicant, setApplicant] = useState<ApplicantFeatures>(DEFAULT_APPLICANT_FEATURES);
  const [indivData, setIndivData] = useState<IndividualExplanationResponse | null>(null);
  const [indivLoading, setIndivLoading] = useState<boolean>(false);
  const [indivError, setIndivError] = useState<string | null>(null);

  const loadGlobal = useCallback(async () => {
    setGlobalLoading(true);
    setGlobalError(null);
    try {
      const res = await apiService.getGlobalExplanation();
      setGlobalData(res);
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Unable to fetch global SHAP feature importance.'
      );
    } finally {
      setGlobalLoading(false);
    }
  }, []);

  const runIndividualExplanation = useCallback(async (target: ApplicantFeatures) => {
    setIndivLoading(true);
    setIndivError(null);
    try {
      const res = await apiService.explainApplicant(target);
      setIndivData(res);
    } catch (err) {
      setIndivError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch individual SHAP explanation from POST /explanation.'
      );
    } finally {
      setIndivLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGlobal();
  }, [loadGlobal]);

  useEffect(() => {
    void runIndividualExplanation(DEFAULT_APPLICANT_FEATURES);
  }, [runIndividualExplanation]);

  const handleSelectHistory = (id: string) => {
    setSelectedHistoryId(id);
    if (id === 'custom') return;
    const found = history.find((h) => h.id === id);
    if (found) {
      setApplicant({ ...found.features });
      void runIndividualExplanation(found.features);
    }
  };

  const globalChartData = useMemo(() => {
    if (!globalData?.features) return [];
    return [...globalData.features]
      .sort((a, b) => b.mean_abs_shap - a.mean_abs_shap)
      .slice(0, 15)
      .map((f) => {
        const formatted = formatShapFeatureName(f.feature);
        return {
          raw: f.feature,
          name: formatted.code,
          label: formatted.label,
          importance: f.mean_abs_shap,
        };
      });
  }, [globalData]);

  const indivChartData = useMemo(() => {
    if (!indivData?.features) return [];
    return [...indivData.features]
      .sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value))
      .map((f) => {
        const formatted = formatShapFeatureName(f.feature);
        return {
          raw: f.feature,
          name: formatted.code,
          label: formatted.label,
          shapValue: f.shap_value,
        };
      });
  }, [indivData]);

  const positiveDrivers = useMemo(
    () => indivChartData.filter((d) => d.shapValue > 0),
    [indivChartData]
  );
  const negativeDrivers = useMemo(
    () => indivChartData.filter((d) => d.shapValue < 0),
    [indivChartData]
  );

  const strongestPositive = positiveDrivers[0] ?? null;
  const strongestNegative = negativeDrivers[0] ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="GET & POST /explanation · SHAP TreeExplainer"
        title="Model Explainability Dashboard"
        subtitle="Inspect global XGBoost feature importance across the training distribution alongside individual applicant SHAP force contributions."
        actions={
          <button
            type="button"
            onClick={() => void loadGlobal()}
            className="btn-secondary-glass text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${globalLoading ? 'animate-spin' : ''}`} />
            Refresh Global SHAP
          </button>
        }
      />

      {/* Global SHAP Importance Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Global SHAP Feature Importance
            </h2>
            <p className="text-xs text-slate-400">
              Mean absolute SHAP impact (|SHAP|) returned from GET /explanation
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#d4af37]" /> Top 3 Drivers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#8b5cf6]" /> Secondary Drivers
            </span>
          </div>
        </div>

        {globalLoading && <LoadingCard label="Loading Global SHAP Importances..." />}
        {globalError && !globalLoading && (
          <ErrorCard
            title="Failed to Load Global Explanation"
            message={globalError}
            onRetry={() => void loadGlobal()}
          />
        )}

        {globalData && !globalLoading && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="glass-card p-6 lg:col-span-8">
              <h3 className="text-sm font-semibold text-white">
                Top 15 Global Predictors by Mean |SHAP Value|
              </h3>
              <div className="mt-4 h-96 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={globalChartData}
                    layout="vertical"
                    margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis
                      type="number"
                      stroke="#94a3b8"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      tickFormatter={(v: number) => v.toFixed(2)}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={102}
                      stroke="#94a3b8"
                      tick={{ fill: '#e2e8f0', fontSize: 11 }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={{ color: '#f4f4f6' }}
                      labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                      formatter={(val: number) => [val.toFixed(4), 'Mean |SHAP|']}
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.label || ''
                      }
                    />
                    <Bar
                      dataKey="importance"
                      barSize={16}
                      isAnimationActive={false}
                      radius={[0, 6, 6, 0]}
                    >
                      {globalChartData.map((entry, idx) => (
                        <Cell
                          key={entry.raw}
                          fill={idx < 3 ? '#d4af37' : idx < 8 ? '#8b5cf6' : '#3b82f6'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card overflow-hidden lg:col-span-4">
              <div className="border-b border-white/[0.08] px-5 py-4">
                <h3 className="text-sm font-semibold text-white">
                  Global Feature Ranking ({globalData.features.length})
                </h3>
                <p className="text-xs text-slate-400">Sorted by mean |SHAP| impact</p>
              </div>
              <div className="max-h-96 divide-y divide-white/[0.05] overflow-y-auto">
                {globalData.features.map((f, index) => {
                  const formatted = formatShapFeatureName(f.feature);
                  return (
                    <div
                      key={f.feature}
                      className="flex items-center justify-between px-5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <span className="mr-2 font-mono text-slate-500">
                          #{index + 1}
                        </span>
                        <span className="truncate font-medium text-slate-200">
                          {formatted.label}
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-amber-300">
                        {f.mean_abs_shap.toFixed(4)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Individual SHAP Explanation Section */}
      <section className="space-y-4 border-t border-white/[0.08] pt-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Individual Prediction Explanation
            </h2>
            <p className="text-xs text-slate-400">
              Select a recently predicted applicant or adjust key parameters to query POST /explanation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SAMPLE_INPUT_PROFILES.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  setSelectedHistoryId('custom');
                  setApplicant({ ...p.features });
                  void runIndividualExplanation(p.features);
                }}
                className="btn-secondary-glass text-xs"
              >
                Load {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
            <div className="md:col-span-2">
              <label className="text-xs font-medium text-slate-300">
                Select Applicant from Session History
              </label>
              <select
                value={selectedHistoryId}
                onChange={(e) => handleSelectHistory(e.target.value)}
                className="glass-input mt-1.5 text-xs"
              >
                <option value="custom" className="bg-[#0d0e14]">
                  Custom Input Parameters (Below)
                </option>
                {history.map((h) => (
                  <option key={h.id} value={h.id} className="bg-[#0d0e14]">
                    {h.applicantId.slice(0, 14)} · Score {h.creditScore ?? '—'} ·{' '}
                    {(h.probabilityDefault * 100).toFixed(1)}% ({h.riskLevel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-300">
                  Credit Limit (LIMIT_BAL)
                </label>
                <span className="font-mono text-[11px] font-semibold text-amber-200">
                  Rs. {applicant.LIMIT_BAL.toLocaleString('en-IN')}
                </span>
              </div>
              <input
                type="number"
                min={0}
                step={5000}
                value={applicant.LIMIT_BAL}
                onChange={(e) => {
                  setSelectedHistoryId('custom');
                  setApplicant((prev) => ({
                    ...prev,
                    LIMIT_BAL: Math.max(0, Number(e.target.value)),
                  }));
                }}
                className="glass-input mt-1.5 font-mono text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300">
                Recent Status (PAY_0)
              </label>
              <input
                type="number"
                min={-2}
                max={9}
                value={applicant.PAY_0}
                onChange={(e) => {
                  setSelectedHistoryId('custom');
                  setApplicant((prev) => ({
                    ...prev,
                    PAY_0: Math.min(9, Math.max(-2, Math.trunc(Number(e.target.value)))),
                  }));
                }}
                className="glass-input mt-1.5 font-mono text-xs"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                disabled={indivLoading}
                onClick={() => void runIndividualExplanation(applicant)}
                className="btn-primary-gold w-full text-xs"
              >
                {indivLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Explaining...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Explain Applicant
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {indivError && (
          <ErrorCard
            title="Individual Explanation Failed"
            message={indivError}
            onRetry={() => void runIndividualExplanation(applicant)}
          />
        )}

        {indivLoading && (
          <LoadingCard label="Computing Individual SHAP Contributions..." />
        )}

        {indivData && !indivLoading && (
          <div className="space-y-5">
            {/* Highlight Cards for Strongest Positive & Negative Drivers */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="glass-card border-rose-500/25 p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-300">
                    <TrendingUp className="h-4 w-4" />
                    Strongest Risk-Increasing Feature
                  </span>
                  {strongestPositive && (
                    <span className="font-mono text-sm font-bold text-rose-300">
                      +{strongestPositive.shapValue.toFixed(4)}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm font-semibold text-white">
                  {strongestPositive
                    ? strongestPositive.label
                    : 'No positive risk-increasing features in top attributions'}
                </p>
              </div>

              <div className="glass-card border-emerald-500/25 p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    <TrendingDown className="h-4 w-4" />
                    Strongest Risk-Reducing Feature
                  </span>
                  {strongestNegative && (
                    <span className="font-mono text-sm font-bold text-emerald-300">
                      {strongestNegative.shapValue.toFixed(4)}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm font-semibold text-white">
                  {strongestNegative
                    ? strongestNegative.label
                    : 'No negative risk-reducing features in top attributions'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="glass-card p-6 lg:col-span-7">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Positive &amp; Negative Feature Contributions
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#f43f5e]" /> Increases Default Risk (+SHAP)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#10b981]" /> Reduces Default Risk (-SHAP)
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-300">
                      Default Prob:{' '}
                      <strong className="text-amber-300">
                        {(indivData.probability_default * 100).toFixed(2)}%
                      </strong>
                    </span>
                    <RiskBadge
                      risk={
                        indivData.probability_default >= 0.5
                          ? 'HIGH'
                          : indivData.probability_default >= 0.25
                          ? 'MEDIUM'
                          : 'LOW'
                      }
                    />
                  </div>
                </div>

                <div className="h-80 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={indivChartData}
                      layout="vertical"
                      margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis
                        type="number"
                        domain={[
                          (dataMin: number) => Math.min(dataMin * 1.15, -0.05),
                          (dataMax: number) => Math.max(dataMax * 1.15, 0.05),
                        ]}
                        stroke="#94a3b8"
                        tick={{ fill: '#94a3b8', fontSize: 11 }}
                        tickFormatter={(v: number) => v.toFixed(2)}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={108}
                        stroke="#94a3b8"
                        tick={{ fill: '#e2e8f0', fontSize: 11 }}
                      />
                      <ReferenceLine x={0} stroke="rgba(255,255,255,0.28)" />
                      <Tooltip
                        cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                        contentStyle={TOOLTIP_STYLE}
                        itemStyle={{ color: '#f4f4f6' }}
                        labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                        formatter={(val: number) => [
                          `${val >= 0 ? '+' : ''}${val.toFixed(4)}`,
                          'SHAP Impact',
                        ]}
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.label || ''
                        }
                      />
                      <Bar
                        dataKey="shapValue"
                        barSize={16}
                        isAnimationActive={false}
                        radius={[4, 4, 4, 4]}
                      >
                        {indivChartData.map((entry) => (
                          <Cell
                            key={entry.raw}
                            fill={entry.shapValue >= 0 ? '#f43f5e' : '#10b981'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-5">
                <div className="glass-card-gold p-5">
                  <h3 className="text-sm font-semibold text-amber-200">
                    Explanation Summary
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    For this applicant profile (Rs. {applicant.LIMIT_BAL.toLocaleString('en-IN')} limit,{' '}
                    {applicant.AGE} yrs), the XGBoost model outputs a{' '}
                    <strong className="font-mono text-white">
                      {(indivData.probability_default * 100).toFixed(2)}%
                    </strong>{' '}
                    default probability.{' '}
                    {positiveDrivers.length > 0 ? (
                      <>
                        Upward default risk is driven by{' '}
                        {positiveDrivers
                          .slice(0, 2)
                          .map((d) => `${d.label} (+${d.shapValue.toFixed(4)})`)
                          .join(' and ')}
                        .{' '}
                      </>
                    ) : (
                      'None of the top returned SHAP features increase default risk. '
                    )}
                    {negativeDrivers.length > 0 && (
                      <>
                        Risk is offset primarily by{' '}
                        {negativeDrivers
                          .slice(0, 2)
                          .map((d) => `${d.label} (${d.shapValue.toFixed(4)})`)
                          .join(' and ')}
                        .
                      </>
                    )}
                  </p>
                </div>

                <div className="glass-card p-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                        <TrendingUp className="h-3.5 w-3.5" />
                        Risk Increasing ({positiveDrivers.length})
                      </div>
                      <div className="space-y-1.5">
                        {positiveDrivers.length === 0 ? (
                          <p className="text-xs text-slate-400">None in top drivers.</p>
                        ) : (
                          positiveDrivers.map((d) => (
                            <div
                              key={d.raw}
                              className="flex items-center justify-between rounded-lg bg-rose-500/10 px-2.5 py-1.5 text-[11px]"
                            >
                              <span className="truncate pr-2 text-slate-200">{d.name}</span>
                              <span className="font-mono font-semibold text-rose-300">
                                +{d.shapValue.toFixed(4)}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                        <TrendingDown className="h-3.5 w-3.5" />
                        Risk Reducing ({negativeDrivers.length})
                      </div>
                      <div className="space-y-1.5">
                        {negativeDrivers.length === 0 ? (
                          <p className="text-xs text-slate-400">None in top drivers.</p>
                        ) : (
                          negativeDrivers.map((d) => (
                            <div
                              key={d.raw}
                              className="flex items-center justify-between rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-[11px]"
                            >
                              <span className="truncate pr-2 text-slate-200">{d.name}</span>
                              <span className="font-mono font-semibold text-emerald-300">
                                {d.shapValue.toFixed(4)}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
