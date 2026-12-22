import { formatCurrency } from '../../engine/financeMath';
import type { UserProfile } from '../../types/finance';

interface BalancesGoalsSectionProps {
  profile: UserProfile;
  emergencyThresholdAmount: number;
  monthlySurplus: number;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
}

export function BalancesGoalsSection({
  profile,
  emergencyThresholdAmount,
  monthlySurplus,
  onUpdateProfile,
}: BalancesGoalsSectionProps) {
  const emergencyAmount = profile.emergencyFundAmount ?? 0;
  const coveragePct =
    emergencyThresholdAmount > 0
      ? Math.min(100, Math.round((emergencyAmount / emergencyThresholdAmount) * 100))
      : 100;
  const goalGap = profile.monthlySavingsTarget - monthlySurplus;

  const handleNumberChange = (field: keyof UserProfile, raw: string, min = 0, max?: number) => {
    const num = Number(raw);
    if (!Number.isFinite(num)) return;
    let clamped = Math.max(min, num);
    if (max !== undefined) clamped = Math.min(max, clamped);
    onUpdateProfile({ [field]: clamped } as Partial<UserProfile>);
  };

  return (
    <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 sm:p-5 space-y-4">
      <div>
        <h3 className="font-display text-sm font-semibold text-white">
          Savings, Emergency Fund & Goals
        </h3>
        <p className="text-xs text-slate-400">
          Updates your Buffer Runway, 12-Month Min Cash, and Visual observatory baseline live.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <label className="space-y-1.5">
          <span className="block text-xs text-slate-300">Current Savings / Bank Balance</span>
          <input
            type="number"
            min="0"
            value={profile.currentSavings}
            onChange={(e) => handleNumberChange('currentSavings', e.target.value, 0, 1000000000)}
            className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white focus:outline-none focus:border-emerald-400"
          />
        </label>

        <label className="space-y-1.5">
          <span className="block text-xs text-slate-300">Emergency Fund Amount</span>
          <input
            type="number"
            min="0"
            value={emergencyAmount}
            onChange={(e) =>
              handleNumberChange('emergencyFundAmount', e.target.value, 0, 1000000000)
            }
            className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white focus:outline-none focus:border-emerald-400"
          />
        </label>

        <label className="space-y-1.5">
          <span className="block text-xs text-slate-300">Monthly Savings Goal</span>
          <input
            type="number"
            min="0"
            value={profile.monthlySavingsTarget}
            onChange={(e) =>
              handleNumberChange('monthlySavingsTarget', e.target.value, 0, 100000000)
            }
            className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white focus:outline-none focus:border-emerald-400"
          />
        </label>

        <label className="space-y-1.5">
          <span className="block text-xs text-slate-300">Emergency Target (Months)</span>
          <input
            type="number"
            min="1"
            max="12"
            value={profile.emergencyGoalMonths}
            onChange={(e) =>
              handleNumberChange(
                'emergencyGoalMonths',
                String(Math.round(Number(e.target.value) || 1)),
                1,
                12
              )
            }
            className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white focus:outline-none focus:border-emerald-400"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/8 text-xs">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-slate-300">
            <span>Emergency Reserve Coverage</span>
            <span className="font-mono-tabular font-medium text-white">{coveragePct}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                coveragePct >= 100
                  ? 'bg-emerald-400'
                  : coveragePct >= 50
                    ? 'bg-sky-400'
                    : 'bg-amber-400'
              }`}
              style={{ width: `${coveragePct}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-400">
            Recommended threshold: {formatCurrency(emergencyThresholdAmount, profile.currency)} (
            {profile.emergencyGoalMonths} mo buffer)
          </div>
        </div>

        <div className="flex items-center justify-between p-3 rounded-lg bg-[#090E1A] border border-white/8">
          <span className="text-slate-400">Monthly Goal Status</span>
          <span
            className={`font-mono-tabular font-semibold ${
              goalGap <= 0 ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {goalGap <= 0
              ? `On track (+${formatCurrency(Math.abs(goalGap), profile.currency)})`
              : `${formatCurrency(goalGap, profile.currency)} short`}
          </span>
        </div>
      </div>
    </div>
  );
}
