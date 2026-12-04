import React, { useState } from 'react';
import { ArrowLeftRight, Landmark, Pencil, Plus, Smartphone, Trash2, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspaceData } from '../context/WorkspaceDataContext';
import {
  BLUEPRINT_LIMITS,
  formatCurrency,
  formatDisplayDate,
  getKarachiDateString,
} from '../lib/format';
import type { AccountType, FinancialAccount } from '../types/domain';

export const AccountsTransfersView: React.FC = () => {
  const { profile } = useAuth();
  const {
    accounts,
    transfers,
    createAccount,
    updateAccount,
    deleteAccount,
    createTransfer,
    deleteTransfer,
  } = useWorkspaceData();

  const currency = profile?.currency || 'PKR';

  // Account Form state
  const [editingAcc, setEditingAcc] = useState<FinancialAccount | null>(null);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<AccountType>('bank');
  const [accInstitution, setAccInstitution] = useState('');
  const [accLast4, setAccLast4] = useState('');
  const [accBalance, setAccBalance] = useState('');
  const [accBusy, setAccBusy] = useState(false);

  // Transfer Form state
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [trAmount, setTrAmount] = useState('');
  const [trFee, setTrFee] = useState('0');
  const [trDate, setTrDate] = useState(getKarachiDateString());
  const [trNote, setTrNote] = useState('');
  const [trBusy, setTrBusy] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const activeAccounts = accounts.filter((a) => !a.isArchived);

  const startEdit = (acc: FinancialAccount) => {
    setEditingAcc(acc);
    setAccName(acc.name);
    setAccType(acc.type);
    setAccInstitution(acc.institution || '');
    setAccLast4(acc.accountNumberLast4 || '');
    setAccBalance(String(acc.balance));
  };

  const resetAccountForm = () => {
    setEditingAcc(null);
    setAccName('');
    setAccType('bank');
    setAccInstitution('');
    setAccLast4('');
    setAccBalance('');
  };

  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setAccBusy(true);
    try {
      const bal = Number(accBalance || 0);
      if (!Number.isFinite(bal)) throw new Error('Invalid opening balance.');
      if (editingAcc) {
        await updateAccount(editingAcc.id, {
          name: accName,
          type: accType,
          institution: accInstitution,
          accountNumberLast4: accLast4,
          balance: bal,
          isArchived: editingAcc.isArchived,
        });
        setFeedback({ type: 'success', text: 'Account updated.' });
      } else {
        await createAccount({
          name: accName,
          type: accType,
          institution: accInstitution,
          accountNumberLast4: accLast4,
          balance: bal,
          currency,
        });
        setFeedback({ type: 'success', text: 'Account created.' });
      }
      resetAccountForm();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Operation failed.' });
    } finally {
      setAccBusy(false);
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const amountNum = Number(trAmount);
    const feeNum = Number(trFee || 0);
    if (!fromId || !toId) {
      setFeedback({ type: 'error', text: 'Select both source and destination accounts.' });
      return;
    }
    if (fromId === toId) {
      setFeedback({ type: 'error', text: 'Source and destination accounts cannot be the same.' });
      return;
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setFeedback({ type: 'error', text: 'Transfer amount must be positive.' });
      return;
    }
    if (!Number.isFinite(feeNum) || feeNum < 0) {
      setFeedback({ type: 'error', text: 'Fee cannot be negative.' });
      return;
    }

    setTrBusy(true);
    try {
      await createTransfer({
        fromAccountId: fromId,
        toAccountId: toId,
        amount: amountNum,
        fee: feeNum,
        note: trNote,
        date: trDate,
      });
      setTrAmount('');
      setTrFee('0');
      setTrNote('');
      setFeedback({ type: 'success', text: 'Funds transferred and balances updated.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Transfer failed.' });
    } finally {
      setTrBusy(false);
    }
  };

  const typeLabel: Record<AccountType, string> = {
    cash: 'Cash Wallet',
    bank: 'Bank Account',
    easypaisa: 'Easypaisa',
    jazzcash: 'JazzCash',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          Accounts &amp; Transfers
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Manage Cash, Bank, Easypaisa, and JazzCash accounts and move funds atomically
        </p>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-lg border text-xs ${
            feedback.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Accounts Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {accounts.map((acc) => {
          const Icon =
            acc.type === 'bank'
              ? Landmark
              : acc.type === 'easypaisa' || acc.type === 'jazzcash'
                ? Smartphone
                : Wallet;
          return (
            <div
              key={acc.id}
              className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-[#12213d] text-[#0B1D3A] dark:text-[#E0B44A] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(acc)}
                      aria-label={`Edit ${acc.name}`}
                      className="p-1.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAccount(acc.id)}
                      aria-label={`Delete ${acc.name}`}
                      className="p-1.5 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{acc.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {typeLabel[acc.type]} · {acc.institution || 'Personal'}{' '}
                  {acc.accountNumberLast4 ? `· •••• ${acc.accountNumberLast4}` : ''}
                </p>
              </div>
              <p className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-4">
                {formatCurrency(acc.balance, acc.currency || currency)}
              </p>
            </div>
          );
        })}
      </div>

      {/* Forms: Add/Edit Account + Account-to-Account Transfer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleAccountSubmit}
          className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {editingAcc ? 'Edit Account' : 'Add Financial Account'}
            </h2>
            {editingAcc && (
              <button
                type="button"
                onClick={resetAccountForm}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Account Name
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.accountName}
                value={accName}
                onChange={(e) => setAccName(e.target.value)}
                placeholder="e.g. Meezan Savings"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Account Type
              </label>
              <select
                value={accType}
                onChange={(e) => setAccType(e.target.value as AccountType)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              >
                <option value="cash">Cash</option>
                <option value="bank">Bank</option>
                <option value="easypaisa">Easypaisa</option>
                <option value="jazzcash">JazzCash</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Institution
              </label>
              <input
                type="text"
                maxLength={80}
                value={accInstitution}
                onChange={(e) => setAccInstitution(e.target.value)}
                placeholder="HBL / Telenor"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Last 4 Digits
              </label>
              <input
                type="text"
                maxLength={16}
                value={accLast4}
                onChange={(e) => setAccLast4(e.target.value)}
                placeholder="4821"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Balance ({currency})
              </label>
              <input
                type="number"
                required
                step="0.01"
                value={accBalance}
                onChange={(e) => setAccBalance(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={accBusy}
            className="px-4 py-2 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {accBusy ? 'Saving...' : editingAcc ? 'Update Account' : 'Create Account'}
          </button>
        </form>

        {/* Transfer Form */}
        <form
          onSubmit={handleTransferSubmit}
          className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-4"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Account-to-Account Transfer
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                From Account
              </label>
              <select
                required
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              >
                <option value="">Select source...</option>
                {activeAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatCurrency(a.balance, currency)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                To Account
              </label>
              <select
                required
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              >
                <option value="">Select destination...</option>
                {activeAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatCurrency(a.balance, currency)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Amount ({currency})
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={trAmount}
                onChange={(e) => setTrAmount(e.target.value)}
                placeholder="5000"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Fee ({currency})
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={trFee}
                onChange={(e) => setTrFee(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={trDate}
                onChange={(e) => setTrDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Transfer Note
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.transferNote}
              value={trNote}
              onChange={(e) => setTrNote(e.target.value)}
              placeholder="e.g. Monthly wallet top-up"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={trBusy || activeAccounts.length < 2}
            className="px-4 py-2 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            <ArrowLeftRight className="w-4 h-4" />
            {trBusy ? 'Transferring...' : 'Execute Transfer'}
          </button>
        </form>
      </div>

      {/* Transfer History Table */}
      <div className="rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#1e3256]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Transfer History
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1e3256] text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">From</th>
                <th className="py-3 px-4">To</th>
                <th className="py-3 px-4">Note</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Fee</th>
                <th className="py-3 px-4 text-right">Reverse</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1e3256] text-sm">
              {transfers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No transfers recorded yet.
                  </td>
                </tr>
              ) : (
                transfers.map((tr) => (
                  <tr key={tr.id} className="hover:bg-slate-50/70 dark:hover:bg-[#12213d]/60">
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {formatDisplayDate(tr.date)}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                      {tr.fromAccountName}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                      {tr.toAccountName}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">
                      {tr.note || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(tr.amount, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {formatCurrency(tr.fee, currency)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => deleteTransfer(tr)}
                        aria-label="Reverse and delete transfer"
                        className="p-1.5 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
