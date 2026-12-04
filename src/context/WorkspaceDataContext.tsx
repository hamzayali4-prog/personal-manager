import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { seedDemoWorkspace } from '../lib/demoSeed';
import { generateDocId } from '../lib/format';
import { useAuth } from './AuthContext';
import type {
  AccountType,
  BudgetRecord,
  Category,
  DebtDirection,
  DebtRecord,
  FinancialAccount,
  MemoryNote,
  SavingsGoal,
  TransactionRecord,
  TransactionType,
  TransferRecord,
  VaultFile,
  VaultFolder,
} from '../types/domain';

interface WorkspaceDataContextValue {
  accounts: FinancialAccount[];
  categories: Category[];
  transactions: TransactionRecord[];
  transfers: TransferRecord[];
  budgets: BudgetRecord[];
  goals: SavingsGoal[];
  debts: DebtRecord[];
  vaultFolders: VaultFolder[];
  vaultFiles: VaultFile[];
  memories: MemoryNote[];
  dataLoading: boolean;
  seedingDemo: boolean;
  loadDemoData: () => Promise<void>;

  createAccount: (input: {
    name: string;
    type: AccountType;
    institution?: string;
    accountNumberLast4?: string;
    balance: number;
    currency: string;
  }) => Promise<void>;
  updateAccount: (
    id: string,
    input: {
      name: string;
      type: AccountType;
      institution?: string;
      accountNumberLast4?: string;
      balance: number;
      isArchived: boolean;
    }
  ) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;

  createCategory: (input: { name: string; type: TransactionType; color: string }) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  createTransaction: (input: {
    accountId: string;
    categoryId: string;
    categoryName: string;
    type: TransactionType;
    amount: number;
    title: string;
    notes?: string;
    date: string;
    paymentMethod: string;
  }) => Promise<void>;
  updateTransaction: (
    existingTx: TransactionRecord,
    input: {
      accountId: string;
      categoryId: string;
      categoryName: string;
      type: TransactionType;
      amount: number;
      title: string;
      notes?: string;
      date: string;
      paymentMethod: string;
    }
  ) => Promise<void>;
  deleteTransaction: (tx: TransactionRecord) => Promise<void>;

  createTransfer: (input: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    fee: number;
    note?: string;
    date: string;
  }) => Promise<void>;
  deleteTransfer: (tr: TransferRecord) => Promise<void>;

  saveBudget: (input: {
    id?: string;
    categoryId: string;
    categoryName: string;
    monthlyLimit: number;
    alertThresholdPct: number;
    monthKey: string;
  }) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;

  createGoal: (input: {
    title: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    linkedAccountId?: string;
  }) => Promise<void>;
  updateGoal: (
    goal: SavingsGoal,
    input: {
      title: string;
      targetAmount: number;
      currentAmount: number;
      targetDate: string;
      linkedAccountId?: string;
    }
  ) => Promise<void>;
  contributeGoal: (goal: SavingsGoal, addAmount: number) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;

  createDebt: (input: {
    personName: string;
    direction: DebtDirection;
    principalAmount: number;
    paidAmount: number;
    dueDate: string;
    notes?: string;
  }) => Promise<void>;
  recordDebtPayment: (debt: DebtRecord, paymentAmount: number) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;

  createVaultFolder: (input: { name: string; parentFolderId?: string; color: string }) => Promise<void>;
  deleteVaultFolder: (id: string) => Promise<void>;

  uploadVaultFile: (file: File, folderId: string, description?: string) => Promise<void>;
  toggleStarVaultFile: (file: VaultFile) => Promise<void>;
  moveVaultFile: (file: VaultFile, nextFolderId: string) => Promise<void>;
  deleteVaultFile: (file: VaultFile) => Promise<void>;

  saveMemory: (input: {
    id?: string;
    folderId: string;
    title: string;
    content: string;
    mood: string;
    memoryDate: string;
    tags: string[];
    isPinned: boolean;
  }) => Promise<void>;
  togglePinMemory: (memory: MemoryNote) => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;
}

const WorkspaceDataContext = createContext<WorkspaceDataContextValue | null>(null);

