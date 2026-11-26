import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Info,
  RefreshCw,
  Scale,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { apiService } from '../services/api';
import { FairnessResponse } from '../types/api';
import {
  EmptyStateCard,
  ErrorCard,
  LoadingCard,
  PageHeader,
} from '../components/ui/GlassPrimitives';

const GROUP_DISPLAY_LABELS: Record<string, Record<string, string>> = {
  SEX: {
    '1': 'Male (SEX = 1)',
    '2': 'Female (SEX = 2)',
  },
};

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(13, 14, 22, 0.96)',
  border: '1px solid rgba(255,255,255,0.14)',
  borderRadius: '12px',
  color: '#f4f4f6',
  fontSize: '12px',
};

const RESPONSIBLE_AI_TOPICS = [
  {
    title: 'Potential Demographic Bias',
    body: 'Credit datasets reflect historical lending and socioeconomic patterns. Even when protected attributes such as SEX or AGE do not rank as top global SHAP splitters, proxy correlations across credit limits (LIMIT_BAL) or bill balances can induce disparate outcomes.',
  },
  {
    title: 'Dataset Imbalance & Cohort Representation',
    body: 'In the UCI Credit Card dataset, non-default cases (~78%) outnumber defaults (~22%), and subgroup sample sizes vary (e.g., Female n=3,598 vs Male n=2,402 in the test split; smaller sample counts in older age brackets). Smaller cohorts yield wider metric variance.',
  },
  {
    title: 'Model & Threshold Limitations',
    body: 'Fairness metrics here are computed at a single probability threshold (0.25). Adjusting the decision cutoff or calibrating probabilities per cohort changes demographic parity and error-rate trade-offs—satisficing all fairness criteria simultaneously is mathematically impossible when base rates differ.',
  },
  {
    title: 'Continuous Fairness Monitoring',
    body: 'Post-deployment monitoring should track drift in selection rates, False Positive Rates (wrongly flagged low-risk borrowers), and False Negative Rates across protected segments over rolling quarterly windows rather than relying on a one-time audit.',
  },
  {
    title: 'Responsible Deployment Considerations',
    body: 'Automated credit scores should be paired with human-in-the-loop review, transparent adverse-action explanations (SHAP reason codes), and regulatory governance frameworks before any real-world underwriting use.',
  },
];

