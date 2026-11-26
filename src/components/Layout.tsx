import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Calculator,
  FileSpreadsheet,
  GraduationCap,
  History,
  Info,
  LayoutDashboard,
  Menu,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { usePredictionHistory } from '../context/PredictionHistoryContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/predict', label: 'Credit Prediction', icon: Calculator },
  { to: '/batch', label: 'Batch Prediction', icon: FileSpreadsheet },
  { to: '/explainability', label: 'Explainability', icon: Sparkles },
  { to: '/fairness', label: 'Fairness Analysis', icon: Scale },
  { to: '/performance', label: 'Model Performance', icon: BarChart3 },
  { to: '/history', label: 'Prediction History', icon: History },
  { to: '/about', label: 'About Project', icon: Info },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const location = useLocation();
  const {
    health,
    healthLoading,
    healthError,
    refreshHealth,
    notifications,
    clearNotifications,
  } = usePredictionHistory();

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'border border-amber-400/30 bg-gradient-to-r from-purple-600/25 via-purple-500/10 to-amber-500/10 text-amber-200 shadow-[0_4px_20px_rgba(124,58,237,0.18)]'
                  : 'border border-transparent text-slate-400 hover:border-white/10 hover:bg-white/[0.04] hover:text-slate-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive ? 'text-amber-300' : 'text-slate-400 group-hover:text-purple-300'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#050508] text-[#f4f4f6]">
      {/* Fixed Left Sidebar (Desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/[0.08] bg-[#090a10]/85 backdrop-blur-2xl lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-white/[0.08] px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/35 bg-gradient-to-br from-purple-600/30 to-amber-500/20 text-amber-300 shadow-[0_0_20px_rgba(212,175,55,0.2)]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-white">
              AegisRisk AI
            </p>
            <p className="truncate text-[10px] font-medium uppercase tracking-widest text-amber-300/80">
              Credit Scorecard
            </p>
          </div>
        </div>

        {renderSidebarLinks()}

        {/* Sidebar Backend Status Card */}
        <div className="border-t border-white/[0.08] p-4">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                ML API Status
              </span>
              <button
                type="button"
                onClick={() => void refreshHealth()}
                className="rounded p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                title="Refresh backend status"
              >
                <RefreshCw className={`h-3 w-3 ${healthLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  healthLoading
                    ? 'animate-pulse bg-amber-400'
                    : health
                    ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                    : 'bg-rose-400 shadow-[0_0_8px_#fb7185]'
                }`}
              />
              <span className="text-xs font-semibold text-white">
                {healthLoading
                  ? 'Connecting...'
                  : health
                  ? `Online (${health.model.toUpperCase()})`
                  : 'Unreachable'}
              </span>
            </div>
            {healthError && (
              <p className="mt-1.5 text-[11px] leading-snug text-rose-300/90">
                Cold-start or network issue. Click refresh to retry.
              </p>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 26, stiffness: 250 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-64 flex-col border-r border-white/10 bg-[#090a10]"
            >
              <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-amber-300" />
                  <span className="text-sm font-bold text-white">AegisRisk AI</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderSidebarLinks(() => setMobileMenuOpen(false))}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/[0.08] bg-[#07080e]/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:text-white lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-400/10 text-amber-300 lg:hidden">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Credit-Risk Scorecard
                </p>
                <p className="hidden text-[11px] text-slate-400 sm:block">
                  Explainable XGBoost &amp; Fairness Analytics
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200 sm:inline-flex">
              <GraduationCap className="h-3.5 w-3.5 text-amber-300" />
              Academic Demo
            </span>

            <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300 md:inline-flex">
              <Activity
                className={`h-3.5 w-3.5 ${
                  health ? 'text-emerald-400' : healthLoading ? 'text-amber-300' : 'text-rose-400'
                }`}
              />
              {health ? `XGBoost Ready` : healthLoading ? 'Waking API' : 'API Offline'}
            </span>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-purple-400/40 hover:text-white"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-400" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-white/15 bg-[#0f111a]/95 p-4 shadow-2xl backdrop-blur-2xl">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                      Session Activity ({notifications.length})
                    </span>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={clearNotifications}
                        className="text-[11px] text-purple-300 hover:text-purple-200"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">
                        No session events yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-2.5"
                        >
                          <p className="text-xs font-medium text-white">{n.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">{n.detail}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Icon */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/25 bg-gradient-to-br from-purple-600/25 to-amber-500/20 text-amber-200 transition hover:border-amber-400/50"
                aria-label="Project profile"
              >
                <User className="h-4 w-4" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-white/15 bg-[#0f111a]/95 p-4 shadow-2xl backdrop-blur-2xl">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-300">
                      <Award className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">B.Tech Final Year</p>
                      <p className="text-xs text-slate-400">FinTech ML Capstone</p>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1.5 border-t border-white/10 pt-3 text-xs text-slate-300">
                    <p>
                      <span className="text-slate-400">Model:</span> XGBoost Classifier
                    </p>
                    <p>
                      <span className="text-slate-400">Explainability:</span> SHAP
                    </p>
                    <p>
                      <span className="text-slate-400">Dataset:</span> UCI Credit Default
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page View with Smooth Transitions */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Footer */}
        <footer className="border-t border-white/[0.07] bg-[#07080d]/70 px-6 py-4">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-xs text-slate-400 sm:flex-row">
            <span className="font-medium text-amber-200/90">
              Academic Demo — Not a real lending decision system.
            </span>
            <span>
              Credit-Risk Scorecard · XGBoost · SHAP Explainability · Fairness Auditing
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
};
