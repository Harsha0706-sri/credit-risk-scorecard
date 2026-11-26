import React, { useMemo, useRef, useState } from 'react';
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
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Loader2,
  Percent,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
} from 'lucide-react';
import {
  extractApplicantPayload,
  REQUIRED_FEATURE_KEYS,
} from '../constants/features';
import { usePredictionHistory } from '../context/PredictionHistoryContext';
import { apiService } from '../services/api';
import {
  ApplicantFeatures,
  BatchApplicantResult,
  BatchPredictResponse,
} from '../types/api';
import { ExplanationModal } from '../components/ExplanationModal';
import {
  EmptyStateCard,
  ErrorCard,
  PageHeader,
  RiskBadge,
  StatCard,
} from '../components/ui/GlassPrimitives';

type SortField = 'rowIndex' | 'probability' | 'credit_score' | 'risk_level' | 'prediction';
type SortOrder = 'asc' | 'desc';

interface IndexedBatchRow extends BatchApplicantResult {
  rowIndex: number;
}

const SAMPLE_CSV_CONTENT = [
  REQUIRED_FEATURE_KEYS.join(','),
  '50000,2,2,1,35,0,0,0,0,0,0,15000,14000,13000,12000,11000,10000,2000,2000,2000,2000,2000,2000',
  '20000,1,3,2,24,2,2,2,0,0,0,19000,18500,18000,17500,17000,16500,0,0,500,500,500,500',
  '250000,2,1,1,42,-1,-1,-1,0,0,0,8500,9200,7800,8100,7500,7000,8500,9200,7800,4000,4000,4000',
  '80000,1,2,2,29,1,2,0,0,0,0,52000,50000,49000,47000,45000,43000,1500,1200,1800,1500,1500,1500',
  '180000,2,1,1,39,0,0,0,0,0,0,42000,41000,39500,38000,36000,34000,5000,5000,4500,4500,4000,4000',
  '30000,1,2,2,26,3,2,2,2,0,0,28500,28000,27500,27000,26500,26000,0,0,0,1000,1000,500',
].join('\n');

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

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export const BatchPredictionPage: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [recordCount, setRecordCount] = useState<number | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [batchResponse, setBatchResponse] = useState<BatchPredictResponse | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<SortField>('rowIndex');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [selectedExplainRow, setSelectedExplainRow] = useState<IndexedBatchRow | null>(null);

  const { addBatchPredictions } = usePredictionHistory();

  const validateAndSelectCsv = async (file: File) => {
    setValidationError(null);
    setApiError(null);

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setSelectedFile(null);
      setRecordCount(null);
      setValidationError('Invalid file format. Please upload a .csv file.');
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setRecordCount(null);
      setValidationError('The selected CSV file is empty.');
      return;
    }

    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      if (lines.length < 2) {
        setSelectedFile(null);
        setRecordCount(null);
        setValidationError('CSV file must include a header row and at least one applicant row.');
        return;
      }

      const headers = parseCsvLine(lines[0]).map((h) => h.replace(/^\uFEFF/, ''));
      const missing = REQUIRED_FEATURE_KEYS.filter((k) => !headers.includes(k));
      if (missing.length > 0) {
        setSelectedFile(null);
        setRecordCount(null);
        setValidationError(
          `CSV is missing ${missing.length} required UCI column(s): ${missing.slice(0, 6).join(', ')}${
            missing.length > 6 ? ` (+${missing.length - 6} more)` : ''
          }`
        );
        return;
      }

      const headerIndex = new Map<string, number>();
      headers.forEach((h, idx) => headerIndex.set(h, idx));

      const payKeys = new Set(['PAY_0', 'PAY_2', 'PAY_3', 'PAY_4', 'PAY_5', 'PAY_6']);
      const payAmtKeys = new Set([
        'PAY_AMT1',
        'PAY_AMT2',
        'PAY_AMT3',
        'PAY_AMT4',
        'PAY_AMT5',
        'PAY_AMT6',
      ]);

      for (let r = 1; r < lines.length; r += 1) {
        const cols = parseCsvLine(lines[r]);
        if (cols.length !== headers.length) {
          setSelectedFile(null);
          setRecordCount(null);
          setValidationError(
            `Row ${r} has ${cols.length} columns, expected ${headers.length}.`
          );
          return;
        }

        for (const key of REQUIRED_FEATURE_KEYS) {
          const idx = headerIndex.get(key)!;
          const raw = cols[idx];
          const num = Number(raw);
          if (raw === '' || !Number.isFinite(num)) {
            setSelectedFile(null);
            setRecordCount(null);
            setValidationError(
              `Row ${r}, column ${key} contains an invalid numeric value ("${raw}").`
            );
            return;
          }
          if (key === 'LIMIT_BAL' && num < 0) {
            setSelectedFile(null);
            setRecordCount(null);
            setValidationError(`Row ${r}: LIMIT_BAL cannot be negative (${num}).`);
            return;
          }
          if (key === 'AGE' && (!Number.isInteger(num) || num < 18 || num > 100)) {
            setSelectedFile(null);
            setRecordCount(null);
            setValidationError(`Row ${r}: AGE must be an integer between 18 and 100 (${num}).`);
            return;
          }
          if (payKeys.has(key) && (!Number.isInteger(num) || num < -2 || num > 9)) {
            setSelectedFile(null);
            setRecordCount(null);
            setValidationError(`Row ${r}: ${key} must be an integer between -2 and 9 (${num}).`);
            return;
          }
          if (payAmtKeys.has(key) && num < 0) {
            setSelectedFile(null);
            setRecordCount(null);
            setValidationError(`Row ${r}: ${key} cannot be negative (${num}).`);
            return;
          }
        }
      }

      setSelectedFile(file);
      setRecordCount(lines.length - 1);
    } catch {
      setValidationError('Unable to read or parse the selected CSV file.');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void validateAndSelectCsv(file);
  };

  const handleGeneratePredictions = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setApiError(null);

    try {
      const response = await apiService.batchPredict(selectedFile);
      setBatchResponse(response);
      setPage(1);
      setRiskFilter('ALL');
      if (response.results.length > 0) {
        addBatchPredictions(response.results, selectedFile.name);
      }
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Batch prediction request failed. Please verify CSV values and retry.'
      );
    } finally {
      setLoading(false);
    }
  };

  const downloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sample_credit_applicants.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadResultsCsv = () => {
    if (!batchResponse?.results.length) return;
    const headers = [
      'row_number',
      ...REQUIRED_FEATURE_KEYS,
      'prediction',
      'prediction_label',
      'probability',
      'credit_score',
      'risk_level',
    ];
    const rows = batchResponse.results.map((r, idx) =>
      [
        idx + 1,
        ...REQUIRED_FEATURE_KEYS.map((k) => r[k]),
        r.prediction,
        `"${r.prediction_label}"`,
        r.probability,
        r.credit_score,
        r.risk_level,
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `batch_predictions_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const indexedRows: IndexedBatchRow[] = useMemo(() => {
    if (!batchResponse?.results) return [];
    return batchResponse.results.map((row, index) => ({
      ...row,
      rowIndex: index + 1,
    }));
  }, [batchResponse]);

  const summary = useMemo(() => {
    const total = batchResponse?.total_applicants ?? indexedRows.length;
    const low = indexedRows.filter((r) => r.risk_level === 'LOW').length;
    const medium = indexedRows.filter(
      (r) => r.risk_level === 'MEDIUM' || r.risk_level === 'MODERATE'
    ).length;
    const high = indexedRows.filter((r) => r.risk_level === 'HIGH').length;
    const avgProb =
      indexedRows.length > 0
        ? indexedRows.reduce((acc, r) => acc + r.probability, 0) / indexedRows.length
        : 0;
    return { total, low, medium, high, avgProb };
  }, [batchResponse, indexedRows]);

  const predictionChartData = useMemo(() => {
    const total = Math.max(1, indexedRows.length);
    const noDef = indexedRows.filter((r) => r.prediction === 0).length;
    const def = indexedRows.filter((r) => r.prediction === 1).length;
    return [
      {
        name: 'No Default (0)',
        count: noDef,
        pct: ((noDef / total) * 100).toFixed(1),
        fill: '#10b981',
      },
      {
        name: 'Default (1)',
        count: def,
        pct: ((def / total) * 100).toFixed(1),
        fill: '#f43f5e',
      },
    ];
  }, [indexedRows]);

  const riskChartData = useMemo(() => {
    const total = Math.max(1, indexedRows.length);
    const map: Record<string, number> = {};
    for (const r of indexedRows) {
      map[r.risk_level] = (map[r.risk_level] ?? 0) + 1;
    }
    return Object.entries(map).map(([name, value]) => ({
      name,
      value,
      pct: ((value / total) * 100).toFixed(1),
      color: RISK_COLORS[name] || '#8b5cf6',
    }));
  }, [indexedRows]);

  const probabilityHistogram = useMemo(() => {
    const bins = [
      { bin: '0-20%', min: 0, max: 0.2, count: 0 },
      { bin: '20-40%', min: 0.2, max: 0.4, count: 0 },
      { bin: '40-60%', min: 0.4, max: 0.6, count: 0 },
      { bin: '60-80%', min: 0.6, max: 0.8, count: 0 },
      { bin: '80-100%', min: 0.8, max: 1.01, count: 0 },
    ];
    for (const r of indexedRows) {
      const target = bins.find((b) => r.probability >= b.min && r.probability < b.max);
      if (target) target.count += 1;
    }
    return bins;
  }, [indexedRows]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = indexedRows.filter((r) => {
      const matchesRisk =
        riskFilter === 'ALL' ||
        r.risk_level === riskFilter ||
        (riskFilter === 'MEDIUM' && r.risk_level === 'MODERATE');
      const matchesQuery =
        !q ||
        String(r.rowIndex).includes(q) ||
        r.prediction_label.toLowerCase().includes(q) ||
        r.risk_level.toLowerCase().includes(q) ||
        String(r.credit_score).includes(q) ||
        String(r.LIMIT_BAL).includes(q) ||
        String(r.AGE).includes(q);
      return matchesRisk && matchesQuery;
    });

    const sorted = [...filtered].sort((a, b) => {
      const mul = sortOrder === 'asc' ? 1 : -1;
      if (sortField === 'risk_level') {
        return a.risk_level.localeCompare(b.risk_level) * mul;
      }
      return (Number(a[sortField]) - Number(b[sortField])) * mul;
    });

    return sorted;
  }, [indexedRows, riskFilter, searchQuery, sortField, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const pagedRows = useMemo(
    () => filteredAndSorted.slice((page - 1) * pageSize, page * pageSize),
    [filteredAndSorted, page]
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const modalApplicant: ApplicantFeatures | null = useMemo(() => {
    if (!selectedExplainRow) return null;
    return extractApplicantPayload(selectedExplainRow);
  }, [selectedExplainRow]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="POST /batch_predict · CSV Bulk Inference"
        title="Batch Credit Risk Scoring"
        subtitle="Upload a CSV containing the 23 UCI credit features to score portfolios in bulk, inspect risk distributions, and trigger per-row SHAP explanations."
        actions={
          <button
            type="button"
            onClick={downloadSampleCsv}
            className="btn-secondary-glass text-xs"
          >
            <Download className="h-3.5 w-3.5 text-amber-300" />
            Download Sample CSV
          </button>
        }
      />

      {/* Upload Card */}
      <div className="glass-card p-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
            dragActive
              ? 'border-amber-400 bg-amber-500/10'
              : 'border-white/15 bg-white/[0.02] hover:border-purple-400/45 hover:bg-purple-500/[0.05]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void validateAndSelectCsv(file);
            }}
          />
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-purple-400/30 bg-purple-500/15 text-amber-300">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm font-semibold text-white">
            Drag &amp; drop your applicant CSV here, or click to browse
          </p>
          <p className="mt-1 max-w-xl text-xs text-slate-400">
            Validates all 23 UCI columns (LIMIT_BAL, SEX, EDUCATION, MARRIAGE, AGE, PAY_0, PAY_2–PAY_6, BILL_AMT1–6, PAY_AMT1–6) and numeric/range constraints before scoring.
          </p>
        </div>

        {validationError && (
          <div className="mt-4">
            <ErrorCard title="CSV Validation Error" message={validationError} />
          </div>
        )}

        {apiError && (
          <div className="mt-4">
            <ErrorCard
              title="Batch Prediction Request Failed"
              message={apiError}
              onRetry={() => void handleGeneratePredictions()}
            />
          </div>
        )}

        {selectedFile && !validationError && (
          <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-300">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{selectedFile.name}</p>
                <p className="text-xs text-slate-400">
                  Validated <span className="font-mono text-amber-200">{recordCount}</span>{' '}
                  applicant records · {(selectedFile.size / 1024).toFixed(2)} KB
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGeneratePredictions()}
              className="btn-primary-gold"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Scoring Batch...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Predictions
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Empty Response Guard */}
      {batchResponse && batchResponse.results.length === 0 && (
        <EmptyStateCard
          title="No Prediction Results Returned"
          description="The FastAPI /batch_predict endpoint returned 0 scored applicants for this file. Please verify your CSV rows and try again."
        />
      )}

      {/* Results Section */}
      {batchResponse && batchResponse.results.length > 0 && (
        <div className="space-y-6">
          {/* 5 Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="Total Applicants"
              value={summary.total}
              subtext="Returned by POST /batch_predict"
              icon={<Users className="h-5 w-5" />}
              accent="purple"
            />
            <StatCard
              label="Low Risk"
              value={summary.low}
              subtext={`${((summary.low / Math.max(1, summary.total)) * 100).toFixed(1)}% of batch`}
              icon={<ShieldCheck className="h-5 w-5" />}
              accent="emerald"
            />
            <StatCard
              label="Medium Risk"
              value={summary.medium}
              subtext={`${((summary.medium / Math.max(1, summary.total)) * 100).toFixed(1)}% of batch`}
              icon={<Sparkles className="h-5 w-5" />}
              accent="amber"
            />
            <StatCard
              label="High Risk"
              value={summary.high}
              subtext={`${((summary.high / Math.max(1, summary.total)) * 100).toFixed(1)}% of batch`}
              icon={<ShieldAlert className="h-5 w-5" />}
              accent="rose"
            />
            <StatCard
              label="Avg Default Probability"
              value={`${(summary.avgProb * 100).toFixed(2)}%`}
              subtext="Mean predicted default risk"
              icon={<Percent className="h-5 w-5" />}
              accent="gold"
            />
          </div>

          {/* 3 Charts */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="glass-card flex flex-col p-5">
              <div>
                <h3 className="text-sm font-semibold text-white">Prediction Distribution</h3>
                <p className="text-xs text-slate-400">Default vs No Default counts</p>
              </div>
              <div className="mt-4 h-56 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={predictionChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                    <YAxis allowDecimals={false} stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={{ color: '#f4f4f6' }}
                      labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                      formatter={(val: number, _, item) => [
                        `${val} applicants (${item.payload.pct}%)`,
                        'Count',
                      ]}
                    />
                    <Bar dataKey="count" name="Applicants" radius={[6, 6, 0, 0]}>
                      {predictionChartData.map((item) => (
                        <Cell key={item.name} fill={item.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-auto flex justify-center gap-4 border-t border-white/[0.06] pt-3 text-xs">
                {predictionChartData.map((item) => (
                  <span key={item.name} className="inline-flex items-center gap-1.5 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.fill }} />
                    {item.name}: <strong className="text-white">{item.count}</strong> ({item.pct}%)
                  </span>
                ))}
              </div>
            </div>

            <div className="glass-card flex flex-col p-5">
              <div>
                <h3 className="text-sm font-semibold text-white">Risk Distribution</h3>
                <p className="text-xs text-slate-400">Batch risk category segmentation</p>
              </div>
              <div className="mt-4 h-56 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={riskChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={4}
                    >
                      {riskChartData.map((item) => (
                        <Cell key={item.name} fill={item.color} stroke="transparent" />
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
              <div className="mt-auto flex flex-wrap justify-center gap-x-4 gap-y-1.5 border-t border-white/[0.06] pt-3 text-xs">
                {riskChartData.map((item) => (
                  <span key={item.name} className="inline-flex items-center gap-1.5 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    {item.name}: <strong className="text-white">{item.value}</strong> ({item.pct}%)
                  </span>
                ))}
              </div>
            </div>

            <div className="glass-card flex flex-col p-5">
              <div>
                <h3 className="text-sm font-semibold text-white">Probability Distribution</h3>
                <p className="text-xs text-slate-400">Default probability buckets (0%–100%)</p>
              </div>
              <div className="mt-4 h-56 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={probabilityHistogram} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="bin" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                    <YAxis allowDecimals={false} stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={TOOLTIP_STYLE}
                      itemStyle={{ color: '#f4f4f6' }}
                      labelStyle={{ color: '#fcd34d', fontWeight: 600 }}
                      formatter={(val: number) => [`${val} applicants`, 'Count']}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                    <Bar dataKey="count" name="Applicants in Bucket" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Scored Applicant Results Table */}
          <div className="glass-card overflow-hidden">
            <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] px-6 py-4 lg:flex-row lg:items-center">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Scored Applicant Results ({filteredAndSorted.length} of {indexedRows.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Filter by risk tier, search, sort columns, or click Explain for live SHAP attribution.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Risk Tier Filter Pills */}
                <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
                  {(['ALL', 'LOW', 'MEDIUM', 'HIGH'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => {
                        setRiskFilter(tier);
                        setPage(1);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        riskFilter === tier
                          ? 'bg-amber-400/20 text-amber-200 border border-amber-400/35'
                          : 'text-slate-400 hover:text-white border border-transparent'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search row, score, limit..."
                    className="glass-input w-52 pl-8 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={downloadResultsCsv}
                  className="btn-secondary-glass text-xs"
                >
                  <Download className="h-3.5 w-3.5 text-amber-300" />
                  Export CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('rowIndex')}
                        className="inline-flex items-center gap-1 hover:text-white"
                      >
                        Row <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-5 py-3">Credit Limit (Rs.) / Age</th>
                    <th className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('prediction')}
                        className="inline-flex items-center gap-1 hover:text-white"
                      >
                        Prediction <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('probability')}
                        className="inline-flex items-center gap-1 hover:text-white"
                      >
                        Default Prob <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('credit_score')}
                        className="inline-flex items-center gap-1 hover:text-white"
                      >
                        Credit Score <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('risk_level')}
                        className="inline-flex items-center gap-1 hover:text-white"
                      >
                        Risk Category <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-5 py-3 text-right">Explainability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {pagedRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-10 text-center text-xs text-slate-400">
                        No applicants match the current search or risk filter.
                      </td>
                    </tr>
                  ) : (
                    pagedRows.map((row) => (
                      <tr key={row.rowIndex} className="transition hover:bg-white/[0.03]">
                        <td className="px-5 py-3.5 font-mono text-slate-300">
                          #{row.rowIndex}
                        </td>
                        <td className="px-5 py-3.5 text-slate-300">
                          <span className="font-mono text-white">
                            Rs. {row.LIMIT_BAL.toLocaleString('en-IN')}
                          </span>{' '}
                          · {row.AGE}y
                        </td>
                        <td className="px-5 py-3.5 font-medium text-white">
                          {row.prediction_label}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-amber-200">
                          {(row.probability * 100).toFixed(2)}%
                        </td>
                        <td className="px-5 py-3.5 font-mono font-semibold text-white">
                          {row.credit_score}
                        </td>
                        <td className="px-5 py-3.5">
                          <RiskBadge risk={row.risk_level} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedExplainRow(row)}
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

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-white/[0.08] px-6 py-3.5 text-xs text-slate-400">
              <span>
                Page <strong className="text-white">{page}</strong> of{' '}
                <strong className="text-white">{totalPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-secondary-glass px-2.5 py-1.5 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="btn-secondary-glass px-2.5 py-1.5 text-xs"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ExplanationModal
        applicant={modalApplicant}
        applicantLabel={
          selectedExplainRow ? `Batch Row #${selectedExplainRow.rowIndex}` : undefined
        }
        creditScore={selectedExplainRow?.credit_score}
        riskLevel={selectedExplainRow?.risk_level}
        onClose={() => setSelectedExplainRow(null)}
      />
    </div>
  );
};
