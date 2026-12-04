import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderPlus,
  Image as ImageIcon,
  Lock,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspaceData } from '../context/WorkspaceDataContext';
import {
  ALLOWED_VAULT_EXTENSIONS,
  BLUEPRINT_LIMITS,
  formatFileSize,
  MAX_VAULT_UPLOAD_BYTES,
} from '../lib/format';
import type { VaultFile } from '../types/domain';

type PreviewState =
  | { kind: 'loading'; file: VaultFile }
  | { kind: 'image'; file: VaultFile; url: string }
  | { kind: 'pdf'; file: VaultFile; url: string }
  | { kind: 'text'; file: VaultFile; text: string }
  | { kind: 'slides'; file: VaultFile; slides: { slide: number; text: string }[] }
  | { kind: 'sheet'; file: VaultFile; sheetName: string; rows: unknown[][] }
  | { kind: 'error'; file: VaultFile; message: string };

export const DigitalVaultView: React.FC = () => {
  const { getAuthHeaders } = useAuth();
  const {
    vaultFolders,
    vaultFiles,
    createVaultFolder,
    deleteVaultFolder,
    uploadVaultFile,
    toggleStarVaultFile,
    moveVaultFile,
    deleteVaultFile,
  } = useWorkspaceData();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string>('all');
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'all' | 'images' | 'docs'>('all');
  const [search, setSearch] = useState('');

  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState('#0F294D');
  const [folderBusy, setFolderBusy] = useState(false);

  const [uploadFolderId, setUploadFolderId] = useState('root');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);

  const folderMap = useMemo(() => {
    const m = new Map<string, string>();
    m.set('root', 'General Vault');
    vaultFolders.forEach((f) => m.set(f.id, f.name));
    return m;
  }, [vaultFolders]);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vaultFiles.filter((f) => {
      if (activeFolderId !== 'all' && f.folderId !== activeFolderId) return false;
      if (onlyStarred && !f.isStarred) return false;
      const isImg = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(f.fileExt.toLowerCase());
      if (typeFilter === 'images' && !isImg) return false;
      if (typeFilter === 'docs' && isImg) return false;
      if (q) {
        const hay = `${f.fileName} ${f.description || ''} ${f.fileExt}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [vaultFiles, activeFolderId, onlyStarred, typeFilter, search]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setFolderBusy(true);
    setFeedback(null);
    try {
      await createVaultFolder({ name: newFolderName, color: newFolderColor });
      setNewFolderName('');
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Folder creation failed.' });
    } finally {
      setFolderBusy(false);
    }
  };

  const handleFileSelection = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setFeedback(null);

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!(ALLOWED_VAULT_EXTENSIONS as readonly string[]).includes(ext)) {
      setFeedback({
        type: 'error',
        text: `Unsupported file type (.${ext}). Allowed: JPG, PNG, WEBP, GIF, PDF, DOCX, XLSX, PPTX, TXT.`,
      });
      return;
    }

    if (file.size <= 0 || file.size > MAX_VAULT_UPLOAD_BYTES) {
      setFeedback({
        type: 'error',
        text: 'File size must be between 1 byte and 15 MB.',
      });
      return;
    }

    setUploading(true);
    try {
      const targetFolder = activeFolderId !== 'all' ? activeFolderId : uploadFolderId;
      await uploadVaultFile(file, targetFolder, uploadDesc);
      setUploadDesc('');
      setFeedback({ type: 'success', text: `"${file.name}" encrypted and stored in your private vault.` });
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (file: VaultFile) => {
    setFeedback(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/vault/files/${encodeURIComponent(file.storageKey)}?download=1`, {
        headers,
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Download failed.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Unable to download file.' });
    }
  };

  const closePreview = () => {
    if (preview && (preview.kind === 'image' || preview.kind === 'pdf')) {
      URL.revokeObjectURL(preview.url);
    }
    setPreview(null);
  };

  const handlePreview = async (file: VaultFile) => {
    setPreview({ kind: 'loading', file });
    try {
      const headers = await getAuthHeaders();
      const ext = file.fileExt.toLowerCase();

      if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) {
        const res = await fetch(`/api/vault/files/${encodeURIComponent(file.storageKey)}`, { headers });
        if (!res.ok) throw new Error('File unavailable in private storage.');
        const blob = await res.blob();
        setPreview({ kind: 'image', file, url: URL.createObjectURL(blob) });
        return;
      }

      if (ext === 'pdf') {
        const res = await fetch(`/api/vault/files/${encodeURIComponent(file.storageKey)}`, { headers });
        if (!res.ok) throw new Error('PDF unavailable in private storage.');
        const blob = await res.blob();
        setPreview({ kind: 'pdf', file, url: URL.createObjectURL(blob) });
        return;
      }

      const res = await fetch(`/api/vault/preview/${encodeURIComponent(file.storageKey)}`, { headers });
      const data = (await res.json()) as {
        kind?: string;
        text?: string;
        slides?: { slide: number; text: string }[];
        sheetName?: string;
        rows?: unknown[][];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Unable to preview document.');

      if (data.kind === 'slides') {
        setPreview({ kind: 'slides', file, slides: data.slides || [] });
      } else if (data.kind === 'sheet') {
        setPreview({
          kind: 'sheet',
          file,
          sheetName: data.sheetName || 'Sheet1',
          rows: data.rows || [],
        });
      } else {
        setPreview({ kind: 'text', file, text: data.text || '' });
      }
    } catch (err) {
      setPreview({
        kind: 'error',
        file,
        message: err instanceof Error ? err.message : 'Preview unavailable.',
      });
    }
  };

  const renderFileIcon = (ext: string) => {
    const lower = ext.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(lower)) {
      return <ImageIcon className="w-5 h-5 text-[#C9972C]" />;
    }
    if (lower === 'xlsx') {
      return <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
    }
    return <FileText className="w-5 h-5 text-[#0B1D3A] dark:text-[#E0B44A]" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Personal Digital Vault
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Private server-stored photos, PDFs, Word, Excel, PowerPoint, and text files (max 15 MB)
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <Lock className="w-4 h-4 text-[#C9972C]" />
          <span>Per-user private access enforced</span>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-lg border text-xs ${
            feedback.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Folder Sidebar */}
        <div className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-3">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Vault Folders
            </h2>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setActiveFolderId('all');
                  setOnlyStarred(false);
                }}
                className={`w-full px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between cursor-pointer ${
                  activeFolderId === 'all' && !onlyStarred
                    ? 'bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A]'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#12213d]'
                }`}
              >
                <span>All Vault Files</span>
                <span className="font-mono tabular-nums">{vaultFiles.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveFolderId('all');
                  setOnlyStarred(true);
                }}
                className={`w-full px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between cursor-pointer ${
                  onlyStarred
                    ? 'bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A]'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#12213d]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Star className="w-3.5 h-3.5" /> Starred Files
                </span>
                <span className="font-mono tabular-nums">
                  {vaultFiles.filter((f) => f.isStarred).length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveFolderId('root');
                  setOnlyStarred(false);
                }}
                className={`w-full px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between cursor-pointer ${
                  activeFolderId === 'root' && !onlyStarred
                    ? 'bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A]'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#12213d]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Folder className="w-3.5 h-3.5" /> General Vault
                </span>
                <span className="font-mono tabular-nums">
                  {vaultFiles.filter((f) => f.folderId === 'root').length}
                </span>
              </button>

              {vaultFolders.map((folder) => (
                <div key={folder.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFolderId(folder.id);
                      setOnlyStarred(false);
                    }}
                    className={`flex-1 px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between cursor-pointer min-w-0 ${
                      activeFolderId === folder.id && !onlyStarred
                        ? 'bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A]'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#12213d]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Folder className="w-3.5 h-3.5 shrink-0" style={{ color: folder.color }} />
                      <span className="truncate">{folder.name}</span>
                    </span>
                    <span className="font-mono tabular-nums ml-2">
                      {vaultFiles.filter((f) => f.folderId === folder.id).length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeFolderId === folder.id) setActiveFolderId('all');
                      void deleteVaultFolder(folder.id);
                    }}
                    aria-label={`Delete folder ${folder.name}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCreateFolder}
              className="pt-3 border-t border-slate-100 dark:border-[#1e3256] space-y-2"
            >
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.folderName}
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="New folder name..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-xs text-slate-900 dark:text-white"
              />
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={newFolderColor}
                  onChange={(e) => setNewFolderColor(e.target.value)}
                  aria-label="Folder color"
                  className="h-8 w-10 rounded border border-slate-200 dark:border-[#1e3256] bg-transparent cursor-pointer"
                />
                <button
                  type="submit"
                  disabled={folderBusy}
                  className="flex-1 py-2 px-3 rounded-lg border border-slate-200 dark:border-[#1e3256] text-xs font-semibold text-slate-800 dark:text-white inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  Create Folder
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Upload & File Grid */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* Upload Dropzone Card */}
          <div className="p-5 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Destination Folder
                </label>
                <select
                  value={activeFolderId !== 'all' ? activeFolderId : uploadFolderId}
                  onChange={(e) => setUploadFolderId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-xs text-slate-900 dark:text-white"
                >
                  <option value="root">General Vault</option>
                  {vaultFolders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Document Label / Description (Optional)
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.fileDescription}
                  value={uploadDesc}
                  onChange={(e) => setUploadDesc(e.target.value)}
                  placeholder="e.g. Passport Scan 2026, Tax Return FY25..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleFileSelection(e.dataTransfer.files);
              }}
              className="border border-dashed border-slate-300 dark:border-[#28406b] rounded-xl p-6 text-center bg-slate-50/60 dark:bg-[#071122]/60"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.docx,.xlsx,.pptx,.txt"
                className="hidden"
                onChange={(e) => void handleFileSelection(e.target.files)}
              />
              <Upload className="w-6 h-6 mx-auto text-[#C9972C] mb-2" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {uploading ? 'Uploading to private vault...' : 'Drop a photo or document here, or browse'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                Supports JPG, PNG, WEBP, GIF, PDF, DOCX, XLSX, PPTX, TXT · Max 15 MB
              </p>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-xs font-semibold hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                {uploading ? 'Encrypting & Storing...' : 'Choose File to Upload'}
              </button>
            </div>
          </div>

          {/* Search & Type Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vault filenames or descriptions..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#0c172b] text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]">
              {(['all', 'images', 'docs'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                    typeFilter === t
                      ? 'bg-white dark:bg-[#12213d] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t === 'all' ? 'All Files' : t === 'images' ? 'Photos' : 'Documents'}
                </button>
              ))}
            </div>
          </div>

          {/* Files List */}
          {filteredFiles.length === 0 ? (
            <div className="p-12 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No files in this view yet.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Upload documents or photos above to store them privately in your vault.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredFiles.map((file) => (
                <div
                  key={file.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-[#12213d] flex items-center justify-center shrink-0">
                        {renderFileIcon(file.fileExt)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {file.fileName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {file.fileExt.toUpperCase()} · {formatFileSize(file.sizeBytes)} ·{' '}
                          {folderMap.get(file.folderId) || 'General Vault'}
                        </p>
                        {file.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                            {file.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleStarVaultFile(file)}
                      aria-label={file.isStarred ? 'Unstar file' : 'Star file'}
                      className={`p-1.5 rounded cursor-pointer ${
                        file.isStarred
                          ? 'text-[#C9972C]'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                      }`}
                    >
                      <Star className="w-4 h-4" fill={file.isStarred ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-[#1e3256]">
                    <select
                      aria-label="Move to folder"
                      value={file.folderId}
                      onChange={(e) => moveVaultFile(file, e.target.value)}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-[11px] text-slate-700 dark:text-slate-300"
                    >
                      <option value="root">General Vault</option>
                      {vaultFolders.map((fld) => (
                        <option key={fld.id} value={fld.id}>
                          {fld.name}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handlePreview(file)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1e3256] text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(file)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1e3256] text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteVaultFile(file)}
                        aria-label={`Delete ${file.fileName}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Secure Authenticated Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-[#1e3256]">
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                  {preview.file.fileName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {preview.file.fileExt.toUpperCase()} · {formatFileSize(preview.file.sizeBytes)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(preview.file)}
                  className="px-3 py-1.5 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={closePreview}
                  aria-label="Close preview"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#12213d] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-5 bg-slate-50 dark:bg-[#071122]">
              {preview.kind === 'loading' && (
                <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
                  Decrypting and loading private preview...
                </div>
              )}

              {preview.kind === 'error' && (
                <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
                  {preview.message}
                </div>
              )}

              {preview.kind === 'image' && (
                <img
                  src={preview.url}
                  alt={preview.file.fileName}
                  className="max-h-[68vh] mx-auto rounded-lg object-contain"
                />
              )}

              {preview.kind === 'pdf' && (
                <iframe
                  src={preview.url}
                  title={preview.file.fileName}
                  className="w-full h-[68vh] rounded-lg border border-slate-200 dark:border-[#1e3256]"
                />
              )}

              {preview.kind === 'text' && (
                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 bg-white dark:bg-[#0c172b] p-5 rounded-lg border border-slate-200 dark:border-[#1e3256]">
                  {preview.text || '(Empty text document)'}
                </pre>
              )}

              {preview.kind === 'slides' && (
                <div className="space-y-4">
                  {preview.slides.length === 0 ? (
                    <p className="text-sm text-slate-500">No text slides found in presentation.</p>
                  ) : (
                    preview.slides.map((s) => (
                      <div
                        key={s.slide}
                        className="p-4 rounded-lg bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256]"
                      >
                        <p className="text-xs font-bold text-[#C9972C] mb-1.5">Slide {s.slide}</p>
                        <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                          {s.text || '(No text content on this slide)'}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {preview.kind === 'sheet' && (
                <div className="overflow-x-auto bg-white dark:bg-[#0c172b] rounded-lg border border-slate-200 dark:border-[#1e3256]">
                  <div className="px-4 py-2 border-b border-slate-200 dark:border-[#1e3256] text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Sheet: {preview.sheetName}
                  </div>
                  <table className="w-full text-left text-xs border-collapse">
                    <tbody>
                      {preview.rows.map((row, idx) => (
                        <tr
                          key={idx}
                          className="border-b border-slate-100 dark:border-[#1e3256] last:border-b-0"
                        >
                          {(row as unknown[]).map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-3 py-2 border-r border-slate-100 dark:border-[#1e3256] last:border-r-0 text-slate-800 dark:text-slate-200 font-mono"
                            >
                              {cell !== undefined && cell !== null ? String(cell) : ''}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
