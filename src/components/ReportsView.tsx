import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useWorkspaceData } from '../context/WorkspaceDataContext';
import { exportFinanceReportExcel, exportFinanceReportPdf } from '../lib/exports';
import { formatCurrency, shiftKarachiDays } from '../lib/format';

type ReportCadence = 'daily' | 'weekly' | 'monthly' | 'yearly';

function getWeekKey(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export const ReportsView: React.FC = () => {
  const { profile, user } = useAuth();
  const { accounts, transactions, transfers, budgets, goals, debts } = useWorkspaceData();

  const [cadence, setCadence] = useState<ReportCadence>('monthly');
  const currency = profile?.currency || 'PKR';

  const periodFilteredTx = useMemo(() => {
    const cutoff =
      cadence === 'daily'
        ? shiftKarachiDays(-14)
        : cadence === 'weekly'
          ? shiftKarachiDays(-84)
          : cadence === 'monthly'
            ? shiftKarachiDays(-365)
            : '0000-00-00';
    return transactions.filter((t) => t.date >= cutoff);
  }, [transactions, cadence]);

  const groupedSeries = useMemo(() => {
    const map = new Map<string, { period: string; income: number; expense: number }>();
    for (const tx of periodFilteredTx) {
      const key =
        cadence === 'daily'
          ? tx.date
          : cadence === 'weekly'
            ? getWeekKey(tx.date)
            : cadence === 'monthly'
              ? tx.date.slice(0, 7)
              : tx.date.slice(0, 4);

      const entry = map.get(key) || { period: key, income: 0, expense: 0 };
      if (tx.type === 'income') entry.income += tx.amount;
      else entry.expense += tx.amount;
      map.set(key, entry);
    }
    return Array.from(map.values()).sort((a, b) => a.period.localeCompare(b.period));
  }, [periodFilteredTx, cadence]);

  const categoryTotals = useMemo(() => {
    const map = new Map<string, { category: string; amount: number }>();
    for (const tx of periodFilteredTx) {
      if (tx.type === 'expense') {
        const prev = map.get(tx.categoryName) || { category: tx.categoryName, amount: 0 };
        prev.amount += tx.amount;
        map.set(tx.categoryName, prev);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
  }, [periodFilteredTx]);

  const totalIncome = periodFilteredTx
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const totalExpenses = periodFilteredTx
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const savingsRate =
    totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100) : 0;

  const periodLabelMap: Record<ReportCadence, string> = {
    daily: 'Daily (Last 14 Days)',
    weekly: 'Weekly (Last 12 Weeks)',
    monthly: 'Monthly (Last 12 Months)',
    yearly: 'Yearly (All Years)',
  };

  const handleExportPdf = () => {
    exportFinanceReportPdf({
      userName: profile?.displayName || user?.displayName || 'ALI HAMZA User',
      userEmail: profile?.email || user?.email || '',
      currency,
      periodLabel: periodLabelMap[cadence],
      accounts,
      transactions: periodFilteredTx,
      transfers,
      budgets,
      goals,
      debts,
    });
  };

  const handleExportExcel = () => {
    exportFinanceReportExcel({
      userName: profile?.displayName || user?.displayName || 'ALI HAMZA User',
      userEmail: profile?.email || user?.email || '',
      currency,
      periodLabel: periodLabelMap[cadence],
      accounts,
      transactions: periodFilteredTx,
      transfers,
      budgets,
      goals,
      debts,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Financial Reports &amp; Exports
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Analyze daily, weekly, monthly, and yearly performance or export PDF &amp; Excel statements
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportPdf}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#0c172b] text-sm font-semibold text-slate-800 dark:text-white inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
          >
            <FileText className="w-4 h-4 text-red-600 dark:text-red-400" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-4 py-2 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Cadence Segmented Switch */}
      <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
        {(['daily', 'weekly', 'monthly', 'yearly'] as ReportCadence[]).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCadence(c)}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
              cadence === c
                ? 'bg-white dark:bg-[#12213d] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Period Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
            {periodLabelMap[cadence]} Income
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatCurrency(totalIncome, currency)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
            {periodLabelMap[cadence]} Expenses
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-red-700 dark:text-red-400">
            {formatCurrency(totalExpenses, currency)}
          </p>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Period Savings Rate</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {savingsRate}%
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Income vs. Expenses ({cadence})
          </h2>
          {groupedSeries.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              No transactions found in this period.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={groupedSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#64748b" width={72} />
                  <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), currency)} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#16A34A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#C9972C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
            Spending by Category
          </h2>
          {categoryTotals.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              No expense entries in this period.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryTotals} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis type="number" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={120}
                    tick={{ fontSize: 11 }}
                    stroke="#64748b"
                  />
                  <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), currency)} />
                  <Bar dataKey="amount" name="Spent" fill="#0B1D3A" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
