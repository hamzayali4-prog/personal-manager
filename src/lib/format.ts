export const DEFAULT_TIMEZONE = 'Asia/Karachi';
export const DEFAULT_CURRENCY = 'PKR';

export const ALLOWED_VAULT_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'pdf',
  'docx',
  'xlsx',
  'pptx',
  'txt',
] as const;

export const MAX_VAULT_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

export const BLUEPRINT_LIMITS = {
  displayName: 120,
  accountName: 80,
  categoryName: 60,
  txTitle: 120,
  txNotes: 500,
  transferNote: 300,
  goalTitle: 100,
  personName: 100,
  debtNotes: 400,
  folderName: 80,
  fileDescription: 400,
  memoryTitle: 140,
  memoryContent: 20000,
  memoryTagsMax: 10,
} as const;

export function formatCurrency(amount: number, currency = DEFAULT_CURRENCY): string {
  const safeVal = Number.isFinite(amount) ? amount : 0;
  const formattedNumber = new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Math.abs(safeVal));
  const prefix = safeVal < 0 ? `-${currency} ` : `${currency} `;
  return `${prefix}${formattedNumber}`;
}

export function getKarachiDateString(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DEFAULT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getKarachiMonthKey(date: Date = new Date()): string {
  return getKarachiDateString(date).slice(0, 7);
}

export function shiftKarachiDays(daysDelta: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysDelta);
  return getKarachiDateString(d);
}

export function formatDisplayDate(dateStr: string, timezone = DEFAULT_TIMEZONE): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('en-PK', {
    timeZone: timezone,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(dt);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function generateDocId(prefix: string): string {
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  return `${prefix}_${rand}`;
}
