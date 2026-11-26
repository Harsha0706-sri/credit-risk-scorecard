import React, { useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  BILL_FIELDS,
  DEFAULT_APPLICANT_FEATURES,
  EDUCATION_OPTIONS,
  MARRIAGE_OPTIONS,
  PAY_AMT_FIELDS,
  PAY_FIELDS,
  REQUIRED_FEATURE_KEYS,
  REPAYMENT_STATUS_OPTIONS,
  SAMPLE_INPUT_PROFILES,
  SEX_OPTIONS,
} from '../constants/features';
import { usePredictionHistory } from '../context/PredictionHistoryContext';
import { apiService } from '../services/api';
import { ApplicantFeatures, PredictResponse } from '../types/api';
import { ExplanationModal } from '../components/ExplanationModal';
import { ErrorCard, PageHeader, RiskBadge } from '../components/ui/GlassPrimitives';

function validateApplicantForm(form: ApplicantFeatures): string | null {
  for (const key of REQUIRED_FEATURE_KEYS) {
    if (!Number.isFinite(form[key])) {
      return `Invalid numeric value for ${key}.`;
    }
  }
  if (form.LIMIT_BAL < 0) {
    return 'LIMIT_BAL (Credit Limit) must be 0 or greater.';
  }
  if (!Number.isInteger(form.AGE) || form.AGE < 18 || form.AGE > 100) {
    return 'AGE must be an integer between 18 and 100.';
  }
  if (![1, 2].includes(form.SEX)) {
    return 'SEX must be 1 (Male) or 2 (Female).';
  }
  if (![1, 2, 3, 4].includes(form.EDUCATION)) {
    return 'EDUCATION must be a valid category (1–4).';
  }
  if (![1, 2, 3].includes(form.MARRIAGE)) {
    return 'MARRIAGE must be a valid category (1–3).';
  }
  const payKeys: (keyof ApplicantFeatures)[] = [
    'PAY_0',
    'PAY_2',
    'PAY_3',
    'PAY_4',
    'PAY_5',
    'PAY_6',
  ];
  for (const k of payKeys) {
    if (!Number.isInteger(form[k]) || form[k] < -2 || form[k] > 9) {
      return `${k} must be an integer between -2 and 9.`;
    }
  }
  const payAmtKeys: (keyof ApplicantFeatures)[] = [
    'PAY_AMT1',
    'PAY_AMT2',
    'PAY_AMT3',
    'PAY_AMT4',
    'PAY_AMT5',
    'PAY_AMT6',
  ];
  for (const k of payAmtKeys) {
    if (form[k] < 0) {
      return `${k} (Previous Payment Amount) cannot be negative.`;
    }
  }
  return null;
}