export const WorkspaceDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, getAuthHeaders } = useAuth();
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [transfers, setTransfers] = useState<TransferRecord[]>([]);
  const [budgets, setBudgets] = useState<BudgetRecord[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [debts, setDebts] = useState<DebtRecord[]>([]);
  const [vaultFolders, setVaultFolders] = useState<VaultFolder[]>([]);
  const [vaultFiles, setVaultFiles] = useState<VaultFile[]>([]);
  const [memories, setMemories] = useState<MemoryNote[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [seedingDemo, setSeedingDemo] = useState(false);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setAccounts([]);
      setCategories([]);
      setTransactions([]);
      setTransfers([]);
      setBudgets([]);
      setGoals([]);
      setDebts([]);
      setVaultFolders([]);
      setVaultFiles([]);
      setMemories([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const uid = user.uid;
    let initialLoaded = 0;
    const markLoaded = () => {
      initialLoaded += 1;
      if (initialLoaded >= 10) setDataLoading(false);
    };

    const unsubs = [
      onSnapshot(
        query(collection(db, 'accounts'), where('userId', '==', uid)),
        (snap) => {
          setAccounts(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FinancialAccount));
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'accounts')
      ),
      onSnapshot(
        query(collection(db, 'categories'), where('userId', '==', uid)),
        (snap) => {
          setCategories(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Category));
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'categories')
      ),
      onSnapshot(
        query(collection(db, 'transactions'), where('userId', '==', uid)),
        (snap) => {
          const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TransactionRecord);
          items.sort((a, b) => b.date.localeCompare(a.date));
          setTransactions(items);
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
      ),
      onSnapshot(
        query(collection(db, 'transfers'), where('userId', '==', uid)),
        (snap) => {
          const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TransferRecord);
          items.sort((a, b) => b.date.localeCompare(a.date));
          setTransfers(items);
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'transfers')
      ),
      onSnapshot(
        query(collection(db, 'budgets'), where('userId', '==', uid)),
        (snap) => {
          setBudgets(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as BudgetRecord));
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'budgets')
      ),
      onSnapshot(
        query(collection(db, 'savingsGoals'), where('userId', '==', uid)),
        (snap) => {
          setGoals(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as SavingsGoal));
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'savingsGoals')
      ),
      onSnapshot(
        query(collection(db, 'debts'), where('userId', '==', uid)),
        (snap) => {
          setDebts(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as DebtRecord));
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'debts')
      ),
      onSnapshot(
        query(collection(db, 'vaultFolders'), where('userId', '==', uid)),
        (snap) => {
          setVaultFolders(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as VaultFolder));
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'vaultFolders')
      ),
      onSnapshot(
        query(collection(db, 'vaultFiles'), where('userId', '==', uid)),
        (snap) => {
          setVaultFiles(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as VaultFile));
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'vaultFiles')
      ),
      onSnapshot(
        query(collection(db, 'memories'), where('userId', '==', uid)),
        (snap) => {
          const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MemoryNote);
          items.sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.memoryDate.localeCompare(a.memoryDate));
          setMemories(items);
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'memories')
      ),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [user]);

  const requireUid = () => {
    if (!user || !user.emailVerified) throw new Error('Verified sign-in required.');
    return user.uid;
  };

  const loadDemoData = useCallback(async () => {
    const uid = requireUid();
    setSeedingDemo(true);
    try {
      await seedDemoWorkspace(uid);
    } finally {
      setSeedingDemo(false);
    }
  }, [user]);

  const createAccount = useCallback(
    async (input: {
      name: string;
      type: AccountType;
      institution?: string;
      accountNumberLast4?: string;
      balance: number;
      currency: string;
    }) => {
      const uid = requireUid();
      const id = generateDocId('acc');
      try {
        await setDoc(doc(db, 'accounts', id), {
          userId: uid,
          name: input.name.trim(),
          type: input.type,
          institution: (input.institution || '').trim(),
          accountNumberLast4: (input.accountNumberLast4 || '').trim(),
          balance: Number(input.balance) || 0,
          currency: input.currency || 'PKR',
          isArchived: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `accounts/${id}`);
      }
    },
    [user]
  );

  const updateAccount = useCallback(
    async (
      id: string,
      input: {
        name: string;
        type: AccountType;
        institution?: string;
        accountNumberLast4?: string;
        balance: number;
        isArchived: boolean;
      }
    ) => {
      requireUid();
      try {
        await updateDoc(doc(db, 'accounts', id), {
          name: input.name.trim(),
          type: input.type,
          institution: (input.institution || '').trim(),
          accountNumberLast4: (input.accountNumberLast4 || '').trim(),
          balance: Number(input.balance) || 0,
          isArchived: input.isArchived,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `accounts/${id}`);
      }
    },
    [user]
  );

  const deleteAccount = useCallback(
    async (id: string) => {
      requireUid();
      try {
        await deleteDoc(doc(db, 'accounts', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `accounts/${id}`);
      }
    },
    [user]
  );

  const createCategory = useCallback(
    async (input: { name: string; type: TransactionType; color: string }) => {
      const uid = requireUid();
      const id = generateDocId('cat');
      try {
        await setDoc(doc(db, 'categories', id), {
          userId: uid,
          name: input.name.trim(),
          type: input.type,
          color: input.color,
          isCustom: true,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `categories/${id}`);
      }
    },
    [user]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      requireUid();
      try {
        await deleteDoc(doc(db, 'categories', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
      }
    },
    [user]
  );

  const createTransaction = useCallback(
    async (input: {
      accountId: string;
      categoryId: string;
      categoryName: string;
      type: TransactionType;
      amount: number;
      title: string;
      notes?: string;
      date: string;
      paymentMethod: string;
    }) => {
      const uid = requireUid();
      const acc = accounts.find((a) => a.id === input.accountId);
      if (!acc) throw new Error('Selected account not found.');

      const txId = generateDocId('tx');
      const delta = input.type === 'income' ? input.amount : -input.amount;
      const batch = writeBatch(db);

      batch.set(doc(db, 'transactions', txId), {
        userId: uid,
        accountId: input.accountId,
        categoryId: input.categoryId,
        categoryName: input.categoryName,
        type: input.type,
        amount: input.amount,
        title: input.title.trim(),
        notes: (input.notes || '').trim(),
        date: input.date,
        paymentMethod: input.paymentMethod.trim(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.update(doc(db, 'accounts', acc.id), {
        balance: Number((acc.balance + delta).toFixed(2)),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `transactions/${txId}`);
      }
    },
    [user, accounts]
  );

  const updateTransaction = useCallback(
    async (
      existingTx: TransactionRecord,
      input: {
        accountId: string;
        categoryId: string;
        categoryName: string;
        type: TransactionType;
        amount: number;
        title: string;
        notes?: string;
        date: string;
        paymentMethod: string;
      }
    ) => {
      requireUid();
      const oldDelta = existingTx.type === 'income' ? existingTx.amount : -existingTx.amount;
      const newDelta = input.type === 'income' ? input.amount : -input.amount;
      const batch = writeBatch(db);

      batch.update(doc(db, 'transactions', existingTx.id), {
        accountId: input.accountId,
        categoryId: input.categoryId,
        categoryName: input.categoryName,
        type: input.type,
        amount: input.amount,
        title: input.title.trim(),
        notes: (input.notes || '').trim(),
        date: input.date,
        paymentMethod: input.paymentMethod.trim(),
        updatedAt: serverTimestamp(),
      });

      if (existingTx.accountId === input.accountId) {
        const acc = accounts.find((a) => a.id === input.accountId);
        if (acc) {
          batch.update(doc(db, 'accounts', acc.id), {
            balance: Number((acc.balance - oldDelta + newDelta).toFixed(2)),
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        const oldAcc = accounts.find((a) => a.id === existingTx.accountId);
        const newAcc = accounts.find((a) => a.id === input.accountId);
        if (oldAcc) {
          batch.update(doc(db, 'accounts', oldAcc.id), {
            balance: Number((oldAcc.balance - oldDelta).toFixed(2)),
            updatedAt: serverTimestamp(),
          });
        }
        if (newAcc) {
          batch.update(doc(db, 'accounts', newAcc.id), {
            balance: Number((newAcc.balance + newDelta).toFixed(2)),
            updatedAt: serverTimestamp(),
          });
        }
      }

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `transactions/${existingTx.id}`);
      }
    },
    [user, accounts]
  );

  const deleteTransaction = useCallback(
    async (tx: TransactionRecord) => {
      requireUid();
      const batch = writeBatch(db);
      const acc = accounts.find((a) => a.id === tx.accountId);
      const delta = tx.type === 'income' ? tx.amount : -tx.amount;

      batch.delete(doc(db, 'transactions', tx.id));
      if (acc) {
        batch.update(doc(db, 'accounts', acc.id), {
          balance: Number((acc.balance - delta).toFixed(2)),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `transactions/${tx.id}`);
      }
    },
    [user, accounts]
  );

  const createTransfer = useCallback(
    async (input: {
      fromAccountId: string;
      toAccountId: string;
      amount: number;
      fee: number;
      note?: string;
      date: string;
    }) => {
      const uid = requireUid();
      if (input.fromAccountId === input.toAccountId) {
        throw new Error('Source and destination accounts must be different.');
      }
      const fromAcc = accounts.find((a) => a.id === input.fromAccountId);
      const toAcc = accounts.find((a) => a.id === input.toAccountId);
      if (!fromAcc || !toAcc) throw new Error('Account not found.');

      const trId = generateDocId('trf');
      const batch = writeBatch(db);

      batch.set(doc(db, 'transfers', trId), {
        userId: uid,
        fromAccountId: fromAcc.id,
        toAccountId: toAcc.id,
        fromAccountName: fromAcc.name,
        toAccountName: toAcc.name,
        amount: input.amount,
        fee: input.fee,
        note: (input.note || '').trim(),
        date: input.date,
        createdAt: serverTimestamp(),
      });

      batch.update(doc(db, 'accounts', fromAcc.id), {
        balance: Number((fromAcc.balance - input.amount - input.fee).toFixed(2)),
        updatedAt: serverTimestamp(),
      });

      batch.update(doc(db, 'accounts', toAcc.id), {
        balance: Number((toAcc.balance + input.amount).toFixed(2)),
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `transfers/${trId}`);
      }
    },
    [user, accounts]
  );

  const deleteTransfer = useCallback(
    async (tr: TransferRecord) => {
      requireUid();
      const batch = writeBatch(db);
      const fromAcc = accounts.find((a) => a.id === tr.fromAccountId);
      const toAcc = accounts.find((a) => a.id === tr.toAccountId);

      batch.delete(doc(db, 'transfers', tr.id));
      if (fromAcc) {
        batch.update(doc(db, 'accounts', fromAcc.id), {
          balance: Number((fromAcc.balance + tr.amount + tr.fee).toFixed(2)),
          updatedAt: serverTimestamp(),
        });
      }
      if (toAcc) {
        batch.update(doc(db, 'accounts', toAcc.id), {
          balance: Number((toAcc.balance - tr.amount).toFixed(2)),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `transfers/${tr.id}`);
      }
    },
    [user, accounts]
  );

  const saveBudget = useCallback(
    async (input: {
      id?: string;
      categoryId: string;
      categoryName: string;
      monthlyLimit: number;
      alertThresholdPct: number;
      monthKey: string;
    }) => {
      const uid = requireUid();
      const id = input.id || generateDocId('bdg');
      try {
        if (input.id) {
          await updateDoc(doc(db, 'budgets', id), {
            categoryId: input.categoryId,
            categoryName: input.categoryName,
            monthlyLimit: input.monthlyLimit,
            alertThresholdPct: input.alertThresholdPct,
            monthKey: input.monthKey,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'budgets', id), {
            userId: uid,
            categoryId: input.categoryId,
            categoryName: input.categoryName,
            monthlyLimit: input.monthlyLimit,
            alertThresholdPct: input.alertThresholdPct,
            monthKey: input.monthKey,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, `budgets/${id}`);
      }
    },
    [user]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      requireUid();
      try {
        await deleteDoc(doc(db, 'budgets', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `budgets/${id}`);
      }
    },
    [user]
  );

  const createGoal = useCallback(
    async (input: {
      title: string;
      targetAmount: number;
      currentAmount: number;
      targetDate: string;
      linkedAccountId?: string;
    }) => {
      const uid = requireUid();
      const id = generateDocId('goal');
      const status = input.currentAmount >= input.targetAmount ? 'completed' : 'active';
      try {
        await setDoc(doc(db, 'savingsGoals', id), {
          userId: uid,
          title: input.title.trim(),
          targetAmount: input.targetAmount,
          currentAmount: input.currentAmount,
          targetDate: input.targetDate,
          linkedAccountId: input.linkedAccountId || '',
          status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `savingsGoals/${id}`);
      }
    },
    [user]
  );

  const updateGoal = useCallback(
    async (
      goal: SavingsGoal,
      input: {
        title: string;
        targetAmount: number;
        currentAmount: number;
        targetDate: string;
        linkedAccountId?: string;
      }
    ) => {
      requireUid();
      const status = input.currentAmount >= input.targetAmount ? 'completed' : 'active';
      try {
        await updateDoc(doc(db, 'savingsGoals', goal.id), {
          title: input.title.trim(),
          targetAmount: input.targetAmount,
          currentAmount: input.currentAmount,
          targetDate: input.targetDate,
          linkedAccountId: input.linkedAccountId || '',
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `savingsGoals/${goal.id}`);
      }
    },
    [user]
  );

  const contributeGoal = useCallback(
    async (goal: SavingsGoal, addAmount: number) => {
      requireUid();
      const nextAmount = Math.min(goal.targetAmount, Math.max(0, goal.currentAmount + addAmount));
      const status = nextAmount >= goal.targetAmount ? 'completed' : 'active';
      try {
        await updateDoc(doc(db, 'savingsGoals', goal.id), {
          currentAmount: nextAmount,
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `savingsGoals/${goal.id}`);
      }
    },
    [user]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      requireUid();
      try {
        await deleteDoc(doc(db, 'savingsGoals', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `savingsGoals/${id}`);
      }
    },
    [user]
  );

  const createDebt = useCallback(
    async (input: {
      personName: string;
      direction: DebtDirection;
      principalAmount: number;
      paidAmount: number;
      dueDate: string;
      notes?: string;
    }) => {
      const uid = requireUid();
      const id = generateDocId('debt');
      const status =
        input.paidAmount >= input.principalAmount
          ? 'settled'
          : input.paidAmount > 0
            ? 'partial'
            : 'open';
      try {
        await setDoc(doc(db, 'debts', id), {
          userId: uid,
          personName: input.personName.trim(),
          direction: input.direction,
          principalAmount: input.principalAmount,
          paidAmount: input.paidAmount,
          dueDate: input.dueDate,
          notes: (input.notes || '').trim(),
          status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `debts/${id}`);
      }
    },
    [user]
  );

  const recordDebtPayment = useCallback(
    async (debt: DebtRecord, paymentAmount: number) => {
      requireUid();
      const nextPaid = Math.min(debt.principalAmount, debt.paidAmount + paymentAmount);
      const status =
        nextPaid >= debt.principalAmount ? 'settled' : nextPaid > 0 ? 'partial' : 'open';
      try {
        await updateDoc(doc(db, 'debts', debt.id), {
          paidAmount: nextPaid,
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `debts/${debt.id}`);
      }
    },
    [user]
  );

  const deleteDebt = useCallback(
    async (id: string) => {
      requireUid();
      try {
        await deleteDoc(doc(db, 'debts', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `debts/${id}`);
      }
    },
    [user]
  );

  const createVaultFolder = useCallback(
    async (input: { name: string; parentFolderId?: string; color: string }) => {
      const uid = requireUid();
      const id = generateDocId('fld');
      try {
        await setDoc(doc(db, 'vaultFolders', id), {
          userId: uid,
          name: input.name.trim(),
          parentFolderId: input.parentFolderId || 'root',
          color: input.color,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `vaultFolders/${id}`);
      }
    },
    [user]
  );

  const deleteVaultFolder = useCallback(
    async (id: string) => {
      requireUid();
      try {
        await deleteDoc(doc(db, 'vaultFolders', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `vaultFolders/${id}`);
      }
    },
    [user]
  );

  const uploadVaultFile = useCallback(
    async (file: File, folderId: string, description?: string) => {
      const uid = requireUid();
      const headers = await getAuthHeaders();
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/vault/upload', {
        method: 'POST',
        headers,
        body: formData,
      });

      const body = (await response.json()) as {
        storageKey?: string;
        fileName?: string;
        mimeType?: string;
        fileExt?: string;
        sizeBytes?: number;
        error?: string;
      };

      if (!response.ok || !body.storageKey) {
        throw new Error(body.error || 'Upload failed.');
      }

      const fileId = generateDocId('file');
      try {
        await setDoc(doc(db, 'vaultFiles', fileId), {
          userId: uid,
          folderId: folderId || 'root',
          fileName: body.fileName || file.name,
          mimeType: body.mimeType || 'application/octet-stream',
          fileExt: body.fileExt || 'txt',
          sizeBytes: body.sizeBytes || file.size,
          storageKey: body.storageKey,
          description: (description || '').trim(),
          isStarred: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `vaultFiles/${fileId}`);
      }
    },
    [user, getAuthHeaders]
  );

  const toggleStarVaultFile = useCallback(
    async (file: VaultFile) => {
      requireUid();
      try {
        await updateDoc(doc(db, 'vaultFiles', file.id), {
          isStarred: !file.isStarred,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `vaultFiles/${file.id}`);
      }
    },
    [user]
  );

  const moveVaultFile = useCallback(
    async (file: VaultFile, nextFolderId: string) => {
      requireUid();
      try {
        await updateDoc(doc(db, 'vaultFiles', file.id), {
          folderId: nextFolderId,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `vaultFiles/${file.id}`);
      }
    },
    [user]
  );

  const deleteVaultFile = useCallback(
    async (file: VaultFile) => {
      requireUid();
      const headers = await getAuthHeaders();
      await fetch(`/api/vault/files/${encodeURIComponent(file.storageKey)}`, {
        method: 'DELETE',
        headers,
      });
      try {
        await deleteDoc(doc(db, 'vaultFiles', file.id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `vaultFiles/${file.id}`);
      }
    },
    [user, getAuthHeaders]
  );

  const saveMemory = useCallback(
    async (input: {
      id?: string;
      folderId: string;
      title: string;
      content: string;
      mood: string;
      memoryDate: string;
      tags: string[];
      isPinned: boolean;
    }) => {
      const uid = requireUid();
      const id = input.id || generateDocId('mem');
      const cleanedTags = input.tags
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10);

      try {
        if (input.id) {
          await updateDoc(doc(db, 'memories', id), {
            folderId: input.folderId || 'root',
            title: input.title.trim(),
            content: input.content.trim(),
            mood: input.mood.trim() || 'Reflective',
            memoryDate: input.memoryDate,
            tags: cleanedTags,
            isPinned: input.isPinned,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'memories', id), {
            userId: uid,
            folderId: input.folderId || 'root',
            title: input.title.trim(),
            content: input.content.trim(),
            mood: input.mood.trim() || 'Reflective',
            memoryDate: input.memoryDate,
            tags: cleanedTags,
            isPinned: input.isPinned,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, `memories/${id}`);
      }
    },
    [user]
  );

  const togglePinMemory = useCallback(
    async (memory: MemoryNote) => {
      requireUid();
      try {
        await updateDoc(doc(db, 'memories', memory.id), {
          isPinned: !memory.isPinned,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `memories/${memory.id}`);
      }
    },
    [user]
  );

  const deleteMemory = useCallback(
    async (id: string) => {
      requireUid();
      try {
        await deleteDoc(doc(db, 'memories', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `memories/${id}`);
      }
    },
    [user]
  );

  return (
    <WorkspaceDataContext.Provider
      value={{
        accounts,
        categories,
        transactions,
        transfers,
        budgets,
        goals,
        debts,
        vaultFolders,
        vaultFiles,
        memories,
        dataLoading,
        seedingDemo,
        loadDemoData,
        createAccount,
        updateAccount,
        deleteAccount,
        createCategory,
        deleteCategory,
        createTransaction,
        updateTransaction,
        deleteTransaction,
        createTransfer,
        deleteTransfer,
        saveBudget,
        deleteBudget,
        createGoal,
        updateGoal,
        contributeGoal,
        deleteGoal,
        createDebt,
        recordDebtPayment,
        deleteDebt,
        createVaultFolder,
        deleteVaultFolder,
        uploadVaultFile,
        toggleStarVaultFile,
        moveVaultFile,
        deleteVaultFile,
        saveMemory,
        togglePinMemory,
        deleteMemory,
      }}
    >
      {children}
    </WorkspaceDataContext.Provider>
  );
};

export function useWorkspaceData(): WorkspaceDataContextValue {
  const ctx = useContext(WorkspaceDataContext);
  if (!ctx) throw new Error('useWorkspaceData must be used within WorkspaceDataProvider');
  return ctx;
}
