import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calculator,
  Database,
  Download,
  FileSpreadsheet,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { REQUIRED_FEATURE_KEYS } from '../constants/features';
import { usePredictionHistory } from '../context/PredictionHistoryContext';
import { PredictionHistoryEntry } from '../types/api';
import { ExplanationModal } from '../components/ExplanationModal';
import {
  EmptyStateCard,
  PageHeader,
  RiskBadge,
} from '../components/ui/GlassPrimitives';

export const PredictionHistoryPage: React.FC = () => {
  const { history, clearHistory } = usePredictionHistory();
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [selectedEntry, setSelectedEntry] = useState<PredictionHistoryEntry | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((entry) => {
      const matchesRisk =
        riskFilter === 'ALL' ||
        entry.riskLevel === riskFilter ||
        (riskFilter === 'MEDIUM' && entry.riskLevel === 'MODERATE');
      const matchesSource = sourceFilter === 'ALL' || entry.source === sourceFilter;
      const matchesQuery =
        !q ||
        entry.applicantId.toLowerCase().includes(q) ||
        entry.predictionLabel.toLowerCase().includes(q) ||
        entry.riskLevel.toLowerCase().includes(q) ||
        String(entry.creditScore ?? '').includes(q) ||
        String(entry.features.LIMIT_BAL).includes(q);
      return matchesRisk && matchesSource && matchesQuery;
    });
  }, [history, search, riskFilter, sourceFilter]);

  const exportHistoryCsv = () => {
    if (filtered.length === 0) return;
    const headers = [
      'applicant_id',
      'source',
      'model',
      'prediction',
      'prediction_label',
      'probability_default',
      'credit_score',
      'risk_level',
      'timestamp',
      ...REQUIRED_FEATURE_KEYS,
    ];
    const rows = filtered.map((entry) =>
      [
        `"${entry.applicantId}"`,
        entry.source,
        entry.model,
        entry.prediction,
        `"${entry.predictionLabel}"`,
        entry.probabilityDefault,
        entry.creditScore ?? '',
        entry.riskLevel,
        `"${entry.timestamp}"`,
        ...REQUIRED_FEATURE_KEYS.map((k) => entry.features[k]),
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `prediction_history_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Client-Side LocalStorage Persistence"
        title="Prediction History"
        subtitle="Audit log of individual and batch credit-risk predictions returned by the FastAPI backend in this browser."
        actions={
          history.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={exportHistoryCsv}
                disabled={filtered.length === 0}
                className="btn-secondary-glass text-xs"
              >
                <Download className="h-3.5 w-3.5 text-amber-300" />
                Export CSV ({filtered.length})
              </button>
              <button
                type="button"
                onClick={clearHistory}
                className="btn-secondary-glass border-rose-500/25 text-xs text-rose-200 hover:border-rose-400/50 hover:bg-rose-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Local History
              </button>
            </div>
          )
        }
      />

      {/* Explicit Documentation Notice */}
      <div className="glass-card flex items-start gap-3 border-blue-400/20 px-5 py-3.5 text-xs text-slate-300">
        <Database className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
        <p>
          <strong className="text-white">Storage Transparency:</strong> The existing FastAPI backend is stateless and does not expose a server-side prediction history endpoint. All entries shown here are real backend prediction responses persisted locally in your browser via{' '}
          <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-amber-200">
            localStorage
          </code>
          .
        </p>
      </div>

      {history.length === 0 ? (
        <EmptyStateCard
          title="No Saved Predictions in Local History"
          description="Evaluate an applicant on the Credit Prediction page or score a CSV on Batch Prediction. Every real backend response is automatically logged here with its full 23-feature payload for one-click SHAP explanation."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/predict" className="btn-primary-gold">
                <Calculator className="h-4 w-4" />
                Individual Prediction
              </Link>
              <Link to="/batch" className="btn-secondary-glass">
                <FileSpreadsheet className="h-4 w-4" />
                Batch Prediction
              </Link>
            </div>
          }
        />
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] px-6 py-4 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-2">
              {['ALL', 'LOW', 'MEDIUM', 'HIGH'].map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setRiskFilter(tier)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    riskFilter === tier
                      ? 'border border-amber-400/40 bg-amber-500/15 text-amber-200'
                      : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:text-white'
                  }`}
                >
                  {tier === 'ALL' ? `All (${history.length})` : tier}
                </button>
              ))}

              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                aria-label="Filter by prediction source"
                className="glass-input w-auto py-1.5 text-xs"
              >
                <option value="ALL" className="bg-[#0d0e14]">
                  All Sources
                </option>
                <option value="individual" className="bg-[#0d0e14]">
                  Individual Only
                </option>
                <option value="batch" className="bg-[#0d0e14]">
                  Batch Only
                </option>
              </select>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, score, limit, risk..."
                className="glass-input w-64 pl-8 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Applicant ID</th>
                  <th className="px-4 py-3">Limit (Rs.) / Age</th>
                  <th className="px-4 py-3">Prediction</th>
                  <th className="px-4 py-3">Prob</th>
                  <th className="px-4 py-3">Risk Tier</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="hidden px-4 py-3 xl:table-cell">Date &amp; Time</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-10 text-center text-xs text-slate-400">
                      No prediction history records match your filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((entry) => (
                    <tr key={entry.id} className="transition hover:bg-white/[0.03]">
                      <td className="px-4 py-3.5">
                        <div
                          title={entry.applicantId}
                          className="max-w-[140px] truncate font-mono text-slate-200"
                        >
                          {entry.applicantId}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">
                          {entry.source} · {entry.model}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-300">
                        <span className="font-mono text-white">
                          Rs. {entry.features.LIMIT_BAL.toLocaleString('en-IN')}
                        </span>{' '}
                        · {entry.features.AGE}y
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-medium text-white">
                        {entry.predictionLabel}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-amber-200">
                        {(entry.probabilityDefault * 100).toFixed(2)}%
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <RiskBadge risk={entry.riskLevel} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono font-semibold text-white">
                        {entry.creditScore !== null ? entry.creditScore : 'N/A'}
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3.5 text-slate-400 xl:table-cell">
                        {new Date(entry.timestamp).toLocaleString()}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedEntry(entry)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/30 bg-purple-500/15 px-3 py-1.5 text-xs font-medium text-purple-200 transition hover:border-amber-400/40 hover:bg-purple-500/25 hover:text-white"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                          Explain
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ExplanationModal
        applicant={selectedEntry ? selectedEntry.features : null}
        applicantLabel={selectedEntry ? `Applicant: ${selectedEntry.applicantId}` : undefined}
        creditScore={selectedEntry?.creditScore}
        riskLevel={selectedEntry?.riskLevel}
        onClose={() => setSelectedEntry(null)}
      />
    </div>
  );
};
