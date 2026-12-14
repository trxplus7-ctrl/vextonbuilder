import { useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { WebAppProject } from '../types/project.ts';

interface SavedProjectsViewProps {
  t: Translations;
  projects: WebAppProject[];
  isSignedIn: boolean;
  hasLocalProjectsToSync: boolean;
  onSignIn: () => void;
  onSyncLocalToCloud: () => void;
  onCreateNew: () => void;
  onOpenProject: (project: WebAppProject) => void;
  onRenameProject: (projectId: string, nextName: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
}

export function SavedProjectsView({
  t,
  projects,
  isSignedIn,
  hasLocalProjectsToSync,
  onSignIn,
  onSyncLocalToCloud,
  onCreateNew,
  onOpenProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
}: SavedProjectsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = projects.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {t.projects.title}
          </h1>
          <p className="text-sm text-slate-400">{t.projects.subtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.projects.searchPlaceholder}
              aria-label={t.projects.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#0E1324] border border-slate-800 focus:border-cyan-400 focus-visible:outline-none text-sm text-white placeholder:text-slate-500"
            />
          </div>
          <button
            type="button"
            onClick={onCreateNew}
            className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-teal-500 text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:brightness-110 transition-all"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.tabs.new}</span>
          </button>
        </div>
      </div>

      {/* Cloud Sync Banner */}
      {!isSignedIn ? (
        <div className="rounded-2xl bg-[#0E1324] border border-indigo-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-slate-300">{t.projects.cloudSyncNote}</p>
          <button
            type="button"
            onClick={onSignIn}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            {t.header.signIn}
          </button>
        </div>
      ) : (
        hasLocalProjectsToSync && (
          <div className="rounded-2xl bg-[#0E1324] border border-teal-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-300">{t.projects.syncLocalNow}</p>
            <button
              type="button"
              onClick={onSyncLocalToCloud}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <CloudUpload className="w-4 h-4" aria-hidden="true" />
              <span>{t.projects.syncLocalNow}</span>
            </button>
          </div>
        )
      )}

      {/* Empty vs Populated Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#0E1324] border border-slate-800 p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            {t.projects.emptyTitle}
          </h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {t.projects.emptyBody}
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-400 text-white text-sm font-semibold hover:brightness-110 transition-all"
          >
            {t.projects.createFirst}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((project) => {
            const isRenaming = editingId === project.id;
            const isConfirmingDelete = confirmDeleteId === project.id;

            return (
              <article
                key={project.id}
                className="rounded-2xl bg-[#0E1324] border border-slate-800/90 p-5 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
              >
                <div className="space-y-2.5">
                  {isRenaming ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        aria-label={t.projects.rename}
                        className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#070913] border border-cyan-400/60 text-sm text-white focus-visible:outline-none"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && draftName.trim()) {
                            onRenameProject(project.id, draftName.trim());
                            setEditingId(null);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                      />
                      <button
                        type="button"
                        aria-label={t.projects.confirm}
                        onClick={() => {
                          if (draftName.trim()) {
                            onRenameProject(project.id, draftName.trim());
                          }
                          setEditingId(null);
                        }}
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-teal-600 text-white flex items-center justify-center"
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={t.projects.cancel}
                        onClick={() => setEditingId(null)}
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <h2 className="font-display text-lg font-semibold text-white truncate">
                      {project.name}
                    </h2>
                  )}

                  {/* Unboxed clean metadata with typographic separators */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 tabular-nums">
                    <span className={project.status === 'completed' ? 'text-teal-400 font-medium' : 'text-cyan-400 font-medium'}>
                      {project.status === 'completed'
                        ? t.projects.statusCompleted
                        : t.projects.statusDraft}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {project.files.length} {t.projects.filesCount}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {project.versions.length} {t.projects.versionsCount}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(project.updatedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-sm text-slate-300 line-clamp-2 leading-relaxed">
                    {project.description}
                  </p>
                </div>

                {/* Card Actions */}
                {isConfirmingDelete ? (
                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-rose-300">
                      {t.projects.confirmDelete}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] px-3 rounded-xl bg-slate-800 text-slate-200 text-xs font-medium"
                      >
                        {t.projects.cancel}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteProject(project.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[40px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                      >
                        {t.projects.confirm}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-800/80 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenProject(project)}
                      className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600/90 to-teal-500/90 hover:from-indigo-500 hover:to-teal-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <FolderOpen className="w-4 h-4" aria-hidden="true" />
                      <span>{t.projects.open}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(project.id);
                        setDraftName(project.name);
                      }}
                      aria-label={`${t.projects.rename} ${project.name}`}
                      title={t.projects.rename}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-[#131A31] hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDuplicateProject(project.id)}
                      aria-label={`${t.projects.duplicate} ${project.name}`}
                      title={t.projects.duplicate}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-[#131A31] hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-cyan-300 flex items-center justify-center transition-colors"
                    >
                      <Copy className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(project.id)}
                      aria-label={`${t.projects.delete} ${project.name}`}
                      title={t.projects.delete}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-[#131A31] hover:bg-rose-950/60 border border-slate-800 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
