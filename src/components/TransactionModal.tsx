import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspaceData } from '../context/WorkspaceDataContext';
import { BLUEPRINT_LIMITS, getKarachiDateString } from '../lib/format';
import type { TransactionRecord, TransactionType } from '../types/domain';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  editingTx?: TransactionRecord | null;
  defaultType?: TransactionType;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  onClose,
  editingTx,
  defaultType = 'expense',
}) => {
  const { profile } = useAuth();
  const { accounts, categories, createTransaction, updateTransaction } = useWorkspaceData();
  const currency = profile?.currency || 'PKR';

  const [type, setType] = useState<TransactionType>(defaultType);
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getKarachiDateString());
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeAccounts = accounts.filter((a) => !a.isArchived);
  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTx) {
      setType(editingTx.type);
      setAccountId(editingTx.accountId);
      setCategoryId(editingTx.categoryId);
      setTitle(editingTx.title);
      setAmount(String(editingTx.amount));
      setDate(editingTx.date);
      setPaymentMethod(editingTx.paymentMethod);
      setNotes(editingTx.notes || '');
    } else {
      setType(defaultType);
      setAccountId(activeAccounts[0]?.id || '');
      const firstCat = categories.find((c) => c.type === defaultType);
      setCategoryId(firstCat?.id || '');
      setTitle('');
      setAmount('');
      setDate(getKarachiDateString());
      setPaymentMethod(
        activeAccounts[0]?.type === 'cash'
          ? 'Cash'
          : activeAccounts[0]?.type === 'easypaisa'
            ? 'Easypaisa'
            : activeAccounts[0]?.type === 'jazzcash'
              ? 'JazzCash'
              : 'Bank Transfer'
      );
      setNotes('');
    }
  }, [open, editingTx, defaultType]);

  useEffect(() => {
    if (!open) return;
    if (!filteredCategories.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCategories[0]?.id || '');
    }
  }, [type, categories, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numAmount = Number(amount);
    if (!accountId) {
      setError('Please create or select an account first.');
      return;
    }
    if (!categoryId) {
      setError('Please create or select a category first.');
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a title or description.');
      return;
    }

    const cat = categories.find((c) => c.id === categoryId);
    setSubmitting(true);
    try {
      const payload = {
        accountId,
        categoryId,
        categoryName: cat?.name || 'General',
        type,
        amount: Number(numAmount.toFixed(2)),
        title: title.trim(),
        notes: notes.trim(),
        date,
        paymentMethod: paymentMethod.trim() || 'Bank Transfer',
      };

      if (editingTx) {
        await updateTransaction(editingTx, payload);
      } else {
        await createTransaction(payload);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-[#1e3256]">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {editingTx ? 'Edit Transaction' : 'Record Transaction'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#12213d] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Type Segmented Toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#071122]">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                type === 'expense'
                  ? 'bg-white dark:bg-[#12213d] text-red-600 dark:text-red-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Expense (Outflow)
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                type === 'income'
                  ? 'bg-white dark:bg-[#12213d] text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Income (Inflow)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Title
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.txTitle}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Monthly Grocery"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Amount ({currency})
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Account
              </label>
              <select
                required
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              >
                {activeAccounts.length === 0 && <option value="">No active accounts</option>}
                {activeAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              >
                {filteredCategories.length === 0 && <option value="">No categories for {type}</option>}
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Date (Asia/Karachi)
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Easypaisa">Easypaisa</option>
                <option value="JazzCash">JazzCash</option>
                <option value="Debit Card">Debit Card</option>
                <option value="IBFT">IBFT / Raast</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              maxLength={BLUEPRINT_LIMITS.txNotes}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Reference number, invoice details, or memo..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || activeAccounts.length === 0 || filteredCategories.length === 0}
              className="px-5 py-2 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : editingTx ? 'Save Changes' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
