import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  CreditCard,
  FolderLock,
  HandCoins,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PiggyBank,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WorkspaceDataProvider } from './context/WorkspaceDataContext';
import { AuthScreen } from './components/AuthScreen';
import { BrandLogo } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { AccountsTransfersView } from './components/AccountsTransfersView';
import { BudgetsGoalsView } from './components/BudgetsGoalsView';
import { DebtsView } from './components/DebtsView';
import { ReportsView } from './components/ReportsView';
import { DigitalVaultView } from './components/DigitalVaultView';
import { MemoriesView } from './components/MemoriesView';
import { SettingsView } from './components/SettingsView';
import type { AppSection } from './types/domain';

interface NavItem {
  id: AppSection;
  label: string;
  icon: React.FC<{ className?: string }>;
  group: 'finance' | 'vault' | 'account';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'finance' },
  { id: 'transactions', label: 'Transactions', icon: CreditCard, group: 'finance' },
  { id: 'accounts', label: 'Accounts & Transfers', icon: ArrowLeftRight, group: 'finance' },
  { id: 'budgets', label: 'Budgets & Goals', icon: PiggyBank, group: 'finance' },
  { id: 'debts', label: 'Debts & Loans', icon: HandCoins, group: 'finance' },
  { id: 'reports', label: 'Reports & Exports', icon: BarChart3, group: 'finance' },
  { id: 'vault', label: 'Digital Vault', icon: FolderLock, group: 'vault' },
  { id: 'memories', label: 'Notes & Memories', icon: BookOpen, group: 'vault' },
  { id: 'settings', label: 'Profile & Settings', icon: Settings, group: 'account' },
];

const WorkspaceShell: React.FC = () => {
  const { user, profile, loading, theme, setTheme, logout } = useAuth();
  const [section, setSection] = useState<AppSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f7f8fb] dark:bg-[#060d1a]">
        <div className="text-center space-y-3">
          <BrandLogo size="lg" />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Unlocking your private workspace...
          </p>
        </div>
      </div>
    );
  }

  if (!user || !user.emailVerified) {
    return <AuthScreen />;
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === section) || NAV_ITEMS[0];

  const renderSection = () => {
    switch (section) {
      case 'dashboard':
        return <DashboardView onNavigate={setSection} />;
      case 'transactions':
        return <TransactionsView />;
      case 'accounts':
        return <AccountsTransfersView />;
      case 'budgets':
        return <BudgetsGoalsView />;
      case 'debts':
        return <DebtsView />;
      case 'reports':
        return <ReportsView />;
      case 'vault':
        return <DigitalVaultView />;
      case 'memories':
        return <MemoriesView />;
      case 'settings':
        return <SettingsView />;
    }
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0B1D3A] text-slate-200">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <BrandLogo size="md" onDark />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div>
          <p className="px-3 text-[11px] font-medium text-[#E0B44A] mb-2">Finance Manager</p>
          <div className="space-y-1">
            {NAV_ITEMS.filter((i) => i.group === 'finance').map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#E0B44A] text-[#060D1A] font-semibold'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="px-3 text-[11px] font-medium text-[#E0B44A] mb-2">Personal Digital Vault</p>
          <div className="space-y-1">
            {NAV_ITEMS.filter((i) => i.group === 'vault').map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#E0B44A] text-[#060D1A] font-semibold'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="px-3 text-[11px] font-medium text-[#E0B44A] mb-2">Account</p>
          <div className="space-y-1">
            {NAV_ITEMS.filter((i) => i.group === 'account').map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#E0B44A] text-[#060D1A] font-semibold'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="flex items-center gap-3">
          <img
            src={user.photoURL || '/src/assets/images/default_user_avatar_1796394065638.jpg'}
            alt="Account avatar"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-lg object-cover border border-white/20 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {profile?.displayName || user.displayName || 'ALI HAMZA Member'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="flex-1 py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          <button
            type="button"
            onClick={logout}
            className="py-2 px-3 rounded-lg bg-white/10 hover:bg-red-500/20 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <WorkspaceDataProvider>
      <div className="min-h-screen flex bg-[#f7f8fb] dark:bg-[#060d1a]">
        {/* Desktop Persistent Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-[#1e3256] sticky top-0 h-screen">
          <SidebarContent />
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="w-72 max-w-[85vw] h-full">
              <SidebarContent />
            </div>
            <div
              className="flex-1 bg-slate-950/60"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
          </div>
        )}

        {/* Main Workspace Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Compact Top Bar (3-zone contract) */}
          <header className="h-14 px-4 sm:px-6 lg:px-8 bg-white dark:bg-[#0c172b] border-b border-slate-200 dark:border-[#1e3256] flex items-center justify-between gap-6 sticky top-0 z-30">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#12213d] cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
                ALI HAMZA <span aria-hidden="true">/</span>{' '}
                <strong className="text-slate-900 dark:text-white font-semibold">
                  {currentNav.label}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                aria-label="Toggle theme"
                className="p-2 rounded-lg border border-slate-200 dark:border-[#1e3256] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setSection('settings')}
                className="px-3.5 py-1.5 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                {profile?.currency || 'PKR'} · Account
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
            {renderSection()}
          </main>
        </div>
      </div>
    </WorkspaceDataProvider>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <WorkspaceShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
