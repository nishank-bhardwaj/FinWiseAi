import { LogOut, RotateCcw, Trash2 } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { formatCurrency } from '../../engine/financeMath';
import type {
  CurrencyCode,
  SavedSimulation,
  ScenarioInput,
  UserProfile,
} from '../../types/finance';

interface ProfilePanelProps {
  profile: UserProfile;
  userEmail: string | null;
  totalIncomeFromSources?: number;
  savedSimulations: SavedSimulation[];
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onSwitchCurrency: (currency: CurrencyCode) => void;
  onLoadSimulation: (scenario: ScenarioInput) => void;
  onDeleteSimulation: (id: string) => void;
  onResetDefaults: () => void;
  onSignOut: () => void;
}

export function ProfilePanel({
  profile,
  userEmail,
  totalIncomeFromSources,
  savedSimulations,
  onUpdateProfile,
  onSwitchCurrency,
  onLoadSimulation,
  onDeleteSimulation,
  onResetDefaults,
  onSignOut,
}: ProfilePanelProps) {
  return (
    <div className="space-y-5">
      <div className="p-3.5 rounded-xl bg-[#090E1A] border border-white/10 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-white truncate">{profile.name}</div>
          <div className="text-[11px] text-slate-400 truncate">
            {userEmail || 'Verified Google Account'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onSignOut();
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white border border-white/10 cursor-pointer transition-colors shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold text-white">Currency & Baseline</div>
          <div className="text-[11px] text-slate-400">Calibrates all 3D pillars and EMI math</div>
        </div>
        <div className="flex items-center p-0.5 rounded-lg bg-[#090E1A] border border-white/10">
          {(['INR', 'USD'] as CurrencyCode[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onSwitchCurrency(code);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                profile.currency === code
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {code === 'INR' ? '₹ INR' : '$ USD'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {totalIncomeFromSources !== undefined ? (
          <div className="space-y-1">
            <span className="block text-[11px] text-slate-400">Monthly Income (Total)</span>
            <div className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A]/60 border border-white/10 text-emerald-300">
              {formatCurrency(totalIncomeFromSources, profile.currency)}
            </div>
            <span className="block text-[10px] text-slate-500">
              Edit in Home → Income Sources
            </span>
          </div>
        ) : (
          <label className="space-y-1">
            <span className="block text-[11px] text-slate-400">Monthly Income / Allowance</span>
            <input
              type="number"
              min="0"
              value={profile.monthlyIncome}
              onChange={(e) => {
                const val = Number(e.target.value);
                onUpdateProfile({
                  monthlyIncome: Number.isFinite(val) ? Math.max(0, val) : 0,
                });
              }}
              className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white focus:outline-none focus:border-emerald-400"
            />
          </label>
        )}

        <label className="space-y-1">
          <span className="block text-[11px] text-slate-400">Irregular / Freelance Avg</span>
          <input
            type="number"
            min="0"
            value={profile.irregularAllowance}
            onChange={(e) => {
              const val = Number(e.target.value);
              onUpdateProfile({
                irregularAllowance: Number.isFinite(val) ? Math.max(0, val) : 0,
              });
            }}
            className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white focus:outline-none focus:border-emerald-400"
          />
        </label>

        <label className="space-y-1">
          <span className="block text-[11px] text-slate-400">Current Savings Buffer</span>
          <input
            type="number"
            min="0"
            value={profile.currentSavings}
            onChange={(e) => {
              const val = Number(e.target.value);
              onUpdateProfile({
                currentSavings: Number.isFinite(val) ? Math.max(0, val) : 0,
              });
            }}
            className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white focus:outline-none focus:border-emerald-400"
          />
        </label>

        <label className="space-y-1">
          <span className="block text-[11px] text-slate-400">Emergency Goal (Months)</span>
          <input
            type="number"
            min="1"
            max="12"
            value={profile.emergencyGoalMonths}
            onChange={(e) => {
              const val = Number(e.target.value);
              onUpdateProfile({
                emergencyGoalMonths: Number.isFinite(val)
                  ? Math.max(1, Math.min(12, Math.round(val)))
                  : 1,
              });
            }}
            className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white focus:outline-none focus:border-emerald-400"
          />
        </label>
      </div>

      <div className="pt-4 border-t border-white/10 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-white">Simulation History</span>
          <span className="text-[11px] text-slate-400">{savedSimulations.length} saved</span>
        </div>

        {savedSimulations.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-400 border border-dashed border-white/10 rounded-xl">
            Click &ldquo;Save Snapshot&rdquo; in the bottom dock to bookmark scenarios here.
          </div>
        ) : (
          <div className="space-y-2">
            {savedSimulations.map((item) => (
              <div
                key={item.id}
                className="flex items-stretch gap-1.5 rounded-xl bg-[#090E1A] border border-white/10 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onLoadSimulation(item.scenario);
                  }}
                  className="flex-1 min-w-0 text-left p-3 hover:bg-white/[0.04] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white truncate">
                      {item.scenario.title}
                    </span>
                    <span className="font-mono-tabular text-xs font-medium text-emerald-400 shrink-0">
                      {item.healthScore}/100
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
                    <span>{formatCurrency(item.scenario.totalCost, profile.currency)}</span>
                    <span aria-hidden="true">·</span>
                    <span>Min {formatCurrency(item.minBalance, profile.currency, true)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.savedAt}</span>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`Delete saved simulation ${item.scenario.title}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    onDeleteSimulation(item.id);
                  }}
                  className="px-2.5 text-slate-500 hover:text-rose-400 hover:bg-white/[0.04] cursor-pointer transition-colors shrink-0 border-l border-white/8"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onResetDefaults();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Baseline</span>
        </button>
      </div>
    </div>
  );
}
