import React from 'react';
import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { RiskLevel } from '../../types/api';

export const RiskBadge: React.FC<{ risk: RiskLevel; size?: 'sm' | 'md' }> = ({
  risk,
  size = 'sm',
}) => {
  const normalized = String(risk || '').toUpperCase();
  const sizeClass = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]';

  if (normalized === 'LOW') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 font-semibold tracking-wide text-emerald-300 ${sizeClass}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
        LOW RISK
      </span>
    );
  }

  if (normalized === 'MEDIUM' || normalized === 'MODERATE') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 font-semibold tracking-wide text-amber-300 ${sizeClass}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
        {normalized} RISK
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 font-semibold tracking-wide text-rose-300 ${sizeClass}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-rose-400 shadow-[0_0_8px_#fb7185]" />
      {normalized || 'HIGH'} RISK
    </span>
  );
};

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'gold' | 'purple' | 'blue' | 'emerald' | 'amber' | 'rose';
}

const ACCENT_MAP: Record<NonNullable<StatCardProps['accent']>, string> = {
  gold: 'border-amber-400/20 hover:border-amber-400/40 text-amber-300 bg-amber-500/10',
  purple: 'border-purple-400/20 hover:border-purple-400/40 text-purple-300 bg-purple-500/10',
  blue: 'border-blue-400/20 hover:border-blue-400/40 text-blue-300 bg-blue-500/10',
  emerald: 'border-emerald-400/20 hover:border-emerald-400/40 text-emerald-300 bg-emerald-500/10',
  amber: 'border-amber-400/20 hover:border-amber-400/40 text-amber-300 bg-amber-500/10',
  rose: 'border-rose-400/20 hover:border-rose-400/40 text-rose-300 bg-rose-500/10',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtext,
  icon,
  accent = 'purple',
}) => {
  const accentStyle = ACCENT_MAP[accent];
  const [borderClass, , iconTextClass, iconBgClass] = accentStyle.split(' ');

  return (
    <div className={`glass-card-hover p-5 ${borderClass}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {label}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {value}
          </p>
          {subtext && <p className="mt-1.5 text-xs text-slate-400">{subtext}</p>}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 ${iconBgClass} ${iconTextClass}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle: string;
  badge?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, badge, actions }) => (
  <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-5 sm:flex-row sm:items-end">
    <div>
      {badge && (
        <span className="mb-2 inline-flex items-center rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-amber-300">
          {badge}
        </span>
      )}
      <h1 className="bg-gradient-to-r from-white via-slate-100 to-amber-200/90 bg-clip-text text-2xl font-bold tracking-tight text-transparent sm:text-3xl">
        {title}
      </h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-400">{subtitle}</p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);

export const LoadingCard: React.FC<{ label?: string; sublabel?: string }> = ({
  label = 'Loading live backend data...',
  sublabel = 'Connecting to FastAPI ML service',
}) => (
  <div className="glass-card flex flex-col items-center justify-center px-6 py-14 text-center">
    <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-purple-400/30 bg-purple-500/10">
      <Loader2 className="h-6 w-6 animate-spin text-amber-300" />
    </div>
    <p className="mt-4 text-sm font-medium text-white">{label}</p>
    <p className="mt-1 text-xs text-slate-400">{sublabel}</p>
  </div>
);

export const ErrorCard: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
}> = ({ title = 'Unable to Fetch Backend Data', message, onRetry }) => (
  <div className="glass-card border-rose-500/30 bg-rose-950/20 p-6">
    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-400/30 bg-rose-500/15 text-rose-300">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-rose-200">{title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-rose-200/80">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary-glass shrink-0 text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Request
        </button>
      )}
    </div>
  </div>
);

export const EmptyStateCard: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="glass-card flex flex-col items-center justify-center border-dashed border-white/15 px-6 py-12 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-400">
      <Inbox className="h-6 w-6" />
    </div>
    <h3 className="mt-4 text-sm font-semibold text-slate-200">{title}</h3>
    <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-400">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);
