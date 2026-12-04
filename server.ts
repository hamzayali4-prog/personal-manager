import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import JSZip from 'jszip';
import ExcelJS from 'exceljs';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from './src/lib/firebase-admin.ts';

interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

interface StoredFileMeta {
  ownerUid: string;
  fileName: string;
  mimeType: string;
  fileExt: string;
  sizeBytes: number;
  uploadedAt: string;
}

const PORT = 3000;
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const VAULT_ROOT = path.resolve(process.cwd(), '.private_vault');

const ALLOWED_EXTENSIONS = new Set([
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
]);

const ALLOWED_MIME_TYPES: Record<string, string[]> = {
  jpg: ['image/jpeg', 'image/pjpeg'],
  jpeg: ['image/jpeg', 'image/pjpeg'],
  png: ['image/png'],
  webp: ['image/webp'],
  gif: ['image/gif'],
  pdf: ['application/pdf'],
  docx: [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/octet-stream',
  ],
  xlsx: [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/octet-stream',
  ],
  pptx: [
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/octet-stream',
  ],
  txt: ['text/plain', 'text/markdown', 'text/csv', 'application/octet-stream'],
};

const CANONICAL_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain; charset=utf-8',
};

function isValidUid(uid: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(uid);
}

function isValidStorageKey(key: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key);
}

function getConfinedUserPath(uid: string, storageKey?: string): string {
  if (!isValidUid(uid)) {
    throw new Error('Invalid user identifier');
  }
  const userDir = path.resolve(VAULT_ROOT, uid);
  if (!userDir.startsWith(VAULT_ROOT + path.sep)) {
    throw new Error('Invalid vault directory boundary');
  }
  if (!storageKey) {
    return userDir;
  }
  if (!isValidStorageKey(storageKey)) {
    throw new Error('Invalid storage key');
  }
  const targetPath = path.resolve(userDir, storageKey);
  if (!targetPath.startsWith(userDir + path.sep)) {
    throw new Error('Path traversal attempt rejected');
  }
  return targetPath;
}

function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName).replace(/[^\w.\- ()]/g, '_').trim();
  return (base || 'document').slice(0, 180);
}

async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token missing' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email_verified) {
      res.status(403).json({ error: 'Please verify your email address before accessing vault storage.' });
      return;
    }
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication session' });
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

