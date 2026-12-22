import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { formatCurrency } from '../../engine/financeMath';
import type {
  CurrencyCode,
  ExpenseBucket,
  ExpenseCategory,
  ExpenseItem,
} from '../../types/finance';

interface ExpenseListSectionProps {
  title: string;
  description: string;
  bucket: ExpenseBucket;
  defaultCategory: ExpenseCategory;
  defaultRecurring: boolean;
  namePlaceholder: string;
  items: ExpenseItem[];
  currency: CurrencyCode;
  showRecurringNote?: boolean;
  onAdd: (item: Omit<ExpenseItem, 'id'>) => void;
  onUpdate: (id: string, patch: Partial<Omit<ExpenseItem, 'id'>>) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ExpenseListSection({
  title,
  description,
  bucket,
  defaultCategory,
  defaultRecurring,
  namePlaceholder,
  items,
  currency,
  showRecurringNote = false,
  onAdd,
  onUpdate,
  onToggle,
  onDelete,
}: ExpenseListSectionProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');

  const subtotal = items
    .filter((i) => i.active)
    .reduce((sum, i) => sum + (i.isRecurring ? i.amount : i.amount * 0.45), 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!name.trim()) {
      setError('Enter a name for this entry.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }
    setError(null);
    soundEngine.playUiClick();
    onAdd({
      title: name.trim(),
      amount: numeric,
      category: defaultCategory,
      isRecurring: defaultRecurring,
      date: new Date().toISOString().slice(0, 10),
      active: true,
      expenseType: bucket,
    });
    setName('');
    setAmount('');
  };

  const startEdit = (item: ExpenseItem) => {
    setEditingId(item.id);
    setEditName(item.title);
    setEditAmount(String(item.amount));
  };

  const commitEdit = () => {
    if (!editingId) return;
    const numeric = Number(editAmount);
    if (!editName.trim() || !Number.isFinite(numeric) || numeric <= 0) return;
    soundEngine.playUiClick();
    onUpdate(editingId, { title: editName.trim(), amount: numeric });
    setEditingId(null);
  };

  return (
    <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-semibold text-white">{title}</h3>
          <p className="text-xs text-slate-400">{description}</p>
        </div>
        <span className="font-mono-tabular text-sm font-semibold text-slate-100">
          {formatCurrency(Math.round(subtotal), currency)}/mo
        </span>
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={namePlaceholder}
          className="sm:col-span-6 px-3 py-2 text-xs rounded-lg bg-[#090E1A] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
        />
        <input
          type="number"
          min="1"
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={currency === 'INR' ? '₹ Monthly Cost' : '$ Monthly Cost'}
          className="sm:col-span-4 px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
        />
        <button
          type="submit"
          className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </form>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      {items.length === 0 ? (
        <div className="p-4 text-center text-xs text-slate-400 border border-dashed border-white/10 rounded-lg">
          No entries yet. Add one above to include it in your calculations.
        </div>
      ) : (
        <div className="divide-y divide-white/8 border-t border-white/8">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className={`py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 transition-opacity ${
                  item.active ? 'opacity-100' : 'opacity-45'
                }`}
              >
                {isEditing ? (
                  <>
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="px-2.5 py-1.5 text-xs rounded-lg bg-[#090E1A] border border-emerald-400/50 text-white focus:outline-none"
                      />
                      <input
                        type="number"
                        min="1"
                        step="any"
                        value={editAmount}
                        onChange={(e) => setEditAmount(e.target.value)}
                        className="px-2.5 py-1.5 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-emerald-400/50 text-white focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={commitEdit}
                        aria-label="Save edit"
                        className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel edit"
                        className="p-1.5 rounded-lg bg-white/6 text-slate-300 hover:bg-white/12 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={item.active}
                        onChange={() => onToggle(item.id)}
                        aria-label={`Include ${item.title}`}
                        className="accent-emerald-400 w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-100 truncate">
                          {item.title}
                        </div>
                        {showRecurringNote && !item.isRecurring && (
                          <div className="text-[10px] text-slate-500">
                            One-time avg (45% weighted monthly)
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono-tabular text-xs font-semibold text-white mr-1">
                        {formatCurrency(item.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        aria-label={`Edit ${item.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onDelete(item.id);
                        }}
                        aria-label={`Delete ${item.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
