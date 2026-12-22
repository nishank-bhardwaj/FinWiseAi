import { Check, Cloud, HardDrive, Loader2, Save } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { useFinance } from '../../context/FinanceContext';
import { inferExpenseBucket } from '../../engine/financeMath';
import type { CurrencyCode } from '../../types/finance';
import { BalancesGoalsSection } from './BalancesGoalsSection';
import { ExpenseListSection } from './ExpenseListSection';
import { IncomeSourcesSection } from './IncomeSourcesSection';
import { LoansSection } from './LoansSection';

export function FinancialDetailsForm() {
  const {
    profile,
    incomeSources,
    expenses,
    loans,
    totalLoanEmi,
    baselineSimulation,
    storageMode,
    saveStatus,
    lastSavedAt,
    updateProfile,
    switchCurrency,
    addIncomeSource,
    updateIncomeSource,
    deleteIncomeSource,
    addExpense,
    updateExpense,
    toggleExpense,
    deleteExpense,
    addLoan,
    updateLoan,
    toggleLoan,
    deleteLoan,
    saveNow,
  } = useFinance();

  const fixedExpenses = expenses.filter((e) => inferExpenseBucket(e) === 'fixed');
  const variableExpenses = expenses.filter((e) => inferExpenseBucket(e) === 'variable');
  const subscriptions = expenses.filter((e) => inferExpenseBucket(e) === 'subscription');

  return (
    <div className="space-y-5">
      {/* Toolbar: Currency toggle + Save / Auto-save indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0D1424] border border-white/10 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-300">Currency</span>
          <div className="flex items-center p-0.5 rounded-lg bg-[#090E1A] border border-white/10">
            {(['INR', 'USD'] as CurrencyCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  switchCurrency(code);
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

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs">
            {saveStatus === 'saving' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
                <span className="text-sky-300">Saving...</span>
              </>
            ) : storageMode === 'cloud' ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">
                  Auto-saved{lastSavedAt ? ` · ${lastSavedAt}` : ''}
                </span>
              </>
            ) : (
              <>
                <HardDrive className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-200">
                  Saved locally{lastSavedAt ? ` · ${lastSavedAt}` : ''}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => void saveNow()}
            disabled={saveStatus === 'saving'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-950 cursor-pointer transition-colors"
          >
            {saveStatus === 'saved' || saveStatus === 'local' ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Balances, Emergency Fund & Savings Goal */}
      <BalancesGoalsSection
        profile={profile}
        emergencyThresholdAmount={baselineSimulation.metrics.emergencyThresholdAmount}
        monthlySurplus={baselineSimulation.metrics.monthlyDiscretionaryRemaining}
        onUpdateProfile={updateProfile}
      />

      {/* Income Sources */}
      <IncomeSourcesSection
        incomeSources={incomeSources}
        currency={profile.currency}
        onAdd={addIncomeSource}
        onUpdate={updateIncomeSource}
        onDelete={deleteIncomeSource}
      />

      {/* Fixed & Variable Monthly Expenses side-by-side on wide screens */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <ExpenseListSection
          title="Fixed Monthly Expenses"
          description="Rent, utilities, insurance, commute passes, and fixed bills."
          bucket="fixed"
          defaultCategory="Essentials"
          defaultRecurring={true}
          namePlaceholder="e.g. Rent, Electricity, Insurance"
          items={fixedExpenses}
          currency={profile.currency}
          onAdd={addExpense}
          onUpdate={updateExpense}
          onToggle={toggleExpense}
          onDelete={deleteExpense}
        />

        <ExpenseListSection
          title="Variable Monthly Expenses"
          description="Food, transport, shopping, academics, and flexible spending."
          bucket="variable"
          defaultCategory="Lifestyle"
          defaultRecurring={true}
          namePlaceholder="e.g. Food, Shopping, Transport"
          items={variableExpenses}
          currency={profile.currency}
          showRecurringNote={true}
          onAdd={addExpense}
          onUpdate={updateExpense}
          onToggle={toggleExpense}
          onDelete={deleteExpense}
        />
      </div>

      {/* Subscriptions & Loans */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <ExpenseListSection
          title="Subscriptions"
          description="Recurring digital tools, streaming, memberships, and cloud plans."
          bucket="subscription"
          defaultCategory="Subscriptions"
          defaultRecurring={true}
          namePlaceholder="e.g. Netflix, Spotify, Cloud Storage"
          items={subscriptions}
          currency={profile.currency}
          onAdd={addExpense}
          onUpdate={updateExpense}
          onToggle={toggleExpense}
          onDelete={deleteExpense}
        />

        <LoansSection
          loans={loans}
          totalLoanEmi={totalLoanEmi}
          currency={profile.currency}
          onAdd={addLoan}
          onUpdate={updateLoan}
          onToggle={toggleLoan}
          onDelete={deleteLoan}
        />
      </div>
    </div>
  );
}
