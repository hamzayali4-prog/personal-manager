import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  KeyRound,
  LogOut,
  Moon,
  Save,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspaceData } from '../context/WorkspaceDataContext';
import { exportFinanceReportExcel, exportFullBackupJson } from '../lib/exports';
import type { CurrencyCode } from '../types/domain';

export const SettingsView: React.FC = () => {
  const { user, profile, theme, setTheme, updateUserProfile, sendResetEmail, logout } = useAuth();
  const {
    accounts,
    transactions,
    transfers,
    budgets,
    goals,
    debts,
    vaultFolders,
    vaultFiles,
    memories,
    seedingDemo,
    loadDemoData,
  } = useWorkspaceData();

  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [currency, setCurrency] = useState<CurrencyCode>(profile?.currency || 'PKR');
  const [timezone, setTimezone] = useState(profile?.timezone || 'Asia/Karachi');
  const [alertThreshold, setAlertThreshold] = useState(
    String(profile?.monthlyAlertThresholdPct || 80)
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setCurrency(profile.currency);
      setTimezone(profile.timezone);
      setAlertThreshold(String(profile.monthlyAlertThresholdPct));
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      await updateUserProfile({
        displayName: displayName.trim() || 'Ali Hamza User',
        currency,
        timezone,
        monthlyAlertThresholdPct: Math.min(100, Math.max(1, Number(alertThreshold) || 80)),
      });
      setNotice('Profile and regional preferences updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setNotice(null);
    setError(null);
    try {
      await sendResetEmail(user.email);
      setNotice(`Password reset link sent to ${user.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send password reset email.');
    }
  };

  const handleFullBackup = () => {
    exportFullBackupJson({
      profile,
      accounts,
      transactions,
      transfers,
      budgets,
      goals,
      debts,
      vaultFolders,
      vaultFiles,
      memories,
    });
  };

  const handleExcelBackup = () => {
    exportFinanceReportExcel({
      userName: profile?.displayName || user?.displayName || 'ALI HAMZA User',
      userEmail: profile?.email || user?.email || '',
      currency,
      periodLabel: 'Full Workspace Archive',
      accounts,
      transactions,
      transfers,
      budgets,
      goals,
      debts,
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          Profile &amp; Account Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Manage your identity, currency, timezone, theme, security, and full workspace backups
        </p>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Profile Header Card */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={
              user?.photoURL ||
              '/src/assets/images/default_user_avatar_1796394065638.jpg'
            }
            alt="User profile avatar"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-[#1e3256]"
          />
          <div>
            <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {profile?.displayName || user?.displayName || 'ALI HAMZA Member'}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">{user?.email}</p>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 mt-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Verified Account · Strict Private Isolation
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] text-xs font-semibold text-slate-800 dark:text-white inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer self-start sm:self-center"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        </button>
      </div>

      {/* Preferences Form */}
      <form
        onSubmit={handleSave}
        className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-4"
      >
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Regional &amp; Workspace Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Default Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
            >
              <option value="PKR">PKR (Pakistani Rupee)</option>
              <option value="USD">USD (US Dollar)</option>
              <option value="EUR">EUR (Euro)</option>
              <option value="GBP">GBP (British Pound)</option>
              <option value="AED">AED (UAE Dirham)</option>
              <option value="SAR">SAR (Saudi Riyal)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Default Timezone
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
            >
              <option value="Asia/Karachi">Asia/Karachi (PKT, UTC+5)</option>
              <option value="Asia/Dubai">Asia/Dubai (GST, UTC+4)</option>
              <option value="Asia/Riyadh">Asia/Riyadh (AST, UTC+3)</option>
              <option value="Europe/London">Europe/London (GMT/BST)</option>
              <option value="America/New_York">America/New_York (ET)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Default Budget Alert Threshold (%)
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={alertThreshold}
              onChange={(e) => setAlertThreshold(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono tabular-nums text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </form>

      {/* Backups, Demo Seed & Session Security */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Data Backup, Sample Dataset &amp; Security
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleFullBackup}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] text-xs font-semibold text-slate-800 dark:text-white inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Full JSON Backup
          </button>

          <button
            type="button"
            onClick={handleExcelBackup}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] text-xs font-semibold text-slate-800 dark:text-white inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel Workbook
          </button>

          <button
            type="button"
            disabled={seedingDemo}
            onClick={loadDemoData}
            className="px-4 py-2 rounded-lg border border-[#C9972C]/60 bg-[#C9972C]/10 text-xs font-semibold text-[#8A6106] dark:text-[#E0B44A] inline-flex items-center gap-2 hover:bg-[#C9972C]/20 cursor-pointer disabled:opacity-50"
          >
            <Database className="w-4 h-4" />
            {seedingDemo ? 'Loading Sample Data...' : 'Add Sample PKR Data'}
          </button>

          <button
            type="button"
            onClick={handlePasswordReset}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] text-xs font-semibold text-slate-800 dark:text-white inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            Send Password Reset Email
          </button>

          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 rounded-lg border border-red-200 dark:border-red-900 text-xs font-semibold text-red-700 dark:text-red-400 inline-flex items-center gap-2 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
};
