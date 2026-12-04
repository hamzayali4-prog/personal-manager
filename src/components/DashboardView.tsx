import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Database,
  Landmark,
  Plus,
  Smartphone,
  Target,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useWorkspaceData } from '../context/WorkspaceDataContext';
import { formatCurrency, formatDisplayDate, getKarachiMonthKey } from '../lib/format';
import type { AppSection } from '../types/domain';
import { TransactionModal } from './TransactionModal';

interface DashboardViewProps {
  onNavigate: (section: AppSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { profile } = useAuth();
  const {
    accounts,
    transactions,
    budgets,
    goals,
    dataLoading,
    seedingDemo,
    loadDemoData,
  } = useWorkspaceData();

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);
  const currency = profile?.currency || 'PKR';
  const currentMonth = getKarachiMonthKey();

  const activeAccounts = accounts.filter((a) => !a.isArchived);
  const totalBalance = activeAccounts.reduce((sum, a) => sum + a.balance, 0);

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.date.startsWith(currentMonth)),
    [transactions, currentMonth]
  );

  const monthIncome = monthTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const monthExpenses = monthTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalGoalSavings = goals.reduce((sum, g) => sum + g.currentAmount, 0);
  const netCashFlow = monthIncome - monthExpenses;

  // Budget alerts for current month
  const budgetAlerts = useMemo(() => {
    return budgets
      .filter((b) => b.monthKey === currentMonth)
      .map((b) => {
        const spent = monthTransactions
          .filter((t) => t.type === 'expense' && t.categoryId === b.categoryId)
          .reduce((sum, t) => sum + t.amount, 0);
        const pct = b.monthlyLimit > 0 ? Math.round((spent / b.monthlyLimit) * 100) : 0;
        return { ...b, spent, pct };
      })
      .filter((b) => b.pct >= b.alertThresholdPct);
  }, [budgets, monthTransactions, currentMonth]);

  // 6-month trend chart series
  const trendData = useMemo(() => {
    const map = new Map<string, { month: string; income: number; expense: number }>();
    for (const tx of transactions) {
      const m = tx.date.slice(0, 7);
      const entry = map.get(m) || { month: m, income: 0, expense: 0 };
      if (tx.type === 'income') entry.income += tx.amount;
      else entry.expense += tx.amount;
      map.set(m, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  }, [transactions]);

  // Category spend breakdown
  const categoryBreakdown = useMemo(() => {
    const palette = ['#0B1D3A', '#C9972C', '#2563EB', '#0D9488', '#D97706', '#7C3AED'];
    const map = new Map<string, number>();
    for (const tx of monthTransactions) {
      if (tx.type === 'expense') {
        map.set(tx.categoryName, (map.get(tx.categoryName) || 0) + tx.amount);
      }
    }
    return Array.from(map.entries())
      .map(([name, value], idx) => ({ name, value, color: palette[idx % palette.length] }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [monthTransactions]);

  const handleLoadDemo = async () => {
    setSeedError(null);
    try {
      await loadDemoData();
    } catch (err) {
      setSeedError(err instanceof Error ? err.message : 'Unable to seed sample data.');
    }
  };

  if (dataLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-slate-200 dark:bg-[#0c172b]" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 rounded-xl bg-slate-200 dark:bg-[#0c172b]" />
          <div className="h-80 rounded-xl bg-slate-200 dark:bg-[#0c172b]" />
        </div>
      </div>
    );
  }

  const isEmptyWorkspace = accounts.length === 0 && transactions.length === 0;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Financial Overview
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {currentMonth} · {profile?.timezone || 'Asia/Karachi'} · {currency}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isEmptyWorkspace && (
            <button
              type="button"
              disabled={seedingDemo}
              onClick={handleLoadDemo}
              className="px-4 py-2 rounded-lg border border-[#C9972C]/60 bg-[#C9972C]/10 text-[#8A6106] dark:text-[#E0B44A] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#C9972C]/20 cursor-pointer disabled:opacity-50"
            >
              <Database className="w-4 h-4" />
              {seedingDemo ? 'Loading Sample Data...' : 'Load Sample PKR Data'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setTxModalOpen(true)}
            className="px-4 py-2 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Transaction
          </button>
        </div>
      </div>

      {seedError && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {seedError}
        </div>
      )}

      {/* Empty Workspace Onboarding Card */}
      {isEmptyWorkspace && (
        <div className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2">
              Your private ledger is ready
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Start by creating your Cash, Bank, Easypaisa, or JazzCash accounts, or load our sample PKR demonstration dataset to explore charts, budgets, transfers, and vault notes right away.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-[#1e3256] text-sm font-semibold text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
            >
              Create Account
            </button>
            <button
              type="button"
              disabled={seedingDemo}
              onClick={handleLoadDemo}
              className="px-4 py-2.5 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              {seedingDemo ? 'Populating...' : 'Populate Sample Data'}
            </button>
          </div>
        </div>
      )}

      {/* Budget Alert Banner */}
      {budgetAlerts.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                Budget threshold alert ({budgetAlerts.length} {budgetAlerts.length === 1 ? 'category' : 'categories'})
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                {budgetAlerts.map((b) => `${b.categoryName} (${b.pct}% used)`).join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budgets')}
            className="text-xs font-semibold text-amber-900 dark:text-amber-200 underline underline-offset-4 cursor-pointer self-start sm:self-center whitespace-nowrap"
          >
            Review Budgets
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Total Liquid Balance
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(totalBalance, currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            Across {activeAccounts.length} active {activeAccounts.length === 1 ? 'account' : 'accounts'}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            This Month Income
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatCurrency(monthIncome, currency)}
          </p>
          <div className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 mt-2">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Inflow recorded in {currentMonth}</span>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            This Month Expenses
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-red-700 dark:text-red-400">
            {formatCurrency(monthExpenses, currency)}
          </p>
          <div className="flex items-center gap-1 text-xs text-red-700 dark:text-red-400 mt-2">
            <ArrowDownRight className="w-3.5 h-3.5" />
            <span>Outflow recorded in {currentMonth}</span>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Net Cash Flow &amp; Savings
          </p>
          <p
            className={`font-mono text-2xl font-bold tabular-nums ${
              netCashFlow >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {formatCurrency(netCashFlow, currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-mono tabular-nums">
            Goal Reserves: {formatCurrency(totalGoalSavings, currency)}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Monthly Cash Flow
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Income vs. expense trajectory across active months
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-[#0B1D3A] dark:text-[#E0B44A] hover:underline cursor-pointer"
            >
              Detailed Reports
            </button>
          </div>

          {trendData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              Record transactions to visualize your monthly cash flow.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16A34A" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C9972C" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#C9972C" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#64748b" width={72} />
                  <Tooltip
                    formatter={(val: unknown) => formatCurrency(Number(val), currency)}
                    contentStyle={{
                      backgroundColor: '#0B1D3A',
                      borderColor: '#1E3256',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="income"
                    name="Income"
                    stroke="#16A34A"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#incomeGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Expenses"
                    stroke="#C9972C"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#expenseGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
            Expense Allocation
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Top spending categories for {currentMonth}
          </p>

          {categoryBreakdown.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 text-center">
              No expense entries logged for {currentMonth} yet.
            </div>
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={68}
                      paddingAngle={3}
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-2">
                {categoryBreakdown.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate text-slate-700 dark:text-slate-300">{item.name}</span>
                    </div>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                      {formatCurrency(item.value, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Grid: Accounts + Recent Transactions + Goals */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Active Accounts */}
        <div className="xl:col-span-4 p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Accounts
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="text-xs font-semibold text-[#0B1D3A] dark:text-[#E0B44A] hover:underline cursor-pointer"
            >
              Manage
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#1e3256]">
            {activeAccounts.length === 0 ? (
              <p className="py-8 text-sm text-slate-500 dark:text-slate-400 text-center">
                No accounts added yet.
              </p>
            ) : (
              activeAccounts.map((acc) => {
                const Icon =
                  acc.type === 'bank'
                    ? Landmark
                    : acc.type === 'easypaisa' || acc.type === 'jazzcash'
                      ? Smartphone
                      : Wallet;
                return (
                  <div key={acc.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-[#12213d] text-[#0B1D3A] dark:text-[#E0B44A] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {acc.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {acc.type.toUpperCase()} · {acc.institution || 'Personal'}
                        </p>
                      </div>
                    </div>
                    <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                      {formatCurrency(acc.balance, currency)}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="xl:col-span-5 p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recent Ledger Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-semibold text-[#0B1D3A] dark:text-[#E0B44A] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#1e3256]">
            {transactions.length === 0 ? (
              <p className="py-8 text-sm text-slate-500 dark:text-slate-400 text-center">
                No transactions logged yet.
              </p>
            ) : (
              transactions.slice(0, 6).map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {tx.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {tx.categoryName} · {formatDisplayDate(tx.date)} · {tx.paymentMethod}
                    </p>
                  </div>
                  <p
                    className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                      tx.type === 'income'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Savings Goals Snapshot */}
        <div className="xl:col-span-3 p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Savings Goals
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="text-xs font-semibold text-[#0B1D3A] dark:text-[#E0B44A] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="space-y-4">
            {goals.length === 0 ? (
              <div className="py-8 text-center">
                <Target className="w-6 h-6 mx-auto text-slate-400 mb-2" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No savings goals created yet.
                </p>
              </div>
            ) : (
              goals.slice(0, 3).map((g) => {
                const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
                return (
                  <div key={g.id}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {g.title}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-[#12213d] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#C9972C]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
                      {formatCurrency(g.currentAmount, currency)} / {formatCurrency(g.targetAmount, currency)}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <TransactionModal open={txModalOpen} onClose={() => setTxModalOpen(false)} />
    </div>
  );
};