function extractXmlText(xml: string): string {
  return xml
    .replace(/<w:p[^>]*>/g, '\n')
    .replace(/<a:p[^>]*>/g, '\n')
    .replace(/<w:tab\/>/g, '\t')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function startServer() {
  await fs.mkdir(VAULT_ROOT, { recursive: true });

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers safe for iframe hosting
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please wait a moment and try again.' },
  });

  const uploadLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Upload rate limit reached. Please wait a few minutes.' },
  });

  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'ali-hamza-manager', timestamp: new Date().toISOString() });
  });

  // Upload a private file into user-confined server storage
  app.post(
    '/api/vault/upload',
    requireAuth,
    uploadLimiter,
    upload.single('file'),
    async (req: AuthRequest, res: Response) => {
      try {
        const uid = req.user!.uid;
        const file = req.file;
        if (!file) {
          res.status(400).json({ error: 'No file provided.' });
          return;
        }

        const safeName = sanitizeFilename(file.originalname);
        const dotIdx = safeName.lastIndexOf('.');
        const fileExt = dotIdx >= 0 ? safeName.slice(dotIdx + 1).toLowerCase() : '';

        if (!ALLOWED_EXTENSIONS.has(fileExt)) {
          res.status(400).json({
            error: 'Unsupported file type. Allowed: JPG, PNG, WEBP, GIF, PDF, DOCX, XLSX, PPTX, TXT.',
          });
          return;
        }

        const allowedMimes = ALLOWED_MIME_TYPES[fileExt] || [];
        if (file.mimetype && !allowedMimes.includes(file.mimetype.toLowerCase())) {
          res.status(400).json({
            error: `File MIME type (${file.mimetype}) does not match .${fileExt} extension.`,
          });
          return;
        }

        if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
          res.status(400).json({ error: 'File size must be between 1 byte and 15 MB.' });
          return;
        }

        const storageKey = crypto.randomUUID();
        const userDir = getConfinedUserPath(uid);
        await fs.mkdir(userDir, { recursive: true });

        const filePath = getConfinedUserPath(uid, storageKey);
        const metaPath = `${filePath}.meta.json`;
        const canonicalMime = CANONICAL_MIME[fileExt] || 'application/octet-stream';

        const meta: StoredFileMeta = {
          ownerUid: uid,
          fileName: safeName,
          mimeType: canonicalMime,
          fileExt,
          sizeBytes: file.size,
          uploadedAt: new Date().toISOString(),
        };

        await fs.writeFile(filePath, file.buffer, { mode: 0o600 });
        await fs.writeFile(metaPath, JSON.stringify(meta, null, 2), { mode: 0o600 });

        res.status(201).json({
          storageKey,
          fileName: safeName,
          mimeType: canonicalMime,
          fileExt,
          sizeBytes: file.size,
        });
      } catch (error) {
        console.error('Vault upload error:', error);
        res.status(500).json({ error: 'Failed to store uploaded file securely.' });
      }
    }
  );

  // Download or preview a private file owned strictly by the authenticated user
  app.get('/api/vault/files/:storageKey', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const storageKey = String(req.params.storageKey || '');
      if (!isValidStorageKey(storageKey)) {
        res.status(400).json({ error: 'Invalid file identifier.' });
        return;
      }

      const filePath = getConfinedUserPath(uid, storageKey);
      const metaPath = `${filePath}.meta.json`;

      let metaRaw: string;
      try {
        metaRaw = await fs.readFile(metaPath, 'utf8');
      } catch {
        res.status(404).json({ error: 'File not found in private storage.' });
        return;
      }

      const meta = JSON.parse(metaRaw) as StoredFileMeta;
      if (meta.ownerUid !== uid) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }

      const buffer = await fs.readFile(filePath);
      const isDownload = req.query.download === '1';
      const safeName = sanitizeFilename(meta.fileName);

      res.setHeader('Content-Type', meta.mimeType);
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Disposition',
        `${isDownload ? 'attachment' : 'inline'}; filename="${safeName}"`
      );
      res.send(buffer);
    } catch (error) {
      console.error('Vault file retrieval error:', error);
      res.status(500).json({ error: 'Unable to retrieve file.' });
    }
  });

  // Extract safe structured preview for TXT, DOCX, PPTX, and XLSX
  app.get('/api/vault/preview/:storageKey', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const storageKey = String(req.params.storageKey || '');
      if (!isValidStorageKey(storageKey)) {
        res.status(400).json({ error: 'Invalid file identifier.' });
        return;
      }

      const filePath = getConfinedUserPath(uid, storageKey);
      const metaPath = `${filePath}.meta.json`;

      let metaRaw: string;
      try {
        metaRaw = await fs.readFile(metaPath, 'utf8');
      } catch {
        res.status(404).json({ error: 'File not found.' });
        return;
      }

      const meta = JSON.parse(metaRaw) as StoredFileMeta;
      if (meta.ownerUid !== uid) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }

      const buffer = await fs.readFile(filePath);
      const ext = meta.fileExt.toLowerCase();

      if (ext === 'txt') {
        const text = buffer.toString('utf8').slice(0, 100000);
        res.json({ kind: 'text', text });
        return;
      }

      if (ext === 'docx') {
        const zip = await JSZip.loadAsync(buffer);
        const docXml = await zip.file('word/document.xml')?.async('string');
        const text = docXml ? extractXmlText(docXml).slice(0, 100000) : 'No readable text found in document.';
        res.json({ kind: 'text', text });
        return;
      }

      if (ext === 'pptx') {
        const zip = await JSZip.loadAsync(buffer);
        const slideNames = Object.keys(zip.files)
          .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
          .sort((a, b) => {
            const numA = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
            const numB = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
            return numA - numB;
          });
        const slides: { slide: number; text: string }[] = [];
        for (let i = 0; i < slideNames.length; i += 1) {
          const xml = await zip.file(slideNames[i])?.async('string');
          slides.push({
            slide: i + 1,
            text: xml ? extractXmlText(xml) : '',
          });
        }
        res.json({ kind: 'slides', slides });
        return;
      }

      if (ext === 'xlsx') {
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
        const firstSheet = workbook.worksheets[0];
        const rows: unknown[][] = [];
        if (firstSheet) {
          firstSheet.eachRow((row, rowNum) => {
            if (rowNum <= 60) {
              const vals = Array.isArray(row.values) ? row.values.slice(1) : [];
              rows.push(
                vals.map((v) =>
                  v && typeof v === 'object' && 'result' in v ? (v as { result: unknown }).result : v
                )
              );
            }
          });
        }
        res.json({ kind: 'sheet', sheetName: firstSheet?.name || 'Sheet1', rows });
        return;
      }

      res.json({ kind: 'binary', mimeType: meta.mimeType });
    } catch (error) {
      console.error('Vault preview error:', error);
      res.status(500).json({ error: 'Unable to generate file preview.' });
    }
  });

  // Delete a private file owned by the authenticated user
  app.delete('/api/vault/files/:storageKey', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const storageKey = String(req.params.storageKey || '');
      if (!isValidStorageKey(storageKey)) {
        res.status(400).json({ error: 'Invalid file identifier.' });
        return;
      }

      const filePath = getConfinedUserPath(uid, storageKey);
      const metaPath = `${filePath}.meta.json`;

      try {
        const metaRaw = await fs.readFile(metaPath, 'utf8');
        const meta = JSON.parse(metaRaw) as StoredFileMeta;
        if (meta.ownerUid !== uid) {
          res.status(403).json({ error: 'Access denied.' });
          return;
        }
      } catch {
        // File already removed from disk; allow Firestore metadata cleanup
        res.json({ ok: true, deleted: false });
        return;
      }

      await fs.unlink(filePath).catch(() => undefined);
      await fs.unlink(metaPath).catch(() => undefined);
      res.json({ ok: true, deleted: true });
    } catch (error) {
      console.error('Vault delete error:', error);
      res.status(500).json({ error: 'Failed to delete file from private storage.' });
    }
  });

  // Multer & API error handler
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'File exceeds the 15 MB upload limit.' });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ALI HAMZA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup failure:', err);
  process.exit(1);
});
