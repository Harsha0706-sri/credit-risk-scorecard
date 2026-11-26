import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Cpu,
  Database,
  GraduationCap,
  Layers,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '../components/ui/GlassPrimitives';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Dataset',
    detail: 'UCI Default of Credit Card Clients (30,000 records, 23 credit & repayment features)',
  },
  {
    step: '02',
    title: 'Data Preprocessing',
    detail: 'ColumnTransformer scaling for numeric attributes and one-hot encoding for categoricals',
  },
  {
    step: '03',
    title: 'Model Training',
    detail: 'Gradient boosted trees trained with XGBoost alongside Logistic Regression & Random Forest benchmarks',
  },
  {
    step: '04',
    title: 'Prediction',
    detail: 'Real-time single applicant and batch CSV scoring via FastAPI inference endpoints',
  },
  {
    step: '05',
    title: 'Explainability',
    detail: 'SHAP TreeExplainer global rankings and per-applicant positive/negative feature attributions',
  },
  {
    step: '06',
    title: 'Fairness Analysis',
    detail: 'Demographic parity, equal opportunity, equalized odds, and disparate impact auditing',
  },
  {
    step: '07',
    title: 'Credit Risk Scorecard',
    detail: 'Probability-to-credit-score mapping and Low / Medium / High risk tiering',
  },
];

const PROJECT_SPECS = [
  {
    label: 'Project Title',
    value: 'Credit-Risk Scorecard with Explainability and Fairness',
    icon: GraduationCap,
  },
  {
    label: 'Domain',
    value: 'FinTech – Financial Risk Management',
    icon: Layers,
  },
  {
    label: 'Subdomain',
    value: 'Machine Learning-Based Credit Risk Assessment',
    icon: ShieldCheck,
  },
  {
    label: 'Dataset',
    value: 'UCI Default of Credit Card Clients Dataset',
    icon: Database,
  },
  {
    label: 'Machine Learning Algorithm',
    value: 'XGBoost (Extreme Gradient Boosting)',
    icon: Cpu,
  },
  {
    label: 'Explainability',
    value: 'SHAP (SHapley Additive exPlanations)',
    icon: Sparkles,
  },
  {
    label: 'Fairness',
    value: 'Fairness metrics and group-based analysis',
    icon: Scale,
  },
];

export const AboutProjectPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        badge="Final-Year B.Tech Project Documentation"
        title="Credit-Risk Scorecard with Explainability and Fairness"
        subtitle="Academic FinTech capstone integrating gradient-boosted credit default modeling, transparent SHAP feature attributions, and demographic fairness auditing."
      />

      {/* Disclaimer */}
      <div className="glass-card-gold flex items-start gap-3.5 p-5">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
        <div>
          <h2 className="text-sm font-semibold text-amber-200">
            Academic Demonstration Notice
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-200">
            This application is an academic demonstration developed as a final-year B.Tech engineering project. It is{' '}
            <strong>not a real lending decision system</strong> and must not be used for production underwriting, credit approvals, or regulatory compliance decisions.
          </p>
        </div>
      </div>

      {/* Specification Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {PROJECT_SPECS.map((spec) => {
          const Icon = spec.icon;
          return (
            <div key={spec.label} className="glass-card-hover p-5">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-400/25 bg-purple-500/15 text-amber-300">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    {spec.label}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">{spec.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Workflow Architecture */}
      <div className="glass-card p-6">
        <h2 className="text-base font-semibold text-white">End-to-End Project Workflow</h2>
        <p className="mt-1 text-xs text-slate-400">
          Dataset → Data Preprocessing → Model Training → Prediction → Explainability → Fairness Analysis → Credit Risk Scorecard
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {WORKFLOW_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className="relative rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-300">
                  {item.step}
                </span>
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <ArrowRight className="h-4 w-4 text-purple-400/70" />
                )}
              </div>
              <h3 className="mt-3 text-sm font-semibold text-white">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
