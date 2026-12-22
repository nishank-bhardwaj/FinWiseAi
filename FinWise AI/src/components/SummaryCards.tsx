import { Activity, ShieldCheck, TrendingDown, Wallet } from 'lucide-react';
import { formatCurrency } from '../engine/financeMath';
import type { CurrencyCode, FinancialHealthMetrics } from '../types/finance';

interface SummaryCardsProps {
  metrics: FinancialHealthMetrics;
  currency: CurrencyCode;
}

export function SummaryCards({ metrics, currency }: SummaryCardsProps) {
  const statusColor =
    metrics.statusLabel === 'Resilient'
      ? 'text-emerald-400 bg-emerald-500/12 border-emerald-400/30'
      : metrics.statusLabel === 'Balanced'
        ? 'text-sky-400 bg-sky-500/12 border-sky-400/30'
        : metrics.statusLabel === 'Strained'
          ? 'text-amber-400 bg-amber-500/12 border-amber-400/30'
          : 'text-rose-400 bg-rose-500/12 border-rose-400/30';

  const minCashColor =
    metrics.minProjectedBalance >= metrics.emergencyThresholdAmount
      ? 'text-emerald-400'
      : metrics.minProjectedBalance >= 0
        ? 'text-amber-400'
        : 'text-rose-400';

  return (
    <section
      aria-label="Financial Summary"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
    >
      {/* Health Index */}
      <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400">Health Index</span>
          <Activity className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono-tabular text-2xl font-semibold text-white">
            {metrics.score}
            <span className="text-sm font-normal text-slate-400">/100</span>
          </span>
          <span className={`px-2 py-0.5 text-[11px] font-medium rounded-full border ${statusColor}`}>
            {metrics.statusLabel}
          </span>
        </div>
        <div className="text-[11px] text-slate-400">
          Savings rate: <span className="font-mono-tabular text-slate-200">{metrics.savingsRate}%</span>
        </div>
      </div>

      {/* Monthly Surplus */}
      <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400">Monthly Surplus</span>
          <Wallet className="w-4 h-4 text-emerald-400" />
        </div>
        <div
          className={`font-mono-tabular text-2xl font-semibold ${
            metrics.monthlyDiscretionaryRemaining >= 0 ? 'text-white' : 'text-rose-400'
          }`}
        >
          {formatCurrency(metrics.monthlyDiscretionaryRemaining, currency)}
        </div>
        <div className="text-[11px] text-slate-400 truncate">
          {formatCurrency(metrics.monthlyIncomeTotal, currency, true)} in ·{' '}
          {formatCurrency(metrics.monthlyBaselineExpenses, currency, true)} out
        </div>
      </div>

      {/* Buffer Runway */}
      <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400">Buffer Runway</span>
          <ShieldCheck className="w-4 h-4 text-sky-400" />
        </div>
        <div className="font-mono-tabular text-2xl font-semibold text-white">
          {metrics.emergencyRunwayMonths}
          <span className="text-sm font-normal text-slate-400 ml-1">mo</span>
        </div>
        <div className="text-[11px] text-slate-400">
          Target buffer:{' '}
          <span className="font-mono-tabular text-slate-200">
            {formatCurrency(metrics.emergencyThresholdAmount, currency, true)}
          </span>
        </div>
      </div>

      {/* 12-Month Min Cash */}
      <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400">12-Month Min Cash</span>
          <TrendingDown className="w-4 h-4 text-amber-400" />
        </div>
        <div className={`font-mono-tabular text-2xl font-semibold ${minCashColor}`}>
          {formatCurrency(metrics.minProjectedBalance, currency)}
        </div>
        <div className="text-[11px] text-slate-400">
          EMI load:{' '}
          <span className="font-mono-tabular text-slate-200">{metrics.emiLoadRatio}%</span> of income
        </div>
      </div>
    </section>
  );
}
