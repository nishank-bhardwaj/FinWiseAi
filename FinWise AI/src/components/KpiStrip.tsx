import { formatCurrency } from '../engine/financeMath';
import type {
  CurrencyCode,
  FinancialHealthMetrics,
  Hovered3DTarget,
} from '../types/finance';

interface KpiStripProps {
  metrics: FinancialHealthMetrics;
  currency: CurrencyCode;
  hoveredTarget: Hovered3DTarget | null;
  selectedTarget: Hovered3DTarget | null;
  onClearSelection: () => void;
}

export function KpiStrip({
  metrics,
  currency,
  hoveredTarget,
  selectedTarget,
  onClearSelection,
}: KpiStripProps) {
  const activeInspect = hoveredTarget ?? selectedTarget;

  const statusTextColor =
    metrics.statusLabel === 'Resilient'
      ? 'text-emerald-400'
      : metrics.statusLabel === 'Balanced'
        ? 'text-sky-400'
        : metrics.statusLabel === 'Strained'
          ? 'text-amber-400'
          : 'text-rose-400';

  const inspectTone =
    activeInspect?.status === 'deficit'
      ? 'text-rose-400'
      : activeInspect?.status === 'caution'
        ? 'text-amber-400'
        : activeInspect?.status === 'healthy'
          ? 'text-emerald-400'
          : 'text-sky-400';

  return (
    <div
      className="fixed z-20 flex flex-col gap-2 max-w-[calc(100vw-2.5rem)] pointer-events-none"
      style={{ top: 'var(--visual-overlay-top)', left: 'var(--visual-gutter)' }}
    >
      <div className="visual-overlay-card pointer-events-auto inline-flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5">
        <div>
          <div className="text-[11px] text-slate-400">Health Index</div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-tabular text-base font-semibold text-white">
              {metrics.score}/100
            </span>
            <span className={`text-xs font-medium ${statusTextColor}`}>{metrics.statusLabel}</span>
          </div>
        </div>

        <div className="hidden sm:block h-7 w-px bg-white/10" aria-hidden="true" />

        <div>
          <div className="text-[11px] text-slate-400">Monthly Surplus</div>
          <div
            className={`font-mono-tabular text-base font-semibold ${
              metrics.monthlyDiscretionaryRemaining >= 0 ? 'text-white' : 'text-rose-400'
            }`}
          >
            {formatCurrency(metrics.monthlyDiscretionaryRemaining, currency)}
          </div>
        </div>

        <div className="hidden sm:block h-7 w-px bg-white/10" aria-hidden="true" />

        <div>
          <div className="text-[11px] text-slate-400">Buffer Runway</div>
          <div className="font-mono-tabular text-base font-semibold text-white">
            {metrics.emergencyRunwayMonths} mo
          </div>
        </div>

        <div className="hidden sm:block h-7 w-px bg-white/10" aria-hidden="true" />

        <div>
          <div className="text-[11px] text-slate-400">12-Mo Min Cash</div>
          <div
            className={`font-mono-tabular text-base font-semibold ${
              metrics.minProjectedBalance >= metrics.emergencyThresholdAmount
                ? 'text-emerald-400'
                : metrics.minProjectedBalance >= 0
                  ? 'text-amber-400'
                  : 'text-rose-400'
            }`}
          >
            {formatCurrency(metrics.minProjectedBalance, currency, true)}
          </div>
        </div>
      </div>

      {activeInspect && (
        <div className="pointer-events-auto inline-flex items-center justify-between gap-4 px-4 py-2 rounded-xl bg-[#0D1424]/95 border border-white/12 max-w-md">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="font-medium text-slate-200 truncate">{activeInspect.title}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{activeInspect.subtitle}</span>
            </div>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span className={`font-mono-tabular text-sm font-semibold ${inspectTone}`}>
                {activeInspect.primaryValue}
              </span>
              <span className="text-xs text-slate-400 truncate">{activeInspect.secondaryValue}</span>
            </div>
          </div>
          {selectedTarget && !hoveredTarget && (
            <button
              type="button"
              onClick={onClearSelection}
              className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-white/5 shrink-0 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}
