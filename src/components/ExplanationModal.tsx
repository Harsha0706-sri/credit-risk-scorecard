import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
import { Sparkles, TrendingDown, TrendingUp, X } from 'lucide-react';
import { apiService } from '../services/api';
import { ApplicantFeatures, IndividualExplanationResponse } from '../types/api';
import { formatShapFeatureName } from '../constants/features';
import { ErrorCard, LoadingCard } from './ui/GlassPrimitives';

interface ExplanationModalProps {
  applicant: ApplicantFeatures | null;
  applicantLabel?: string;
  creditScore?: number | null;
  riskLevel?: string;
  onClose: () => void;
}

export const ExplanationModal: React.FC<ExplanationModalProps> = ({
  applicant,
  applicantLabel,
  creditScore,
  riskLevel,
  onClose,
}) => {
  const [data, setData] = useState<IndividualExplanationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchExplanation = useCallback(async () => {
    if (!applicant) return;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const response = await apiService.explainApplicant(applicant);
      setData(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to retrieve SHAP explanation from POST /explanation.'
      );
    } finally {
      setLoading(false);
    }
  }, [applicant]);

  useEffect(() => {
    if (applicant) {
      void fetchExplanation();
    }
  }, [applicant, fetchExplanation]);

  const chartData = useMemo(() => {
    if (!data?.features) return [];
    return [...data.features]
      .sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value))
      .map((item) => {
        const formatted = formatShapFeatureName(item.feature);
        return {
          rawFeature: item.feature,
          name: formatted.code,
          label: formatted.label,
          shapValue: item.shap_value,
          absShap: Math.abs(item.shap_value),
        };
      });
  }, [data]);

  const riskIncreasing = useMemo(
    () => chartData.filter((d) => d.shapValue > 0),
    [chartData]
  );
  const riskDecreasing = useMemo(
    () => chartData.filter((d) => d.shapValue < 0),
    [chartData]
  );

  return (
    <AnimatePresence>
      {applicant && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-end bg-black/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-2xl flex-col border-l border-white/10 bg-[#0a0b11]/95 backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-400/30 bg-purple-500/15 text-purple-300">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">
                    SHAP Individual Explanation
                  </h2>
                  <p className="text-xs text-slate-400">
                    {applicantLabel || 'Applicant Feature Attribution'} · POST /explanation
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/10 p-1.5 text-slate-400 transition hover:border-white/25 hover:text-white"
                aria-label="Close explanation drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {/* Applicant Snapshot */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    Credit Limit
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-white">
                    Rs. {applicant.LIMIT_BAL.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Age</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-white">
                    {applicant.AGE} yrs
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    Default Prob
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-amber-300">
                    {data
                      ? `${(data.probability_default * 100).toFixed(2)}%`
                      : loading
                      ? 'Computing...'
                      : '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    Score / Risk
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-white">
                    {creditScore ?? '—'} {riskLevel ? `· ${riskLevel}` : ''}
                  </p>
                </div>
              </div>

              {loading && (
                <LoadingCard
                  label="Computing SHAP TreeExplainer Attributions..."
                  sublabel="Calling POST /explanation with applicant's 23 model features"
                />
              )}

              {error && !loading && (
                <ErrorCard
                  title="SHAP Explanation Failed"
                  message={error}
                  onRetry={() => void fetchExplanation()}
                />
              )}

              {data && !loading && (
                <>
                  {/* Chart */}
                  <div className="glass-card p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-white">
                          Feature Impact (SHAP Log-Odds Contribution)
                        </h3>
                        <p className="text-xs text-slate-400">
                          Positive values push risk higher; negative values lower default risk.
                        </p>
                      </div>
                    </div>

                    <div className="h-80 w-full min-w-0">
                      <ResponsiveContainer width="100%" height="100%" debounce={60}>
                        <BarChart
                          data={chartData}
                          layout="vertical"
                          margin={{ top: 8, right: 24, left: 20, bottom: 8 }}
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
                          <ReferenceLine x={0} stroke="rgba(255,255,255,0.3)" />
                          <Tooltip
                            cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                            contentStyle={{
                              backgroundColor: 'rgba(13, 14, 22, 0.96)',
                              border: '1px solid rgba(255,255,255,0.14)',
                              borderRadius: '12px',
                              color: '#f4f4f6',
                              fontSize: '12px',
                            }}
                            itemStyle={{ color: '#f4f4f6' }}
                            labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                            formatter={(val: number) => [
                              `${val >= 0 ? '+' : ''}${val.toFixed(4)}`,
                              'SHAP Value',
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
                            {chartData.map((entry) => (
                              <Cell
                                key={entry.rawFeature}
                                fill={entry.shapValue >= 0 ? '#f43f5e' : '#10b981'}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Summary Narrative */}
                  <div className="glass-card-gold p-5">
                    <h3 className="text-sm font-semibold text-amber-200">
                      Explanation Summary
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      The trained XGBoost model outputs a default probability of{' '}
                      <span className="font-mono font-semibold text-white">
                        {(data.probability_default * 100).toFixed(2)}%
                      </span>
                      .{' '}
                      {riskIncreasing.length > 0 ? (
                        <>
                          The strongest risk-increasing factor is{' '}
                          <span className="font-semibold text-rose-300">
                            {riskIncreasing[0].label}
                          </span>{' '}
                          ({`+${riskIncreasing[0].shapValue.toFixed(4)}`}).{' '}
                        </>
                      ) : (
                        'No top features produced positive risk-increasing contributions. '
                      )}
                      {riskDecreasing.length > 0 && (
                        <>
                          The strongest risk-mitigating factor is{' '}
                          <span className="font-semibold text-emerald-300">
                            {riskDecreasing[0].label}
                          </span>{' '}
                          ({riskDecreasing[0].shapValue.toFixed(4)}).
                        </>
                      )}
                    </p>
                  </div>

                  {/* Split Drivers */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="glass-card p-4">
                      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-300">
                        <TrendingUp className="h-4 w-4" />
                        Risk-Increasing Drivers ({riskIncreasing.length})
                      </div>
                      {riskIncreasing.length === 0 ? (
                        <p className="text-xs text-slate-400">
                          None among top returned features.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {riskIncreasing.map((item) => (
                            <li
                              key={item.rawFeature}
                              className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/15 bg-rose-500/5 px-3 py-2 text-xs"
                            >
                              <span className="truncate text-slate-200">{item.label}</span>
                              <span className="font-mono font-semibold text-rose-300">
                                +{item.shapValue.toFixed(4)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="glass-card p-4">
                      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                        <TrendingDown className="h-4 w-4" />
                        Risk-Mitigating Drivers ({riskDecreasing.length})
                      </div>
                      {riskDecreasing.length === 0 ? (
                        <p className="text-xs text-slate-400">
                          None among top returned features.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {riskDecreasing.map((item) => (
                            <li
                              key={item.rawFeature}
                              className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/15 bg-emerald-500/5 px-3 py-2 text-xs"
                            >
                              <span className="truncate text-slate-200">{item.label}</span>
                              <span className="font-mono font-semibold text-emerald-300">
                                {item.shapValue.toFixed(4)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