export const CreditPredictionPage: React.FC = () => {
  const [form, setForm] = useState<ApplicantFeatures>(DEFAULT_APPLICANT_FEATURES);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [lastSubmittedFeatures, setLastSubmittedFeatures] =
    useState<ApplicantFeatures | null>(null);
  const [explainOpen, setExplainOpen] = useState(false);

  const { addIndividualPrediction } = usePredictionHistory();

  const updateField = (key: keyof ApplicantFeatures, rawValue: number) => {
    const value = Number.isFinite(rawValue) ? rawValue : 0;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateApplicantForm(form);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload: ApplicantFeatures = { ...form };
      const response = await apiService.predict(payload);
      setResult(response);
      setLastSubmittedFeatures(payload);
      addIndividualPrediction(payload, response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Prediction request failed. Please check inputs and retry.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm(DEFAULT_APPLICANT_FEATURES);
    setResult(null);
    setError(null);
  };

  const scorePct =
    result && typeof result.credit_score === 'number'
      ? Math.min(100, Math.max(0, ((result.credit_score - 300) / 600) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="POST /predict · 23 UCI Model Features"
        title="Individual Credit Risk Prediction"
        subtitle="Configure applicant demographics, Indian Rupee (Rs.) credit limit, 6-month repayment behavior, bill statements, and previous payment amounts to score default risk with XGBoost."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {SAMPLE_INPUT_PROFILES.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setForm({ ...preset.features });
                  setError(null);
                }}
                title={preset.description}
                className="btn-secondary-glass text-xs"
              >
                <UserCheck className="h-3.5 w-3.5 text-amber-300" />
                Fill {preset.name}
              </button>
            ))}
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary-glass text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Form Column */}
        <form onSubmit={handleSubmit} className="space-y-6 xl:col-span-8">
          {/* Demographics & Credit Limit */}
          <section className="glass-card p-6">
            <h2 className="text-base font-semibold text-white">
              1. Applicant Profile &amp; Credit Limit
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Demographic attributes and approved credit line encoded strictly per UCI schema.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* LIMIT_BAL */}
              <div className="md:col-span-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label htmlFor="LIMIT_BAL" className="text-sm font-medium text-white">
                      Credit Limit (LIMIT_BAL)
                    </label>
                    <p className="text-xs text-slate-400">
                      Amount of given credit in Rs. (includes individual &amp; family credit)
                    </p>
                  </div>
                  <span className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-1 font-mono text-sm font-semibold text-amber-200">
                    Rs. {form.LIMIT_BAL.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-4">
                  <input
                    id="LIMIT_BAL"
                    type="range"
                    min={10000}
                    max={1000000}
                    step={5000}
                    value={Math.min(form.LIMIT_BAL, 1000000)}
                    onChange={(e) => updateField('LIMIT_BAL', Number(e.target.value))}
                    className="fintech-slider flex-1"
                  />
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={form.LIMIT_BAL}
                    onChange={(e) => updateField('LIMIT_BAL', Math.max(0, Number(e.target.value)))}
                    className="glass-input w-32 font-mono text-right"
                    aria-label="LIMIT_BAL numeric value"
                  />
                </div>
              </div>

              {/* AGE */}
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="flex items-center justify-between">
                  <label htmlFor="AGE" className="text-sm font-medium text-white">
                    Age (AGE)
                  </label>
                  <span className="rounded-lg border border-purple-400/30 bg-purple-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-purple-200">
                    {form.AGE} yrs
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">Applicant age in years (18–100)</p>
                <div className="mt-3 flex items-center gap-3">
                  <input
                    id="AGE"
                    type="range"
                    min={18}
                    max={100}
                    step={1}
                    value={form.AGE}
                    onChange={(e) => updateField('AGE', Number(e.target.value))}
                    className="fintech-slider flex-1"
                  />
                  <input
                    type="number"
                    min={18}
                    max={100}
                    value={form.AGE}
                    onChange={(e) =>
                      updateField('AGE', Math.min(100, Math.max(18, Math.trunc(Number(e.target.value)))))
                    }
                    className="glass-input w-20 font-mono text-right"
                    aria-label="AGE numeric value"
                  />
                </div>
              </div>

              {/* SEX */}
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <label htmlFor="SEX" className="text-sm font-medium text-white">
                  Gender (SEX)
                </label>
                <p className="mt-0.5 text-xs text-slate-400">
                  Protected attribute audited on Fairness page
                </p>
                <select
                  id="SEX"
                  value={form.SEX}
                  onChange={(e) => updateField('SEX', Number(e.target.value))}
                  className="glass-input mt-2.5"
                >
                  {SEX_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#0d0e14]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* EDUCATION */}
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <label htmlFor="EDUCATION" className="text-sm font-medium text-white">
                  Education Level (EDUCATION)
                </label>
                <p className="mt-0.5 text-xs text-slate-400">
                  Highest completed educational attainment
                </p>
                <select
                  id="EDUCATION"
                  value={form.EDUCATION}
                  onChange={(e) => updateField('EDUCATION', Number(e.target.value))}
                  className="glass-input mt-2.5"
                >
                  {EDUCATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#0d0e14]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* MARRIAGE */}
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <label htmlFor="MARRIAGE" className="text-sm font-medium text-white">
                  Marital Status (MARRIAGE)
                </label>
                <p className="mt-0.5 text-xs text-slate-400">Current marital classification</p>
                <select
                  id="MARRIAGE"
                  value={form.MARRIAGE}
                  onChange={(e) => updateField('MARRIAGE', Number(e.target.value))}
                  className="glass-input mt-2.5"
                >
                  {MARRIAGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#0d0e14]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Repayment Status History */}
          <section className="glass-card p-6">
            <h2 className="text-base font-semibold text-white">
              2. Repayment Status History (PAY_0, PAY_2 – PAY_6)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Monthly repayment status from September (PAY_0) back to April (PAY_6). Notice UCI skips PAY_1. Positive values indicate months of delay.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PAY_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5"
                >
                  <label htmlFor={field.key} className="text-xs font-semibold text-white">
                    {field.label}
                  </label>
                  <p className="text-[11px] text-slate-400">{field.month}</p>
                  <select
                    id={field.key}
                    value={form[field.key]}
                    onChange={(e) => updateField(field.key, Number(e.target.value))}
                    className="glass-input mt-2 text-xs"
                  >
                    {REPAYMENT_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#0d0e14]">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </section>

          {/* Bill Statement Amounts */}
          <section className="glass-card p-6">
            <h2 className="text-base font-semibold text-white">
              3. Monthly Bill Statement Amounts (BILL_AMT1 – BILL_AMT6)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Statement balances in Rs. across the last 6 billing cycles. Negative balances indicate credit/overpayment.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {BILL_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={field.key} className="text-xs font-semibold text-white">
                      {field.label}
                    </label>
                    <span className="font-mono text-xs font-semibold text-blue-300">
                      Rs. {form[field.key].toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3">
                    <input
                      id={field.key}
                      type="range"
                      min={-10000}
                      max={300000}
                      step={500}
                      value={Math.max(-10000, Math.min(300000, form[field.key]))}
                      onChange={(e) => updateField(field.key, Number(e.target.value))}
                      className="fintech-slider flex-1"
                    />
                    <input
                      type="number"
                      step={100}
                      value={form[field.key]}
                      onChange={(e) => updateField(field.key, Number(e.target.value))}
                      className="glass-input w-28 font-mono text-right text-xs"
                      aria-label={`${field.key} numeric value`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Previous Payment Amounts */}
          <section className="glass-card p-6">
            <h2 className="text-base font-semibold text-white">
              4. Previous Payment Amounts (PAY_AMT1 – PAY_AMT6)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Actual payments made by the applicant across the past 6 months (non-negative Rs.).
            </p>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {PAY_AMT_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={field.key} className="text-xs font-semibold text-white">
                      {field.label}
                    </label>
                    <span className="font-mono text-xs font-semibold text-emerald-300">
                      Rs. {form[field.key].toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3">
                    <input
                      id={field.key}
                      type="range"
                      min={0}
                      max={200000}
                      step={250}
                      value={Math.min(200000, Math.max(0, form[field.key]))}
                      onChange={(e) => updateField(field.key, Number(e.target.value))}
                      className="fintech-slider flex-1"
                    />
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={form[field.key]}
                      onChange={(e) =>
                        updateField(field.key, Math.max(0, Number(e.target.value)))
                      }
                      className="glass-input w-28 font-mono text-right text-xs"
                      aria-label={`${field.key} numeric value`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary-gold w-full py-3.5 text-base sm:w-auto sm:px-8"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Scoring Applicant...
                </>
              ) : (
                <>
                  <Calculator className="h-5 w-5" />
                  Generate Credit Risk Prediction
                </>
              )}
            </button>
          </div>
        </form>

        {/* Live Result Panel */}
        <aside className="xl:col-span-4">
          <div className="sticky top-24 space-y-4">
            <div className="glass-card-gold p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Scorecard Output</h2>
                <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
                  XGBoost
                </span>
              </div>

              {error && (
                <div className="mt-4">
                  <ErrorCard title="Prediction Failed" message={error} />
                </div>
              )}

              {loading && (
                <div className="mt-6 flex flex-col items-center py-10 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-amber-300" />
                  <p className="mt-3 text-sm font-medium text-white">
                    Evaluating 23 risk features...
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Waiting for live response from POST /predict
                  </p>
                </div>
              )}

              {!loading && !result && !error && (
                <div className="mt-6 rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center">
                  <Calculator className="mx-auto h-8 w-8 text-slate-500" />
                  <p className="mt-3 text-sm font-medium text-slate-200">
                    Ready to Score Applicant
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Adjust the features on the left and click{' '}
                    <strong className="text-amber-200">
                      Generate Credit Risk Prediction
                    </strong>{' '}
                    to obtain the real backend score.
                  </p>
                </div>
              )}

              {!loading && result && (
                <div className="mt-5 space-y-5">
                  <div className="rounded-xl border border-white/10 bg-[#090a10]/70 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-wider text-slate-400">
                          Credit Score (300–900)
                        </p>
                        <p className="mt-1 font-mono text-4xl font-bold text-amber-300">
                          {result.credit_score ?? '—'}
                        </p>
                      </div>
                      <RiskBadge risk={result.risk_level} size="md" />
                    </div>
                    <div className="mt-3">
                      <div className="flex justify-between text-[10px] font-mono text-slate-500">
                        <span>300 (Highest Risk)</span>
                        <span>600</span>
                        <span>900 (Prime)</span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all duration-500"
                          style={{ width: `${scorePct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Default Probability</span>
                      <span className="font-mono text-sm font-bold text-white">
                        {(result.probability_default * 100).toFixed(2)}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          result.probability_default >= 0.5
                            ? 'bg-gradient-to-r from-amber-400 to-rose-500'
                            : result.probability_default >= 0.25
                            ? 'bg-gradient-to-r from-emerald-400 to-amber-400'
                            : 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(2, result.probability_default * 100))}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Prediction Outcome</span>
                      <span className="font-semibold text-slate-100">
                        {result.probability_default >= 0.5
                          ? 'Default Risk (1)'
                          : 'No Default (0)'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Model</span>
                      <span className="font-mono uppercase text-purple-300">
                        {result.model}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-400">Prediction ID</span>
                      <span className="truncate font-mono text-[11px] text-slate-300">
                        {result.prediction_id}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>Saved to local Prediction History.</span>
                  </div>

                  {lastSubmittedFeatures && (
                    <button
                      type="button"
                      onClick={() => setExplainOpen(true)}
                      className="btn-secondary-glass w-full border-purple-400/30 bg-purple-500/15 text-purple-100"
                    >
                      <Sparkles className="h-4 w-4 text-amber-300" />
                      Explain This Prediction (SHAP)
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      <ExplanationModal
        applicant={explainOpen ? lastSubmittedFeatures : null}
        applicantLabel={result ? `Prediction ID: ${result.prediction_id}` : undefined}
        creditScore={result?.credit_score}
        riskLevel={result?.risk_level}
        onClose={() => setExplainOpen(false)}
      />
    </div>
  );
};