export const FairnessAnalysisPage: React.FC = () => {
  const [data, setData] = useState<FairnessResponse | null>(null);
  const [selectedAttribute, setSelectedAttribute] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadFairness = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiService.getFairness();
      setData(res);
      const keys = Object.keys(res);
      if (keys.length > 0) {
        setSelectedAttribute((prev) =>
          prev && res[prev] ? prev : keys.includes('SEX') ? 'SEX' : keys[0]
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to retrieve fairness metrics from GET /fairness.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFairness();
  }, [loadFairness]);

  const attributeKeys = useMemo(() => (data ? Object.keys(data) : []), [data]);
  const activeReport = useMemo(
    () => (data && selectedAttribute ? data[selectedAttribute] : null),
    [data, selectedAttribute]
  );

  const groupRows = useMemo(() => {
    if (!activeReport?.groups) return [];
    return Object.entries(activeReport.groups).map(([groupKey, metrics]) => {
      const displayName =
        GROUP_DISPLAY_LABELS[activeReport.attribute]?.[groupKey] ?? groupKey;
      return {
        groupKey,
        name: displayName,
        sampleSize: metrics.sample_size,
        selectionRatePct: Number((metrics.selection_rate * 100).toFixed(2)),
        tprPct: Number((metrics.true_positive_rate * 100).toFixed(2)),
        fprPct: Number((metrics.false_positive_rate * 100).toFixed(2)),
        fnrPct: Number((metrics.false_negative_rate * 100).toFixed(2)),
      };
    });
  }, [activeReport]);

  const derivedSummary = useMemo(() => {
    if (!activeReport || groupRows.length === 0) return null;
    const sortedBySelection = [...groupRows].sort(
      (a, b) => b.selectionRatePct - a.selectionRatePct
    );
    const highestSel = sortedBySelection[0];
    const lowestSel = sortedBySelection[sortedBySelection.length - 1];

    const sortedByFpr = [...groupRows].sort((a, b) => b.fprPct - a.fprPct);
    const highestFpr = sortedByFpr[0];
    const lowestFpr = sortedByFpr[sortedByFpr.length - 1];

    const sortedByFnr = [...groupRows].sort((a, b) => b.fnrPct - a.fnrPct);
    const highestFnr = sortedByFnr[0];
    const lowestFnr = sortedByFnr[sortedByFnr.length - 1];

    return {
      highestSel,
      lowestSel,
      selectionGapPct: Number(
        (highestSel.selectionRatePct - lowestSel.selectionRatePct).toFixed(2)
      ),
      highestFpr,
      lowestFpr,
      fprGapPct: Number((highestFpr.fprPct - lowestFpr.fprPct).toFixed(2)),
      highestFnr,
      lowestFnr,
      fnrGapPct: Number((highestFnr.fnrPct - lowestFnr.fnrPct).toFixed(2)),
    };
  }, [activeReport, groupRows]);

  const fairnessBarData = useMemo(() => {
    if (!activeReport) return [];
    return [
      {
        metric: 'Demographic Parity Diff',
        value: Number(activeReport.demographic_parity_difference.toFixed(4)),
        fill: '#8b5cf6',
      },
      {
        metric: 'Equal Opportunity Diff',
        value: Number(activeReport.equal_opportunity_difference.toFixed(4)),
        fill: '#3b82f6',
      },
      {
        metric: 'Equalized Odds Diff',
        value: Number(activeReport.equalized_odds_difference.toFixed(4)),
        fill: '#f59e0b',
      },
      {
        metric: 'Disparate Impact Ratio',
        value: Number(activeReport.disparate_impact_ratio.toFixed(4)),
        fill: activeReport.disparate_impact_ratio >= 0.8 ? '#10b981' : '#f43f5e',
      },
    ];
  }, [activeReport]);

  const metricCards = useMemo(() => {
    if (!activeReport || !derivedSummary) return [];

    const dpd = activeReport.demographic_parity_difference;
    const di = activeReport.disparate_impact_ratio;
    const eod = activeReport.equal_opportunity_difference;
    const eodds = activeReport.equalized_odds_difference;

    return [
      {
        name: 'Demographic Parity Difference',
        value: dpd.toFixed(4),
        badge: dpd <= 0.1 ? 'Moderate/Low Gap' : 'Elevated Gap',
        badgeTone: dpd <= 0.1 ? 'text-amber-300 border-amber-400/30 bg-amber-500/10' : 'text-rose-300 border-rose-400/30 bg-rose-500/10',
        explanation:
          'Absolute difference between maximum and minimum positive (default-risk) selection rates across demographic groups (0.00 = exact parity).',
        interpretation: `Selection rates vary by ${(dpd * 100).toFixed(2)} percentage points across ${activeReport.attribute} cohorts (${derivedSummary.highestSel.name} highest at ${derivedSummary.highestSel.selectionRatePct}% vs ${derivedSummary.lowestSel.name} at ${derivedSummary.lowestSel.selectionRatePct}%).`,
      },
      {
        name: 'Disparate Impact Ratio',
        value: di.toFixed(4),
        badge: di >= 0.8 ? '>= 0.80 (Four-Fifths Rule)' : '< 0.80 Threshold Alert',
        badgeTone:
          di >= 0.8
            ? 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10'
            : 'text-rose-300 border-rose-400/30 bg-rose-500/10',
        explanation:
          'Ratio of the lowest group selection rate to the highest group selection rate. Commonly benchmarked against the 0.80 (80%) heuristic.',
        interpretation:
          di >= 0.8
            ? `At ${di.toFixed(4)}, the lowest-flagged group receives at least 80% of the highest group's selection rate, though a ${((1 - di) * 100).toFixed(1)}% relative gap remains.`
            : `At ${di.toFixed(4)}, the ratio falls below the 0.80 heuristic, indicating measurable disparity in positive prediction rates across ${activeReport.attribute}.`,
      },
      {
        name: 'Equal Opportunity Difference',
        value: eod.toFixed(4),
        badge: eod <= 0.05 ? 'Tight TPR Alignment' : 'TPR Disparity',
        badgeTone:
          eod <= 0.05
            ? 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10'
            : 'text-amber-300 border-amber-400/30 bg-amber-500/10',
        explanation:
          'Difference in True Positive Rate (TPR) between demographic groups—measuring consistency in identifying actual default cases.',
        interpretation: `A TPR gap of ${(eod * 100).toFixed(2)} percentage points indicates ${
          eod <= 0.05
            ? 'relatively consistent sensitivity across groups'
            : 'notable variation in true-default detection across groups'
        }.`,
      },
      {
        name: 'Equalized Odds Difference',
        value: eodds.toFixed(4),
        badge: eodds <= 0.05 ? 'Balanced Error Rates' : 'Error-Rate Gap',
        badgeTone:
          eodds <= 0.05
            ? 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10'
            : 'text-amber-300 border-amber-400/30 bg-amber-500/10',
        explanation:
          'Maximum disparity across demographic groups in either True Positive Rate or False Positive Rate.',
        interpretation: `Driven by a ${derivedSummary.fprGapPct}% spread in False Positive Rates across groups (${derivedSummary.highestFpr.name}: ${derivedSummary.highestFpr.fprPct}% vs ${derivedSummary.lowestFpr.name}: ${derivedSummary.lowestFpr.fprPct}%).`,
      },
      {
        name: 'Group-wise Positive Prediction Rate',
        value: `${derivedSummary.lowestSel.selectionRatePct}% – ${derivedSummary.highestSel.selectionRatePct}%`,
        badge: `Spread: ${derivedSummary.selectionGapPct} pp`,
        badgeTone: 'text-purple-200 border-purple-400/30 bg-purple-500/10',
        explanation:
          'Proportion of applicants predicted as high/positive default risk (probability >= threshold) within each demographic group.',
        interpretation: `${derivedSummary.highestSel.name} has the highest flagged rate (${derivedSummary.highestSel.selectionRatePct}%), while ${derivedSummary.lowestSel.name} has the lowest (${derivedSummary.lowestSel.selectionRatePct}%).`,
      },
      {
        name: 'Group-wise Error Rate (FPR / FNR)',
        value: `FPR ${derivedSummary.lowestFpr.fprPct}%–${derivedSummary.highestFpr.fprPct}%`,
        badge: `FNR ${derivedSummary.lowestFnr.fnrPct}%–${derivedSummary.highestFnr.fnrPct}%`,
        badgeTone: 'text-blue-200 border-blue-400/30 bg-blue-500/10',
        explanation:
          'False Positive Rate (non-defaulters flagged as default) and False Negative Rate (missed defaulters) per demographic group.',
        interpretation: `${derivedSummary.highestFpr.name} experiences a ${derivedSummary.fprGapPct} pp higher false-alarm rate (FPR) than ${derivedSummary.lowestFpr.name}, while FNR differs by ${derivedSummary.fnrGapPct} pp.`,
      },
    ];
  }, [activeReport, derivedSummary]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="GET /fairness · Responsible AI Auditing"
        title="Algorithmic Fairness Analysis"
        subtitle="Diagnostic audit of how the trained XGBoost credit-risk model behaves across protected demographic cohorts (SEX and AGE_GROUP) on the holdout test split."
        actions={
          <button
            type="button"
            onClick={() => void loadFairness()}
            className="btn-secondary-glass text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Fairness Data
          </button>
        }
      />

      {/* Academic Disclaimer */}
      <div className="glass-card-gold flex items-start gap-3.5 p-4 text-xs text-slate-200">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
        <div>
          <p className="font-semibold text-amber-200">
            Academic Responsible AI Disclaimer
          </p>
          <p className="mt-0.5 leading-relaxed text-slate-300">
            Fairness metrics are diagnostic tools and do <strong>not</strong> independently establish whether a model is fair, unbiased, or legally compliant. Results reflect observational test data evaluated at the backend threshold and should inform human oversight rather than serve as automated certification.
          </p>
        </div>
      </div>

      {loading && <LoadingCard label="Loading Fairness Audit Metrics..." />}
      {error && !loading && (
        <ErrorCard
          title="Fairness Endpoint Error"
          message={error}
          onRetry={() => void loadFairness()}
        />
      )}

      {data && attributeKeys.length === 0 && !loading && (
        <EmptyStateCard
          title="No Fairness Evaluations Available"
          description="The /fairness endpoint returned no protected attribute reports."
        />
      )}

      {data && activeReport && derivedSummary && !loading && (
        <>
          {/* Protected Attribute Selector */}
          <div className="glass-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-medium uppercase tracking-wider text-slate-400">
                Protected Attribute:
              </span>
              {attributeKeys.map((attr) => (
                <button
                  key={attr}
                  type="button"
                  onClick={() => setSelectedAttribute(attr)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    selectedAttribute === attr
                      ? 'border border-amber-400/40 bg-gradient-to-r from-purple-600/30 to-amber-500/20 text-amber-200'
                      : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white'
                  }`}
                >
                  {attr === 'SEX' ? 'SEX (Male vs Female)' : attr}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-400">
              <span>
                Decision Threshold:{' '}
                <strong className="font-mono text-purple-300">
                  {activeReport.threshold}
                </strong>
              </span>
              <span>
                Cohorts:{' '}
                <strong className="font-mono text-white">{groupRows.length}</strong>
              </span>
            </div>
          </div>

          {/* 6 Fairness Metric Cards with Explanations & Interpretations */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {metricCards.map((card) => (
              <div key={card.name} className="glass-card-hover flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    {card.name}
                  </p>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${card.badgeTone}`}
                  >
                    {card.badge}
                  </span>
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-white">{card.value}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {card.explanation}
                </p>
                <div className="mt-auto pt-3">
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-[11px] leading-relaxed text-slate-200">
                    <span className="font-semibold text-amber-200">Interpretation: </span>
                    {card.interpretation}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 4 Interactive Visualizations */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* 1. Demographic Group Comparison (Sample Size & Selection Rate) */}
            <div className="glass-card p-6">
              <h2 className="text-sm font-semibold text-white">
                1. Demographic Group Comparison ({activeReport.attribute})
              </h2>
              <p className="text-xs text-slate-400">
                Cohort sample count alongside positive prediction (selection) rate (%)
              </p>
              <div className="mt-4 h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={groupRows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                    <YAxis yAxisId="left" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      stroke="#94a3b8"
                      tick={{ fontSize: 11 }}
                      unit="%"
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={{ color: '#f4f4f6' }}
                      labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar
                      yAxisId="left"
                      dataKey="sampleSize"
                      name="Sample Size (n)"
                      fill="#8b5cf6"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      yAxisId="right"
                      dataKey="selectionRatePct"
                      name="Selection Rate (%)"
                      fill="#d4af37"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. Default Prediction Rate by Group / Gender */}
            <div className="glass-card p-6">
              <h2 className="text-sm font-semibold text-white">
                2. Default Prediction Rate by {activeReport.attribute === 'SEX' ? 'Gender' : 'Group'}
              </h2>
              <p className="text-xs text-slate-400">
                Proportion flagged at threshold {activeReport.threshold} (Positive Prediction Rate %)
              </p>
              <div className="mt-4 h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={groupRows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} unit="%" domain={[0, 50]} />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={{ color: '#f4f4f6' }}
                      labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                      formatter={(val: number) => [`${val}%`, 'Positive Prediction Rate']}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar
                      dataKey="selectionRatePct"
                      name="Positive Prediction Rate (%)"
                      fill="#d4af37"
                      radius={[6, 6, 0, 0]}
                    >
                      {groupRows.map((row, idx) => (
                        <Cell
                          key={row.groupKey}
                          fill={idx % 2 === 0 ? '#d4af37' : '#3b82f6'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 3. Group-wise Error & Accuracy Rate Comparison */}
            <div className="glass-card p-6">
              <h2 className="text-sm font-semibold text-white">
                3. Group-wise Error Comparison (TPR / FPR / FNR)
              </h2>
              <p className="text-xs text-slate-400">
                Comparing False Positive Rate, False Negative Rate, and True Positive Rate (%)
              </p>
              <div className="mt-4 h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={groupRows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} unit="%" domain={[0, 100]} />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={{ color: '#f4f4f6' }}
                      labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                      formatter={(val: number) => `${val}%`}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar
                      dataKey="tprPct"
                      name="True Positive Rate (%)"
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="fprPct"
                      name="False Positive Rate (%)"
                      fill="#f43f5e"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="fnrPct"
                      name="False Negative Rate (%)"
                      fill="#3b82f6"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 4. Fairness Metric Summary Visualization */}
            <div className="glass-card p-6">
              <h2 className="text-sm font-semibold text-white">
                4. Fairness Metric Overview ({activeReport.attribute})
              </h2>
              <p className="text-xs text-slate-400">
                Disparity differences (lower is closer to parity) vs Disparate Impact Ratio (0.80 reference line)
              </p>
              <div className="mt-4 h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={fairnessBarData} margin={{ top: 18, right: 24, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="metric" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 10 }} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} domain={[0, 1]} />
                    <ReferenceLine
                      y={0.8}
                      stroke="#10b981"
                      strokeDasharray="4 4"
                      label={{
                        value: '0.80 DI Rule',
                        fill: '#34d399',
                        fontSize: 10,
                        position: 'insideTopLeft',
                      }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={{ color: '#f4f4f6' }}
                      labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                      formatter={(val: number) => [val.toFixed(4), 'Metric Value']}
                    />
                    <Bar dataKey="value" name="Value" radius={[6, 6, 0, 0]}>
                      {fairnessBarData.map((entry) => (
                        <Cell key={entry.metric} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Group Breakdown Table */}
          <div className="glass-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-amber-300" />
                <h3 className="text-sm font-semibold text-white">
                  Detailed Group-wise Prediction &amp; Error Statistics ({activeReport.attribute})
                </h3>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-3">Demographic Group</th>
                    <th className="px-6 py-3">Sample Size</th>
                    <th className="px-6 py-3">Positive Prediction Rate</th>
                    <th className="px-6 py-3">True Positive Rate (TPR)</th>
                    <th className="px-6 py-3">False Positive Rate (FPR)</th>
                    <th className="px-6 py-3">False Negative Rate (FNR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {groupRows.map((row) => (
                    <tr key={row.groupKey} className="hover:bg-white/[0.03]">
                      <td className="px-6 py-3.5 font-semibold text-white">{row.name}</td>
                      <td className="px-6 py-3.5 font-mono text-slate-300">
                        {row.sampleSize.toLocaleString()}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-amber-200">
                        {row.selectionRatePct}%
                      </td>
                      <td className="px-6 py-3.5 font-mono text-emerald-300">
                        {row.tprPct}%
                      </td>
                      <td className="px-6 py-3.5 font-mono text-rose-300">
                        {row.fprPct}%
                      </td>
                      <td className="px-6 py-3.5 font-mono text-blue-300">
                        {row.fnrPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Fairness Interpretation Section */}
          <section className="glass-card p-6">
            <div className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-amber-300" />
              <h2 className="text-base font-semibold text-white">
                Fairness Evaluation Interpretation ({activeReport.attribute})
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-purple-200">
                  <Info className="h-4 w-4 text-purple-300" />
                  1. Do Prediction Rates Differ Between Groups?
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Yes. Across <span className="font-mono text-white">{activeReport.attribute}</span>{' '}
                  at threshold <span className="font-mono text-white">{activeReport.threshold}</span>,{' '}
                  <strong className="text-white">{derivedSummary.highestSel.name}</strong> has a positive prediction rate of{' '}
                  <strong className="font-mono text-amber-200">
                    {derivedSummary.highestSel.selectionRatePct}%
                  </strong>{' '}
                  compared to{' '}
                  <strong className="font-mono text-amber-200">
                    {derivedSummary.lowestSel.selectionRatePct}%
                  </strong>{' '}
                  for <strong className="text-white">{derivedSummary.lowestSel.name}</strong> — a{' '}
                  <strong className="font-mono text-white">
                    {derivedSummary.selectionGapPct} percentage-point
                  </strong>{' '}
                  difference.
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-200">
                  <AlertTriangle className="h-4 w-4 text-rose-300" />
                  2. Do Error Rates Differ Between Groups?
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Yes. False Positive Rates range from{' '}
                  <strong className="font-mono text-rose-300">
                    {derivedSummary.lowestFpr.fprPct}%
                  </strong>{' '}
                  ({derivedSummary.lowestFpr.name}) to{' '}
                  <strong className="font-mono text-rose-300">
                    {derivedSummary.highestFpr.fprPct}%
                  </strong>{' '}
                  ({derivedSummary.highestFpr.name}), a{' '}
                  <strong className="font-mono text-white">{derivedSummary.fprGapPct} pp</strong>{' '}
                  spread. False Negative Rates also vary by{' '}
                  <strong className="font-mono text-white">{derivedSummary.fnrGapPct} pp</strong>{' '}
                  ({derivedSummary.lowestFnr.fnrPct}% to {derivedSummary.highestFnr.fnrPct}%).
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  3. What Do the Calculated Metrics Indicate?
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Disparate Impact Ratio is{' '}
                  <strong className="font-mono text-white">
                    {activeReport.disparate_impact_ratio.toFixed(4)}
                  </strong>{' '}
                  ({activeReport.disparate_impact_ratio >= 0.8 ? 'above' : 'below'} the 0.80 four-fifths heuristic), Equal Opportunity Difference is{' '}
                  <strong className="font-mono text-white">
                    {activeReport.equal_opportunity_difference.toFixed(4)}
                  </strong>
                  , and Equalized Odds Difference is{' '}
                  <strong className="font-mono text-white">
                    {activeReport.equalized_odds_difference.toFixed(4)}
                  </strong>
                  . These values highlight measurable group-level differences that require ongoing monitoring rather than treating the model as bias-free.
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                  <ShieldAlert className="h-4 w-4 text-amber-300" />
                  4. Potential Limitations of This Evaluation
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  The audit evaluates a single cutoff ({activeReport.threshold}) on a static 20% UCI holdout split and examines protected attributes independently rather than intersectionally (e.g., SEX × AGE_GROUP). Historical outcome labels may themselves embed socioeconomic disparities.
                </p>
              </div>
            </div>
          </section>

          {/* Responsible AI Recommendations */}
          <section className="glass-card p-6">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-purple-300" />
              <h2 className="text-base font-semibold text-white">
                Responsible AI Recommendations &amp; Academic Discussion
              </h2>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {RESPONSIBLE_AI_TOPICS.map((topic) => (
                <div
                  key={topic.title}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4"
                >
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-200">
                    {topic.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {topic.body}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
