import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import type {
  BudgetRecord,
  DebtRecord,
  FinancialAccount,
  MemoryNote,
  SavingsGoal,
  TransactionRecord,
  TransferRecord,
  VaultFile,
  VaultFolder,
} from '../types/domain';
import { formatCurrency, formatDisplayDate, getKarachiDateString } from './format';

export interface ReportExportPayload {
  userName: string;
  userEmail: string;
  currency: string;
  periodLabel: string;
  accounts: FinancialAccount[];
  transactions: TransactionRecord[];
  transfers: TransferRecord[];
  budgets: BudgetRecord[];
  goals: SavingsGoal[];
  debts: DebtRecord[];
}

export function exportFinanceReportPdf(payload: ReportExportPayload): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const totalBalance = payload.accounts
    .filter((a) => !a.isArchived)
    .reduce((sum, a) => sum + a.balance, 0);
  const totalIncome = payload.transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = payload.transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  // Header Banner
  doc.setFillColor(11, 29, 58);
  doc.rect(0, 0, 595.28, 92, 'F');
  doc.setFillColor(201, 151, 44);
  doc.rect(0, 88, 595.28, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('ALI HAMZA', 40, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(226, 232, 240);
  doc.text('Your Money. Your Memories. Your Control.', 40, 58);
  doc.text(`Financial Statement — ${payload.periodLabel}`, 40, 74);

  doc.setTextColor(240, 199, 100);
  doc.text(`Generated: ${getKarachiDateString()} (Asia/Karachi)`, 370, 42);
  doc.setTextColor(226, 232, 240);
  doc.text(`${payload.userName} (${payload.userEmail})`, 370, 58, { maxWidth: 190 });

  // Executive KPI Summary
  doc.setTextColor(11, 29, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Executive Summary', 40, 122);

  autoTable(doc, {
    startY: 132,
    head: [['Net Balance', 'Period Income', 'Period Expenses', 'Net Cash Flow']],
    body: [
      [
        formatCurrency(totalBalance, payload.currency),
        formatCurrency(totalIncome, payload.currency),
        formatCurrency(totalExpenses, payload.currency),
        formatCurrency(totalIncome - totalExpenses, payload.currency),
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [11, 29, 58], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 10, cellPadding: 8 },
  });

  // Accounts Table
  const afterSummaryY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Accounts Breakdown', 40, afterSummaryY);

  autoTable(doc, {
    startY: afterSummaryY + 8,
    head: [['Account', 'Type', 'Institution', 'Balance']],
    body: payload.accounts.map((a) => [
      a.name,
      a.type.toUpperCase(),
      a.institution || '—',
      formatCurrency(a.balance, payload.currency),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 41, 77], textColor: 255 },
    styles: { fontSize: 9, cellPadding: 6 },
  });

  // Transactions Table
  const afterAccY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Transactions (${payload.transactions.length})`, 40, afterAccY);

  autoTable(doc, {
    startY: afterAccY + 8,
    head: [['Date', 'Title', 'Category', 'Type', 'Method', 'Amount']],
    body: payload.transactions.slice(0, 150).map((t) => [
      formatDisplayDate(t.date),
      t.title,
      t.categoryName,
      t.type.toUpperCase(),
      t.paymentMethod,
      formatCurrency(t.amount, payload.currency),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 41, 77], textColor: 255 },
    styles: { fontSize: 8.5, cellPadding: 5 },
  });

  doc.save(`ali-hamza-financial-report-${getKarachiDateString()}.pdf`);
}

function appendSheet(
  wb: ExcelJS.Workbook,
  title: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const sheet = wb.addWorksheet(title);
  sheet.addRow(headers);
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  rows.forEach((r) => sheet.addRow(r));
}

export async function exportFinanceReportExcel(payload: ReportExportPayload): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'ALI HAMZA — Personal Manager';
  wb.created = new Date();

  const totalBalance = payload.accounts
    .filter((a) => !a.isArchived)
    .reduce((sum, a) => sum + a.balance, 0);
  const totalIncome = payload.transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = payload.transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  appendSheet(
    wb,
    'Summary',
    ['Metric', 'Value'],
    [
      ['Brand', 'ALI HAMZA — Personal Manager'],
      ['Account Owner', `${payload.userName} (${payload.userEmail})`],
      ['Period', payload.periodLabel],
      ['Currency', payload.currency],
      ['Export Date (Asia/Karachi)', getKarachiDateString()],
      ['Total Balance', totalBalance],
      ['Total Income', totalIncome],
      ['Total Expenses', totalExpenses],
      ['Net Cash Flow', totalIncome - totalExpenses],
    ]
  );

  appendSheet(
    wb,
    'Accounts',
    ['Name', 'Type', 'Institution', 'Last4', 'Balance', 'Currency', 'Archived'],
    payload.accounts.map((a) => [
      a.name,
      a.type,
      a.institution || '',
      a.accountNumberLast4 || '',
      a.balance,
      a.currency,
      a.isArchived ? 'Yes' : 'No',
    ])
  );

  appendSheet(
    wb,
    'Transactions',
    ['Date', 'Title', 'Type', 'Category', 'Amount', 'PaymentMethod', 'Notes'],
    payload.transactions.map((t) => [
      t.date,
      t.title,
      t.type,
      t.categoryName,
      t.amount,
      t.paymentMethod,
      t.notes || '',
    ])
  );

  appendSheet(
    wb,
    'Transfers',
    ['Date', 'FromAccount', 'ToAccount', 'Amount', 'Fee', 'Note'],
    payload.transfers.map((tr) => [
      tr.date,
      tr.fromAccountName,
      tr.toAccountName,
      tr.amount,
      tr.fee,
      tr.note || '',
    ])
  );

  appendSheet(
    wb,
    'Budgets',
    ['Month', 'Category', 'MonthlyLimit', 'AlertThresholdPct'],
    payload.budgets.map((b) => [b.monthKey, b.categoryName, b.monthlyLimit, b.alertThresholdPct])
  );

  appendSheet(
    wb,
    'Savings Goals',
    ['Title', 'TargetAmount', 'CurrentAmount', 'TargetDate', 'Status'],
    payload.goals.map((g) => [g.title, g.targetAmount, g.currentAmount, g.targetDate, g.status])
  );

  appendSheet(
    wb,
    'Debts & Loans',
    ['Person', 'Direction', 'Principal', 'Paid', 'Remaining', 'DueDate', 'Status', 'Notes'],
    payload.debts.map((d) => [
      d.personName,
      d.direction,
      d.principalAmount,
      d.paidAmount,
      d.principalAmount - d.paidAmount,
      d.dueDate,
      d.status,
      d.notes || '',
    ])
  );

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ali-hamza-workbook-${getKarachiDateString()}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportFullBackupJson(data: {
  profile: unknown;
  accounts: FinancialAccount[];
  transactions: TransactionRecord[];
  transfers: TransferRecord[];
  budgets: BudgetRecord[];
  goals: SavingsGoal[];
  debts: DebtRecord[];
  vaultFolders: VaultFolder[];
  vaultFiles: VaultFile[];
  memories: MemoryNote[];
}): void {
  const backup = {
    brand: 'ALI HAMZA — Personal Manager',
    exportedAt: new Date().toISOString(),
    timezone: 'Asia/Karachi',
    data,
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ali-hamza-full-backup-${getKarachiDateString()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
