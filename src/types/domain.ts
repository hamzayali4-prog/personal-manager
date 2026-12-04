export type CurrencyCode = 'PKR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SAR';
export type ThemeMode = 'light' | 'dark';
export type AccountType = 'cash' | 'bank' | 'easypaisa' | 'jazzcash';
export type TransactionType = 'income' | 'expense';
export type DebtDirection = 'lent' | 'borrowed';
export type DebtStatus = 'open' | 'partial' | 'settled';
export type GoalStatus = 'active' | 'completed';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  currency: CurrencyCode;
  timezone: string;
  theme: ThemeMode;
  monthlyAlertThresholdPct: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinancialAccount {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  institution?: string;
  accountNumberLast4?: string;
  balance: number;
  currency: string;
  isArchived: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  type: TransactionType;
  color: string;
  isCustom: boolean;
  createdAt?: unknown;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  accountId: string;
  categoryId: string;
  categoryName: string;
  type: TransactionType;
  amount: number;
  title: string;
  notes?: string;
  date: string; // YYYY-MM-DD
  paymentMethod: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransferRecord {
  id: string;
  userId: string;
  fromAccountId: string;
  toAccountId: string;
  fromAccountName: string;
  toAccountName: string;
  amount: number;
  fee: number;
  note?: string;
  date: string; // YYYY-MM-DD
  createdAt?: unknown;
}

export interface BudgetRecord {
  id: string;
  userId: string;
  categoryId: string;
  categoryName: string;
  monthlyLimit: number;
  alertThresholdPct: number;
  monthKey: string; // YYYY-MM
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  linkedAccountId?: string;
  status: GoalStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DebtRecord {
  id: string;
  userId: string;
  personName: string;
  direction: DebtDirection;
  principalAmount: number;
  paidAmount: number;
  dueDate: string; // YYYY-MM-DD
  notes?: string;
  status: DebtStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VaultFolder {
  id: string;
  userId: string;
  name: string;
  parentFolderId: string;
  color: string;
  createdAt?: unknown;
}

export interface VaultFile {
  id: string;
  userId: string;
  folderId: string;
  fileName: string;
  mimeType: string;
  fileExt: string;
  sizeBytes: number;
  storageKey: string;
  description?: string;
  isStarred: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MemoryNote {
  id: string;
  userId: string;
  folderId: string;
  title: string;
  content: string;
  mood: string;
  memoryDate: string; // YYYY-MM-DD
  tags: string[];
  isPinned: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AppSection =
  | 'dashboard'
  | 'transactions'
  | 'accounts'
  | 'reports'
  | 'budgets'
  | 'debts'
  | 'vault'
  | 'memories'
  | 'settings';
