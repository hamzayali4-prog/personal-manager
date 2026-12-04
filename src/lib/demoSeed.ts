import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  generateDocId,
  getKarachiMonthKey,
  shiftKarachiDays,
} from './format';

export async function seedDemoWorkspace(uid: string): Promise<void> {
  const batch = writeBatch(db);
  const currentMonth = getKarachiMonthKey();

  // 1. Accounts (Cash, Bank, Easypaisa, JazzCash)
  const cashId = generateDocId('acc');
  const bankId = generateDocId('acc');
  const easyId = generateDocId('acc');
  const jazzId = generateDocId('acc');

  const accountsData = [
    {
      id: cashId,
      name: 'Everyday Cash Wallet',
      type: 'cash',
      institution: 'Physical Cash',
      accountNumberLast4: 'CASH',
      balance: 34500,
    },
    {
      id: bankId,
      name: 'Meezan Current Account',
      type: 'bank',
      institution: 'Meezan Bank Ltd.',
      accountNumberLast4: '4821',
      balance: 485000,
    },
    {
      id: easyId,
      name: 'Easypaisa Mobile Account',
      type: 'easypaisa',
      institution: 'Telenor Microfinance',
      accountNumberLast4: '9310',
      balance: 42800,
    },
    {
      id: jazzId,
      name: 'JazzCash Wallet',
      type: 'jazzcash',
      institution: 'Mobilink Microfinance',
      accountNumberLast4: '7742',
      balance: 29400,
    },
  ];

  for (const acc of accountsData) {
    batch.set(doc(db, 'accounts', acc.id), {
      userId: uid,
      name: acc.name,
      type: acc.type,
      institution: acc.institution,
      accountNumberLast4: acc.accountNumberLast4,
      balance: acc.balance,
      currency: 'PKR',
      isArchived: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // 2. Categories
  const catSalaryId = generateDocId('cat');
  const catConsultingId = generateDocId('cat');
  const catGroceriesId = generateDocId('cat');
  const catUtilitiesId = generateDocId('cat');
  const catTransportId = generateDocId('cat');
  const catHousingId = generateDocId('cat');
  const catHealthId = generateDocId('cat');
  const catEducationId = generateDocId('cat');

  const categoriesData = [
    { id: catSalaryId, name: 'Monthly Salary', type: 'income', color: '#16A34A', isCustom: false },
    { id: catConsultingId, name: 'Advisory & Projects', type: 'income', color: '#0D9488', isCustom: true },
    { id: catGroceriesId, name: 'Groceries & Dining', type: 'expense', color: '#C9972C', isCustom: false },
    { id: catUtilitiesId, name: 'Utilities & Fiber', type: 'expense', color: '#2563EB', isCustom: false },
    { id: catTransportId, name: 'Fuel & Commute', type: 'expense', color: '#D97706', isCustom: false },
    { id: catHousingId, name: 'Home & Maintenance', type: 'expense', color: '#7C3AED', isCustom: false },
    { id: catHealthId, name: 'Medical & Pharmacy', type: 'expense', color: '#DC2626', isCustom: false },
    { id: catEducationId, name: 'Learning & Books', type: 'expense', color: '#0891B2', isCustom: true },
  ];

  for (const cat of categoriesData) {
    batch.set(doc(db, 'categories', cat.id), {
      userId: uid,
      name: cat.name,
      type: cat.type,
      color: cat.color,
      isCustom: cat.isCustom,
      createdAt: serverTimestamp(),
    });
  }

  // 3. Transactions spanning recent days & months
  const txs = [
    {
      accountId: bankId,
      categoryId: catSalaryId,
      categoryName: 'Monthly Salary',
      type: 'income',
      amount: 245000,
      title: 'Monthly Payroll Deposit',
      notes: 'Sample payroll credit for demonstration',
      date: shiftKarachiDays(-2),
      paymentMethod: 'Bank Transfer',
    },
    {
      accountId: bankId,
      categoryId: catConsultingId,
      categoryName: 'Advisory & Projects',
      type: 'income',
      amount: 68000,
      title: 'Product Architecture Retainer',
      notes: 'Milestone delivery payment',
      date: shiftKarachiDays(-8),
      paymentMethod: 'IBFT',
    },
    {
      accountId: easyId,
      categoryId: catUtilitiesId,
      categoryName: 'Utilities & Fiber',
      type: 'expense',
      amount: 18500,
      title: 'LESCO Electricity Bill',
      notes: 'Paid via Easypaisa utility biller',
      date: shiftKarachiDays(-1),
      paymentMethod: 'Easypaisa',
    },
    {
      accountId: jazzId,
      categoryId: catUtilitiesId,
      categoryName: 'Utilities & Fiber',
      type: 'expense',
      amount: 6200,
      title: 'StormFiber Home Broadband',
      notes: 'Monthly 100 Mbps fiber invoice',
      date: shiftKarachiDays(-4),
      paymentMethod: 'JazzCash',
    },
    {
      accountId: cashId,
      categoryId: catGroceriesId,
      categoryName: 'Groceries & Dining',
      type: 'expense',
      amount: 14800,
      title: 'Weekly Household Pantry',
      notes: 'Fresh produce and pantry staples',
      date: shiftKarachiDays(-3),
      paymentMethod: 'Cash',
    },
    {
      accountId: easyId,
      categoryId: catGroceriesId,
      categoryName: 'Groceries & Dining',
      type: 'expense',
      amount: 9400,
      title: 'Family Dinner Outing',
      notes: 'Weekend dinner gathering',
      date: shiftKarachiDays(-6),
      paymentMethod: 'Easypaisa QR',
    },
    {
      accountId: bankId,
      categoryId: catHousingId,
      categoryName: 'Home & Maintenance',
      type: 'expense',
      amount: 55000,
      title: 'Residence Rent & Society Fee',
      notes: 'Monthly residential lease payment',
      date: shiftKarachiDays(-5),
      paymentMethod: 'Bank Transfer',
    },
    {
      accountId: jazzId,
      categoryId: catTransportId,
      categoryName: 'Fuel & Commute',
      type: 'expense',
      amount: 11500,
      title: 'PSO Fuel Refill',
      notes: 'Full tank commute fuel',
      date: shiftKarachiDays(-7),
      paymentMethod: 'JazzCash',
    },
    {
      accountId: cashId,
      categoryId: catHealthId,
      categoryName: 'Medical & Pharmacy',
      type: 'expense',
      amount: 4600,
      title: 'Annual Checkup & Pharmacy',
      notes: 'Routine wellness prescription',
      date: shiftKarachiDays(-11),
      paymentMethod: 'Cash',
    },
    {
      accountId: bankId,
      categoryId: catEducationId,
      categoryName: 'Learning & Books',
      type: 'expense',
      amount: 8200,
      title: 'Technical Books & Cloud Course',
      notes: 'Annual professional learning budget',
      date: shiftKarachiDays(-14),
      paymentMethod: 'Debit Card',
    },
    {
      accountId: bankId,
      categoryId: catSalaryId,
      categoryName: 'Monthly Salary',
      type: 'income',
      amount: 245000,
      title: 'Previous Month Payroll',
      notes: 'Sample historical income entry',
      date: shiftKarachiDays(-32),
      paymentMethod: 'Bank Transfer',
    },
    {
      accountId: bankId,
      categoryId: catHousingId,
      categoryName: 'Home & Maintenance',
      type: 'expense',
      amount: 55000,
      title: 'Previous Month Residence Rent',
      notes: 'Sample historical rent entry',
      date: shiftKarachiDays(-34),
      paymentMethod: 'Bank Transfer',
    },
    {
      accountId: easyId,
      categoryId: catGroceriesId,
      categoryName: 'Groceries & Dining',
      type: 'expense',
      amount: 21000,
      title: 'Previous Month Groceries',
      notes: 'Monthly pantry restock',
      date: shiftKarachiDays(-38),
      paymentMethod: 'Easypaisa',
    },
  ];

  for (const t of txs) {
    batch.set(doc(db, 'transactions', generateDocId('tx')), {
      userId: uid,
      ...t,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // 4. Transfers
  batch.set(doc(db, 'transfers', generateDocId('trf')), {
    userId: uid,
    fromAccountId: bankId,
    toAccountId: easyId,
    fromAccountName: 'Meezan Current Account',
    toAccountName: 'Easypaisa Mobile Account',
    amount: 25000,
    fee: 0,
    note: 'Monthly Easypaisa bill wallet top-up',
    date: shiftKarachiDays(-5),
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'transfers', generateDocId('trf')), {
    userId: uid,
    fromAccountId: bankId,
    toAccountId: cashId,
    fromAccountName: 'Meezan Current Account',
    toAccountName: 'Everyday Cash Wallet',
    amount: 20000,
    fee: 23,
    note: 'ATM cash withdrawal for weekly errands',
    date: shiftKarachiDays(-9),
    createdAt: serverTimestamp(),
  });

  // 5. Budgets for current month
  const budgetsData = [
    { categoryId: catGroceriesId, categoryName: 'Groceries & Dining', monthlyLimit: 30000, alertThresholdPct: 80 },
    { categoryId: catUtilitiesId, categoryName: 'Utilities & Fiber', monthlyLimit: 28000, alertThresholdPct: 85 },
    { categoryId: catTransportId, categoryName: 'Fuel & Commute', monthlyLimit: 20000, alertThresholdPct: 75 },
    { categoryId: catHousingId, categoryName: 'Home & Maintenance', monthlyLimit: 60000, alertThresholdPct: 90 },
  ];

  for (const b of budgetsData) {
    batch.set(doc(db, 'budgets', generateDocId('bdg')), {
      userId: uid,
      categoryId: b.categoryId,
      categoryName: b.categoryName,
      monthlyLimit: b.monthlyLimit,
      alertThresholdPct: b.alertThresholdPct,
      monthKey: currentMonth,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // 6. Savings Goals
  const goalsData = [
    {
      title: '6-Month Emergency Reserve',
      targetAmount: 1000000,
      currentAmount: 485000,
      targetDate: shiftKarachiDays(210),
      linkedAccountId: bankId,
      status: 'active',
    },
    {
      title: 'Family Solar Inverter Upgrade',
      targetAmount: 350000,
      currentAmount: 215000,
      targetDate: shiftKarachiDays(90),
      linkedAccountId: bankId,
      status: 'active',
    },
    {
      title: 'Annual Travel & Retreat Fund',
      targetAmount: 180000,
      currentAmount: 72000,
      targetDate: shiftKarachiDays(150),
      linkedAccountId: easyId,
      status: 'active',
    },
  ];

  for (const g of goalsData) {
    batch.set(doc(db, 'savingsGoals', generateDocId('goal')), {
      userId: uid,
      ...g,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // 7. Debts & Loans
  const debtsData = [
    {
      personName: 'Bilal Mahmood (Colleague)',
      direction: 'lent',
      principalAmount: 35000,
      paidAmount: 15000,
      dueDate: shiftKarachiDays(20),
      notes: 'Short-term medical travel advance',
      status: 'partial',
    },
    {
      personName: 'Usman Hardware Supply',
      direction: 'borrowed',
      principalAmount: 24000,
      paidAmount: 0,
      dueDate: shiftKarachiDays(12),
      notes: 'Office desk and monitor stand balance',
      status: 'open',
    },
  ];

  for (const d of debtsData) {
    batch.set(doc(db, 'debts', generateDocId('debt')), {
      userId: uid,
      ...d,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // 8. Digital Vault Folders
  const folderDocsId = generateDocId('fld');
  const folderReceiptsId = generateDocId('fld');
  const folderJournalId = generateDocId('fld');

  const foldersData = [
    { id: folderDocsId, name: 'Identity & Legal Records', parentFolderId: 'root', color: '#0F294D' },
    { id: folderReceiptsId, name: 'Tax & Warranty Receipts', parentFolderId: 'root', color: '#C9972C' },
    { id: folderJournalId, name: 'Family Milestones', parentFolderId: 'root', color: '#16A34A' },
  ];

  for (const f of foldersData) {
    batch.set(doc(db, 'vaultFolders', f.id), {
      userId: uid,
      name: f.name,
      parentFolderId: f.parentFolderId,
      color: f.color,
      createdAt: serverTimestamp(),
    });
  }

  // 9. Personal Memories & Notes
  const memoriesData = [
    {
      folderId: folderJournalId,
      title: '2026 Financial Independence Roadmap',
      content:
        'Primary objectives for this year:\n1. Maintain a 35%+ monthly savings rate across Meezan Bank and mobile wallets.\n2. Complete the 6-month emergency reserve before Q4.\n3. Keep recurring utility and subscription spending under budget thresholds.\n4. Archive all tax filings and property documents inside the Digital Vault.',
      mood: 'Focused',
      memoryDate: shiftKarachiDays(-3),
      tags: ['goals', 'planning', '2026'],
      isPinned: true,
    },
    {
      folderId: folderDocsId,
      title: 'Vehicle Registration Renewal Checklist',
      content:
        'Items needed before annual token tax renewal:\n- Original smart card & copy of CNIC\n- Updated insurance certificate\n- Paid challan slip uploaded to Tax & Warranty Receipts folder.',
      mood: 'Organized',
      memoryDate: shiftKarachiDays(-10),
      tags: ['checklist', 'documents'],
      isPinned: false,
    },
  ];

  for (const m of memoriesData) {
    batch.set(doc(db, 'memories', generateDocId('mem')), {
      userId: uid,
      ...m,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch_seed_demo_workspace');
  }
}
