import { ArrowUpRight } from 'lucide-react';
import { formatCurrency } from '../../engine/financeMath';
import type { CurrencyCode, OptionComparison, ScenarioInput } from '../../types/finance';

interface ComparePanelProps {
  comparisons: OptionComparison[];
  currency: CurrencyCode;
  activeScenario: ScenarioInput;
  onApplyOption: (scenario: ScenarioInput) => void;
}

export function ComparePanel({
  comparisons,
  currency,
  activeScenario,
  onApplyOption,
}: ComparePanelProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-white font-display">
          Side-by-Side Decision Alternatives
        </h3>
        <p className="text-xs text-slate-400">
          Comparing funding strategies for <span className="text-slate-200">{activeScenario.title}</span>. Click any strategy to morph the 3D cash-flow observatory.
        </p>
      </div>

      <div className="space-y-3">
        {comparisons.map((opt) => {
          const isCurrent = opt.id === 'opt-current';
          const deltaLabel =
            opt.healthScoreDelta > 0
              ? `+${opt.healthScoreDelta} vs baseline`
              : `${opt.healthScoreDelta} vs baseline`;

          return (
            <div
              key={opt.id}
              className={`p-3.5 rounded-xl border transition-colors ${
                opt.recommended
                  ? 'bg-emerald-500/[0.06] border-emerald-400/35'
                  : 'bg-[#090E1A] border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-white">{opt.label}</span>
                    {opt.recommended && (
                      <span className="text-[11px] font-medium text-emerald-400">
                        · Best Balance
                      </span>
                    )}
                    {isCurrent && !opt.recommended && (
                      <span className="text-[11px] font-medium text-sky-400">
                        · Active Plan
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{opt.strategy}</p>
                </div>

                {!isCurrent && (
                  <button
                    type="button"
                    onClick={() => onApplyOption({ ...opt.scenario, id: activeScenario.id, title: activeScenario.title })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-white/8 hover:bg-white/15 text-white shrink-0 cursor-pointer transition-colors"
                  >
                    <span>Preview 3D</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-white/8 text-xs">
                <div>
                  <div className="text-[11px] text-slate-400">Upfront / Monthly</div>
                  <div className="font-mono-tabular font-medium text-white mt-0.5">
                    {formatCurrency(opt.upfrontCost, currency, true)} /{' '}
                    {formatCurrency(opt.monthlyOutflow, currency, true)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Interest Cost</div>
                  <div
                    className={`font-mono-tabular font-medium mt-0.5 ${
                      opt.totalInterest > 0 ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {formatCurrency(opt.totalInterest, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Health Index</div>
                  <div className="font-mono-tabular font-medium text-white mt-0.5">
                    {opt.healthScore}/100{' '}
                    <span className="text-[10px] text-slate-400">({deltaLabel})</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
