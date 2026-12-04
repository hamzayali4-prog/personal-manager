import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Target, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspaceData } from '../context/WorkspaceDataContext';
import {
  BLUEPRINT_LIMITS,
  formatCurrency,
  formatDisplayDate,
  getKarachiDateString,
  getKarachiMonthKey,
} from '../lib/format';
import type { SavingsGoal } from '../types/domain';

export const BudgetsGoalsView: React.FC = () => {
  const { profile } = useAuth();
  const {
    accounts,
    categories,
    transactions,
    budgets,
    goals,
    saveBudget,
    deleteBudget,
    createGoal,
    contributeGoal,
    deleteGoal,
  } = useWorkspaceData();

  const currency = profile?.currency || 'PKR';
  const [selectedMonth, setSelectedMonth] = useState(getKarachiMonthKey());
  const [budgetCatId, setBudgetCatId] = useState('');
  const [budgetLimit, setBudgetLimit] = useState('');
  const [budgetAlertPct, setBudgetAlertPct] = useState('80');
  const [budgetBusy, setBudgetBusy] = useState(false);

  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('0');
  const [goalDate, setGoalDate] = useState(getKarachiDateString());
  const [goalAccountId, setGoalAccountId] = useState('');
  const [goalBusy, setGoalBusy] = useState(false);

  const [contribMap, setContribMap] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const expenseCategories = categories.filter((c) => c.type === 'expense');

  const monthBudgets = useMemo(() => {
    return budgets
      .filter((b) => b.monthKey === selectedMonth)
      .map((b) => {
        const spent = transactions
          .filter(
            (t) =>
              t.type === 'expense' &&
              t.date.startsWith(selectedMonth) &&
              t.categoryId === b.categoryId
          )
          .reduce((sum, t) => sum + t.amount, 0);
        const pct = b.monthlyLimit > 0 ? Math.round((spent / b.monthlyLimit) * 100) : 0;
        const status: 'healthy' | 'warning' | 'exceeded' =
          pct >= 100 ? 'exceeded' : pct >= b.alertThresholdPct ? 'warning' : 'healthy';
        return { ...b, spent, pct, status };
      });
  }, [budgets, transactions, selectedMonth]);

  const handleBudgetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const cat = expenseCategories.find((c) => c.id === budgetCatId) || expenseCategories[0];
    if (!cat) {
      setFeedback('Create an expense category first in Transactions.');
      return;
    }
    const limitNum = Number(budgetLimit);
    const alertNum = Number(budgetAlertPct);
    if (!Number.isFinite(limitNum) || limitNum <= 0) return;

    const existing = budgets.find(
      (b) => b.monthKey === selectedMonth && b.categoryId === cat.id
    );

    setBudgetBusy(true);
    try {
      await saveBudget({
        id: existing?.id,
        categoryId: cat.id,
        categoryName: cat.name,
        monthlyLimit: limitNum,
        alertThresholdPct: Math.min(100, Math.max(1, alertNum || 80)),
        monthKey: selectedMonth,
      });
      setBudgetLimit('');
    } finally {
      setBudgetBusy(false);
    }
  };

  const handleGoalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const targetNum = Number(goalTarget);
    const currentNum = Number(goalCurrent || 0);
    if (!goalTitle.trim() || !Number.isFinite(targetNum) || targetNum <= 0) return;

    setGoalBusy(true);
    try {
      await createGoal({
        title: goalTitle,
        targetAmount: targetNum,
        currentAmount: Math.max(0, currentNum),
        targetDate: goalDate,
        linkedAccountId: goalAccountId,
      });
      setGoalTitle('');
      setGoalTarget('');
      setGoalCurrent('0');
    } finally {
      setGoalBusy(false);
    }
  };

  const handleContribute = async (goal: SavingsGoal) => {
    const val = Number(contribMap[goal.id] || 0);
    if (!Number.isFinite(val) || val <= 0) return;
    await contributeGoal(goal, val);
    setContribMap((prev) => ({ ...prev, [goal.id]: '' }));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Budgets &amp; Savings Goals
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Enforce monthly spending limits with alerts and track long-term savings milestones
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <span>Budget Month</span>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#0c172b] font-mono text-sm text-slate-900 dark:text-white"
          />
        </label>
      </div>

      {feedback && (
        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
          {feedback}
        </div>
      )}

      {/* Section 1: Budgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleBudgetSubmit}
          className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-4 h-fit"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Set Category Budget
          </h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Expense Category
            </label>
            <select
              value={budgetCatId || expenseCategories[0]?.id || ''}
              onChange={(e) => setBudgetCatId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
            >
              {expenseCategories.length === 0 && <option value="">No expense categories</option>}
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Monthly Limit ({currency})
              </label>
              <input
                type="number"
                required
                min="1"
                value={budgetLimit}
                onChange={(e) => setBudgetLimit(e.target.value)}
                placeholder="30000"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Alert At (%)
              </label>
              <input
                type="number"
                required
                min="1"
                max="100"
                value={budgetAlertPct}
                onChange={(e) => setBudgetAlertPct(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={budgetBusy || expenseCategories.length === 0}
            className="w-full py-2.5 px-4 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Save Monthly Budget
          </button>
        </form>

        <div className="lg:col-span-2 p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Active Budgets for {selectedMonth}
          </h2>
          {monthBudgets.length === 0 ? (
            <p className="py-10 text-sm text-slate-500 dark:text-slate-400 text-center">
              No budgets configured for {selectedMonth}. Set a category limit on the left.
            </p>
          ) : (
            <div className="space-y-5">
              {monthBudgets.map((b) => (
                <div
                  key={b.id}
                  className="pb-4 border-b last:border-b-0 border-slate-100 dark:border-[#1e3256]"
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {b.categoryName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {formatCurrency(b.spent, currency)} spent of {formatCurrency(b.monthlyLimit, currency)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          b.status === 'exceeded'
                            ? 'text-red-700 dark:text-red-400'
                            : b.status === 'warning'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {b.status === 'healthy' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        )}
                        {b.status === 'exceeded'
                          ? `Exceeded (${b.pct}%)`
                          : b.status === 'warning'
                            ? `Approaching Limit (${b.pct}%)`
                            : `On Track (${b.pct}%)`}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteBudget(b.id)}
                        aria-label={`Delete ${b.categoryName} budget`}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-[#12213d] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        b.status === 'exceeded'
                          ? 'bg-red-600'
                          : b.status === 'warning'
                            ? 'bg-amber-500'
                            : 'bg-emerald-600'
                      }`}
                      style={{ width: `${Math.min(100, b.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Section 2: Savings Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleGoalSubmit}
          className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-4 h-fit"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Create Savings Goal
          </h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Goal Title
            </label>
            <input
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.goalTitle}
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="e.g. Emergency Reserve Fund"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target ({currency})
              </label>
              <input
                type="number"
                required
                min="1"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="500000"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Saved So Far
              </label>
              <input
                type="number"
                min="0"
                value={goalCurrent}
                onChange={(e) => setGoalCurrent(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target Date
              </label>
              <input
                type="date"
                required
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Linked Account
              </label>
              <select
                value={goalAccountId}
                onChange={(e) => setGoalAccountId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              >
                <option value="">None</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={goalBusy}
            className="w-full py-2.5 px-4 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            <Target className="w-4 h-4" />
            Add Savings Goal
          </button>
        </form>

        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
          {goals.length === 0 ? (
            <div className="sm:col-span-2 p-10 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] text-center text-sm text-slate-500 dark:text-slate-400">
              No savings goals yet. Create a milestone to start tracking progress.
            </div>
          ) : (
            goals.map((g) => {
              const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
              const isCompleted = g.status === 'completed';
              return (
                <div
                  key={g.id}
                  className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{g.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Target: {formatDisplayDate(g.targetDate)} ·{' '}
                          <span
                            className={
                              isCompleted
                                ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                : ''
                            }
                          >
                            {isCompleted ? 'Completed' : 'Active'}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteGoal(g.id)}
                        aria-label={`Delete ${g.title}`}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {formatCurrency(g.currentAmount, currency)}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {pct}% of {formatCurrency(g.targetAmount, currency)}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 dark:bg-[#12213d] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isCompleted ? 'bg-emerald-600' : 'bg-[#C9972C]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {!isCompleted && (
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-[#1e3256]">
                      <input
                        type="number"
                        min="1"
                        placeholder={`Add ${currency}`}
                        value={contribMap[g.id] || ''}
                        onChange={(e) =>
                          setContribMap((prev) => ({ ...prev, [g.id]: e.target.value }))
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-xs font-mono text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleContribute(g)}
                        className="px-3 py-1.5 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-xs font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
                      >
                        + Deposit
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
