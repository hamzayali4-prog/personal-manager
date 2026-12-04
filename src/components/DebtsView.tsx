import React, { useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspaceData } from '../context/WorkspaceDataContext';
import {
  BLUEPRINT_LIMITS,
  formatCurrency,
  formatDisplayDate,
  getKarachiDateString,
} from '../lib/format';
import type { DebtDirection, DebtRecord } from '../types/domain';

export const DebtsView: React.FC = () => {
  const { profile } = useAuth();
  const { debts, createDebt, recordDebtPayment, deleteDebt } = useWorkspaceData();

  const currency = profile?.currency || 'PKR';
  const [personName, setPersonName] = useState('');
  const [direction, setDirection] = useState<DebtDirection>('lent');
  const [principal, setPrincipal] = useState('');
  const [paid, setPaid] = useState('0');
  const [dueDate, setDueDate] = useState(getKarachiDateString());
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [paymentInputs, setPaymentInputs] = useState<Record<string, string>>({});

  const totalLentRemaining = debts
    .filter((d) => d.direction === 'lent')
    .reduce((s, d) => s + Math.max(0, d.principalAmount - d.paidAmount), 0);

  const totalBorrowedRemaining = debts
    .filter((d) => d.direction === 'borrowed')
    .reduce((s, d) => s + Math.max(0, d.principalAmount - d.paidAmount), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pNum = Number(principal);
    const paidNum = Math.min(pNum, Math.max(0, Number(paid || 0)));
    if (!personName.trim() || !Number.isFinite(pNum) || pNum <= 0) return;

    setBusy(true);
    try {
      await createDebt({
        personName,
        direction,
        principalAmount: pNum,
        paidAmount: paidNum,
        dueDate,
        notes,
      });
      setPersonName('');
      setPrincipal('');
      setPaid('0');
      setNotes('');
    } finally {
      setBusy(false);
    }
  };

  const handlePayment = async (debt: DebtRecord) => {
    const val = Number(paymentInputs[debt.id] || 0);
    if (!Number.isFinite(val) || val <= 0) return;
    await recordDebtPayment(debt, val);
    setPaymentInputs((prev) => ({ ...prev, [debt.id]: '' }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          Debts &amp; Loans Ledger
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Track money lent to others (receivables) and money borrowed (payables)
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            Receivable (Owed To You)
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatCurrency(totalLentRemaining, currency)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            Payable (You Owe)
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-red-700 dark:text-red-400">
            {formatCurrency(totalBorrowedRemaining, currency)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            Net Debt Position
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(totalLentRemaining - totalBorrowedRemaining, currency)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSubmit}
          className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-4 h-fit"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Record Debt or Loan
          </h2>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071122]">
            <button
              type="button"
              onClick={() => setDirection('lent')}
              className={`py-2 text-xs font-semibold rounded-md cursor-pointer ${
                direction === 'lent'
                  ? 'bg-white dark:bg-[#12213d] text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Money Lent
            </button>
            <button
              type="button"
              onClick={() => setDirection('borrowed')}
              className={`py-2 text-xs font-semibold rounded-md cursor-pointer ${
                direction === 'borrowed'
                  ? 'bg-white dark:bg-[#12213d] text-red-700 dark:text-red-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Money Borrowed
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Counterparty / Person Name
            </label>
            <input
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.personName}
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="e.g. Tariq Mahmood"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Principal ({currency})
              </label>
              <input
                type="number"
                required
                min="1"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                placeholder="25000"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Already Paid
              </label>
              <input
                type="number"
                min="0"
                value={paid}
                onChange={(e) => setPaid(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Due Date
            </label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              maxLength={BLUEPRINT_LIMITS.debtNotes}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Terms or reminder..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Save Entry
          </button>
        </form>

        <div className="lg:col-span-2 space-y-4">
          {debts.length === 0 ? (
            <div className="p-10 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] text-center text-sm text-slate-500 dark:text-slate-400">
              No active receivables or payables recorded.
            </div>
          ) : (
            debts.map((d) => {
              const remaining = Math.max(0, d.principalAmount - d.paidAmount);
              const pct = Math.min(100, Math.round((d.paidAmount / d.principalAmount) * 100));
              const isSettled = d.status === 'settled';
              return (
                <div
                  key={d.id}
                  className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-bold text-slate-900 dark:text-white">
                        {d.personName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {d.direction === 'lent' ? 'Receivable (Lent)' : 'Payable (Borrowed)'} · Due{' '}
                        {formatDisplayDate(d.dueDate)} ·{' '}
                        <span
                          className={
                            isSettled
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : d.status === 'partial'
                                ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                : ''
                          }
                        >
                          {d.status === 'settled'
                            ? 'Settled'
                            : d.status === 'partial'
                              ? 'Partially Paid'
                              : 'Open'}
                        </span>
                      </p>
                      {d.notes && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{d.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right font-mono tabular-nums">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrency(remaining, currency)} left
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          of {formatCurrency(d.principalAmount, currency)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteDebt(d.id)}
                        aria-label={`Delete debt for ${d.personName}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="h-2 rounded-full bg-slate-100 dark:bg-[#12213d] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isSettled ? 'bg-emerald-600' : 'bg-[#C9972C]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {isSettled ? (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Balance fully settled</span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="number"
                        min="1"
                        max={remaining}
                        placeholder={`Payment (${currency})`}
                        value={paymentInputs[d.id] || ''}
                        onChange={(e) =>
                          setPaymentInputs((prev) => ({ ...prev, [d.id]: e.target.value }))
                        }
                        className="w-44 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-xs font-mono text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handlePayment(d)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-xs font-semibold hover:opacity-90 cursor-pointer"
                      >
                        Record Payment
                      </button>
                      <button
                        type="button"
                        onClick={() => recordDebtPayment(d, remaining)}
                        className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1e3256] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
                      >
                        Settle Full Balance
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
