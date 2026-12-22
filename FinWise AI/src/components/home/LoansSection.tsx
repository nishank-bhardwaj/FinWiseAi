import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { calculateMonthlyEmi, formatCurrency } from '../../engine/financeMath';
import type { CurrencyCode, LoanItem } from '../../types/finance';

interface LoansSectionProps {
  loans: LoanItem[];
  totalLoanEmi: number;
  currency: CurrencyCode;
  onAdd: (loan: Omit<LoanItem, 'id'>) => void;
  onUpdate: (id: string, patch: Partial<Omit<LoanItem, 'id'>>) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export function LoansSection({
  loans,
  totalLoanEmi,
  currency,
  onAdd,
  onUpdate,
  onToggle,
  onDelete,
}: LoansSectionProps) {
  const [name, setName] = useState('');
  const [principal, setPrincipal] = useState('');
  const [rate, setRate] = useState('');
  const [tenure, setTenure] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrincipal, setEditPrincipal] = useState('');
  const [editRate, setEditRate] = useState('');
  const [editTenure, setEditTenure] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(principal);
    const r = Number(rate || '0');
    const t = Number(tenure);

    if (!name.trim()) {
      setError('Enter a loan or EMI name.');
      return;
    }
    if (!Number.isFinite(p) || p <= 0) {
      setError('Principal must be greater than 0.');
      return;
    }
    if (!Number.isFinite(r) || r < 0 || r > 60) {
      setError('Interest rate must be between 0% and 60%.');
      return;
    }
    if (!Number.isFinite(t) || t < 1 || t > 480) {
      setError('Tenure must be between 1 and 480 months.');
      return;
    }

    setError(null);
    soundEngine.playUiClick();
    onAdd({
      name: name.trim(),
      principal: p,
      annualInterestRate: r,
      tenureMonths: Math.round(t),
      active: true,
    });
    setName('');
    setPrincipal('');
    setRate('');
    setTenure('');
  };

  const startEdit = (loan: LoanItem) => {
    setEditingId(loan.id);
    setEditName(loan.name);
    setEditPrincipal(String(loan.principal));
    setEditRate(String(loan.annualInterestRate));
    setEditTenure(String(loan.tenureMonths));
  };

  const commitEdit = () => {
    if (!editingId) return;
    const p = Number(editPrincipal);
    const r = Number(editRate || '0');
    const t = Number(editTenure);
    if (!editName.trim() || !Number.isFinite(p) || p <= 0 || !Number.isFinite(t) || t < 1) {
      return;
    }
    soundEngine.playUiClick();
    onUpdate(editingId, {
      name: editName.trim(),
      principal: p,
      annualInterestRate: Math.max(0, Math.min(60, r)),
      tenureMonths: Math.round(Math.min(480, t)),
    });
    setEditingId(null);
  };

  return (
    <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-semibold text-white">Existing Loans & EMIs</h3>
          <p className="text-xs text-slate-400">
            Monthly EMI is automatically calculated and included in your cash flow and 3D model.
          </p>
        </div>
        <span className="font-mono-tabular text-sm font-semibold text-amber-300">
          {formatCurrency(totalLoanEmi, currency)}/mo
        </span>
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Loan name (e.g. Education Loan)"
          className="sm:col-span-4 px-3 py-2 text-xs rounded-lg bg-[#090E1A] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
        />
        <input
          type="number"
          min="1"
          step="any"
          value={principal}
          onChange={(e) => setPrincipal(e.target.value)}
          placeholder={currency === 'INR' ? '₹ Principal' : '$ Principal'}
          className="sm:col-span-3 px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
        />
        <input
          type="number"
          min="0"
          max="60"
          step="0.1"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          placeholder="APR %"
          className="sm:col-span-2 px-3 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
        />
        <input
          type="number"
          min="1"
          max="480"
          value={tenure}
          onChange={(e) => setTenure(e.target.value)}
          placeholder="Months"
          className="sm:col-span-1 px-2.5 py-2 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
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

      {loans.length === 0 ? (
        <div className="p-4 text-center text-xs text-slate-400 border border-dashed border-white/10 rounded-lg">
          No active loans added. Enter principal, interest rate, and tenure above to compute EMI automatically.
        </div>
      ) : (
        <div className="divide-y divide-white/8 border-t border-white/8">
          {loans.map((loan) => {
            const isEditing = editingId === loan.id;
            const monthlyEmi = Math.round(
              calculateMonthlyEmi(loan.principal, loan.annualInterestRate, loan.tenureMonths)
            );
            return (
              <div
                key={loan.id}
                className={`py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 transition-opacity ${
                  loan.active ? 'opacity-100' : 'opacity-45'
                }`}
              >
                {isEditing ? (
                  <>
                    <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="col-span-2 sm:col-span-1 px-2.5 py-1.5 text-xs rounded-lg bg-[#090E1A] border border-emerald-400/50 text-white focus:outline-none"
                      />
                      <input
                        type="number"
                        min="1"
                        step="any"
                        value={editPrincipal}
                        onChange={(e) => setEditPrincipal(e.target.value)}
                        placeholder="Principal"
                        className="px-2.5 py-1.5 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-emerald-400/50 text-white focus:outline-none"
                      />
                      <input
                        type="number"
                        min="0"
                        max="60"
                        step="0.1"
                        value={editRate}
                        onChange={(e) => setEditRate(e.target.value)}
                        placeholder="APR %"
                        className="px-2.5 py-1.5 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-emerald-400/50 text-white focus:outline-none"
                      />
                      <input
                        type="number"
                        min="1"
                        max="480"
                        value={editTenure}
                        onChange={(e) => setEditTenure(e.target.value)}
                        placeholder="Months"
                        className="px-2.5 py-1.5 text-xs font-mono-tabular rounded-lg bg-[#090E1A] border border-emerald-400/50 text-white focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={commitEdit}
                        aria-label="Save loan edit"
                        className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel loan edit"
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
                        checked={loan.active}
                        onChange={() => onToggle(loan.id)}
                        aria-label={`Include ${loan.name} EMI`}
                        className="accent-emerald-400 w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-100 truncate">
                          {loan.name}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono-tabular">
                          {formatCurrency(loan.principal, currency, true)} ·{' '}
                          {loan.annualInterestRate}% APR · {loan.tenureMonths} mo
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono-tabular text-xs font-semibold text-amber-300 mr-1">
                        {formatCurrency(monthlyEmi, currency)}/mo
                      </span>
                      <button
                        type="button"
                        onClick={() => startEdit(loan)}
                        aria-label={`Edit ${loan.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onDelete(loan.id);
                        }}
                        aria-label={`Delete ${loan.name}`}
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
