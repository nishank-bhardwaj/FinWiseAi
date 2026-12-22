import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { formatCurrency } from '../../engine/financeMath';
import type { CurrencyCode, IncomeSource } from '../../types/finance';

interface IncomeSourcesSectionProps {
  incomeSources: IncomeSource[];
  currency: CurrencyCode;
  onAdd: (source: Omit<IncomeSource, 'id'>) => void;
  onUpdate: (id: string, patch: Partial<Omit<IncomeSource, 'id'>>) => void;
  onDelete: (id: string) => void;
}

export function IncomeSourcesSection({
  incomeSources,
  currency,
  onAdd,
  onUpdate,
  onDelete,
}: IncomeSourcesSectionProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');

  const total = incomeSources.reduce((s, i) => s + i.amount, 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!name.trim()) {
      setError('Enter an income source name.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric < 0) {
      setError('Enter a valid non-negative amount.');
      return;
    }
    setError(null);
    soundEngine.playUiClick();
    onAdd({ name: name.trim(), amount: numeric });
    setName('');
    setAmount('');
  };

  const startEdit = (src: IncomeSource) => {
    setEditingId(src.id);
    setEditName(src.name);
    setEditAmount(String(src.amount));
  };

  const commitEdit = () => {
    if (!editingId) return;
    const numeric = Number(editAmount);
    if (!editName.trim() || !Number.isFinite(numeric) || numeric < 0) return;
    soundEngine.playUiClick();
    onUpdate(editingId, { name: editName.trim(), amount: numeric });
    setEditingId(null);
  };

  return (
    <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-semibold text-white">Monthly Income Sources</h3>
          <p className="text-xs text-slate-400">
            Add salary, stipends, freelance, or allowances.
          </p>
        </div>
        <span className="font-mono-tabular text-sm font-semibold text-emerald-400">
          {formatCurrency(total, currency)}/mo
        </span>
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Salary, Freelance, Dividend"
          className="sm:col-span-6 px-3 py-2 text-xs rounded-lg bg-[#090E1A] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
        />
        <input
          type="number"
          min="0"
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={currency === 'INR' ? '₹ Monthly Amount' : '$ Monthly Amount'}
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

      {incomeSources.length === 0 ? (
        <div className="p-4 text-center text-xs text-slate-400 border border-dashed border-white/10 rounded-lg">
          No income sources added yet. Add your first monthly income source above.
        </div>
      ) : (
        <div className="divide-y divide-white/8 border-t border-white/8">
          {incomeSources.map((src) => {
            const isEditing = editingId === src.id;
            return (
              <div
                key={src.id}
                className="py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5"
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
                        min="0"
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
                        aria-label="Save income edit"
                        className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel income edit"
                        className="p-1.5 rounded-lg bg-white/6 text-slate-300 hover:bg-white/12 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-slate-100 truncate">{src.name}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-tabular text-xs font-semibold text-white">
                        {formatCurrency(src.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEdit(src)}
                        aria-label={`Edit ${src.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onDelete(src.id);
                        }}
                        aria-label={`Delete ${src.name}`}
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
