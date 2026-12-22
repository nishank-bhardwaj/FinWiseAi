import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatCurrency } from '../../engine/financeMath';
import type { CurrencyCode, ExpenseCategory, ExpenseItem, FinancialHealthMetrics } from '../../types/finance';

interface ExpensesPanelProps {
  expenses: ExpenseItem[];
  currency: CurrencyCode;
  metrics: FinancialHealthMetrics;
  onAddExpense: (item: Omit<ExpenseItem, 'id'>) => void;
  onToggleExpense: (id: string) => void;
  onDeleteExpense: (id: string) => void;
}

const CATEGORIES: Array<'All' | ExpenseCategory> = [
  'All',
  'Subscriptions',
  'Essentials',
  'Academics',
  'Lifestyle',
  'EMI',
];

export function ExpensesPanel({
  expenses,
  currency,
  metrics,
  onAddExpense,
  onToggleExpense,
  onDeleteExpense,
}: ExpensesPanelProps) {
  const [filter, setFilter] = useState<'All' | ExpenseCategory>('All');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Subscriptions');
  const [isRecurring, setIsRecurring] = useState(true);

  const filtered = expenses.filter((e) => (filter === 'All' ? true : e.category === filter));
  const subRatio =
    metrics.monthlyIncomeTotal > 0
      ? Math.round((metrics.monthlySubscriptionsTotal / metrics.monthlyIncomeTotal) * 100)
      : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!title.trim() || !Number.isFinite(numeric) || numeric <= 0) return;

    onAddExpense({
      title: title.trim(),
      amount: numeric,
      category,
      isRecurring,
      date: new Date().toISOString().slice(0, 10),
      active: true,
    });
    setTitle('');
    setAmount('');
  };

  return (
    <div className="space-y-5">
      <div className="p-3.5 rounded-xl bg-[#090E1A] border border-white/8 space-y-2">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-medium text-slate-300">Recurring Subscriptions Load</span>
          <span className="font-mono-tabular text-sm font-semibold text-white">
            {formatCurrency(metrics.monthlySubscriptionsTotal, currency)}/mo
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              subRatio > 15 ? 'bg-amber-400' : 'bg-sky-400'
            }`}
            style={{ width: `${Math.min(100, subRatio * 3)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>{subRatio}% of monthly income</span>
          <span>Toggle items below to test 3D cash-flow lift</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5 p-3.5 rounded-xl bg-white/[0.03] border border-white/8">
        <div className="text-xs font-semibold text-slate-200">Log Expense or Subscription</div>
        <div className="grid grid-cols-5 gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Figma Pro or Mess"
            className="col-span-3 px-3 py-2 text-xs rounded-lg bg-[#090E1A] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
          />
          <input
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={currency === 'INR' ? '₹ Amount' : '$ Amount'}
            className="col-span-2 px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="px-2.5 py-1.5 text-xs rounded-lg bg-[#090E1A] border border-white/10 text-slate-200 focus:outline-none focus:border-emerald-400"
          >
            {CATEGORIES.filter((c) => c !== 'All').map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="accent-emerald-400 rounded"
            />
            <span>Monthly</span>
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </form>

      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = filter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-white/10 rounded-xl">
          No entries in {filter}. Log a bill or purchase above to simulate its cash-flow impact.
        </div>
      ) : (
        <div className="divide-y divide-white/8 border-t border-b border-white/8">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`py-2.5 flex items-center justify-between gap-3 transition-opacity ${
                item.active ? 'opacity-100' : 'opacity-45'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <input
                  type="checkbox"
                  checked={item.active}
                  onChange={() => onToggleExpense(item.id)}
                  aria-label={`Include ${item.title} in simulation`}
                  className="accent-emerald-400 w-4 h-4 shrink-0 cursor-pointer"
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-100 truncate">{item.title}</div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.isRecurring ? 'Recurring monthly' : 'One-time avg'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-tabular text-xs font-semibold text-white">
                  {formatCurrency(item.amount, currency)}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteExpense(item.id)}
                  aria-label={`Remove ${item.title}`}
                  className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
