import React, { useMemo, useState } from 'react';
import { Pencil, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useWorkspaceData } from '../context/WorkspaceDataContext';
import { BLUEPRINT_LIMITS, formatDisplayDate, getKarachiDateString } from '../lib/format';
import type { MemoryNote } from '../types/domain';

export const MemoriesView: React.FC = () => {
  const { vaultFolders, memories, saveMemory, togglePinMemory, deleteMemory } = useWorkspaceData();

  const [editing, setEditing] = useState<MemoryNote | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('Focused');
  const [memoryDate, setMemoryDate] = useState(getKarachiDateString());
  const [folderId, setFolderId] = useState('root');
  const [tagsRaw, setTagsRaw] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [busy, setBusy] = useState(false);

  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('all');

  const folderMap = useMemo(() => {
    const m = new Map<string, string>();
    m.set('root', 'General Vault');
    vaultFolders.forEach((f) => m.set(f.id, f.name));
    return m;
  }, [vaultFolders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memories.filter((m) => {
      if (folderFilter !== 'all' && m.folderId !== folderFilter) return false;
      if (q) {
        const hay = `${m.title} ${m.content} ${m.mood} ${m.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [memories, search, folderFilter]);

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setMood('Focused');
    setMemoryDate(getKarachiDateString());
    setFolderId('root');
    setTagsRaw('');
    setIsPinned(false);
  };

  const startEdit = (m: MemoryNote) => {
    setEditing(m);
    setTitle(m.title);
    setContent(m.content);
    setMood(m.mood);
    setMemoryDate(m.memoryDate);
    setFolderId(m.folderId);
    setTagsRaw(m.tags.join(', '));
    setIsPinned(m.isPinned);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const parsedTags = tagsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, BLUEPRINT_LIMITS.memoryTagsMax);

    setBusy(true);
    try {
      await saveMemory({
        id: editing?.id,
        folderId,
        title,
        content,
        mood,
        memoryDate,
        tags: parsedTags,
        isPinned,
      });
      resetForm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          Personal Notes &amp; Memories
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Private journal entries, financial milestones, and personal checklists stored exclusively for your account
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editor Column */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-4 h-fit"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {editing ? 'Edit Memory' : 'Capture Note or Memory'}
            </h2>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Title
            </label>
            <input
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.memoryTitle}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Family Milestone or Property Notes"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={memoryDate}
                onChange={(e) => setMemoryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Mood / Tone
              </label>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              >
                <option value="Focused">Focused</option>
                <option value="Grateful">Grateful</option>
                <option value="Reflective">Reflective</option>
                <option value="Organized">Organized</option>
                <option value="Celebratory">Celebratory</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Folder
              </label>
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              >
                <option value="root">General Vault</option>
                {vaultFolders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="family, tax, goals"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Note / Memory Content
            </label>
            <textarea
              rows={6}
              required
              maxLength={BLUEPRINT_LIMITS.memoryContent}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write down private notes, personal milestones, or checklists..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white leading-relaxed"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="rounded border-slate-300"
            />
            Pin this note to top
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {busy ? 'Saving...' : editing ? 'Update Memory' : 'Save Memory'}
          </button>
        </form>

        {/* Memories Feed Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes, memories, or tags..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#0c172b] text-sm text-slate-900 dark:text-white"
              />
            </div>
            <select
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#0c172b] text-sm text-slate-900 dark:text-white"
            >
              <option value="all">All Folders</option>
              <option value="root">General Vault</option>
              {vaultFolders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="p-12 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] text-center text-sm text-slate-500 dark:text-slate-400">
              No personal notes or memories match your filter yet.
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((m) => (
                <article
                  key={m.id}
                  className="p-6 rounded-xl bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {m.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {formatDisplayDate(m.memoryDate)} · {m.mood} ·{' '}
                        {folderMap.get(m.folderId) || 'General Vault'}
                        {m.tags.length > 0 ? ` · ${m.tags.join(', ')}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => togglePinMemory(m)}
                        aria-label={m.isPinned ? 'Unpin memory' : 'Pin memory'}
                        className={`p-1.5 rounded cursor-pointer ${
                          m.isPinned
                            ? 'text-[#C9972C]'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                        }`}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(m)}
                        aria-label={`Edit ${m.title}`}
                        className="p-1.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMemory(m.id)}
                        aria-label={`Delete ${m.title}`}
                        className="p-1.5 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {m.content}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
