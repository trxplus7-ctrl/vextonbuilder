import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Check,
  CheckCircle2,
  Code2,
  Download,
  Eye,
  FileCode2,
  FilePlus2,
  History,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  Pencil,
  RefreshCw,
  RotateCcw,
  Save,
  Smartphone,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { ProjectFile, WebAppProject } from '../types/project.ts';
import { buildSandboxedPreviewHtml } from '../utils/previewBundler.ts';
import { inferFileLanguage, normalizeFilePath } from '../utils/projectFiles.ts';

interface EditorWorkspaceProps {
  t: Translations;
  project: WebAppProject;
  onBack: () => void;
  onRename: (name: string) => void;
  onSave: () => Promise<void>;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  onDownloadAsset: (kind: 'html' | 'css' | 'js' | 'zip') => Promise<void>;
  onUpdateFiles: (files: ProjectFile[]) => void;
  onRestoreVersion: (versionId: string) => void;
  modifyInstruction: string;
  onModifyInstructionChange: (val: string) => void;
  onApplyModification: (overrideInstruction?: string) => Promise<void>;
  isUpdating: boolean;
  modifyError: string | null;
  onFinishWebApp: () => Promise<void>;
}

type CenterViewMode = 'preview' | 'files' | 'versions';

export function EditorWorkspace({
  t,
  project,
  onBack,
  onRename,
  onSave,
  isSaving,
  hasUnsavedChanges,
  onDownloadAsset,
  onUpdateFiles,
  onRestoreVersion,
  modifyInstruction,
  onModifyInstructionChange,
  onApplyModification,
  isUpdating,
  modifyError,
  onFinishWebApp,
}: EditorWorkspaceProps) {
  const [centerMode, setCenterMode] = useState<CenterViewMode>('preview');
  const [previewNonce, setPreviewNonce] = useState(0);
  const [previewDevice, setPreviewDevice] = useState<'full' | 'mobile'>('full');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftName, setDraftName] = useState(project.name);
  const [selectedFilePath, setSelectedFilePath] = useState<string>(
    project.files[0]?.path || 'index.html'
  );
  const [isAddingFile, setIsAddingFile] = useState(false);
  const [newFilePath, setNewFilePath] = useState('');
  const [newFileError, setNewFileError] = useState<string | null>(null);
  const [previewRuntimeError, setPreviewRuntimeError] = useState<string | null>(null);

  useEffect(() => {
    setDraftName(project.name);
  }, [project.name]);

  useEffect(() => {
    if (!project.files.some((f) => f.path === selectedFilePath)) {
      setSelectedFilePath(project.files[0]?.path || 'index.html');
    }
  }, [project.files, selectedFilePath]);

  // Listen to sandboxed preview runtime errors via postMessage
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; message?: string } | null;
      if (data && data.type === 'vexton-preview-error' && typeof data.message === 'string') {
        setPreviewRuntimeError(data.message);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Clear preview error on refresh or file updates
  useEffect(() => {
    setPreviewRuntimeError(null);
  }, [previewNonce, project.files]);

  const bundledHtml = useMemo(
    () => buildSandboxedPreviewHtml(project.files, project.entryFile),
    [project.files, project.entryFile]
  );

  const selectedFile = project.files.find((f) => f.path === selectedFilePath) || project.files[0];

  const handleFileContentChange = (nextContent: string) => {
    if (!selectedFile) return;
    const nextFiles = project.files.map((f) =>
      f.path === selectedFile.path ? { ...f, content: nextContent } : f
    );
    onUpdateFiles(nextFiles);
  };

  const handleCreateFile = () => {
    setNewFileError(null);
    try {
      const normalized = normalizeFilePath(newFilePath);
      if (project.files.some((f) => f.path === normalized)) {
        setNewFileError('File already exists');
        return;
      }
      const created: ProjectFile = {
        path: normalized,
        language: inferFileLanguage(normalized),
        content: '',
      };
      onUpdateFiles([...project.files, created]);
      setSelectedFilePath(normalized);
      setNewFilePath('');
      setIsAddingFile(false);
    } catch (err) {
      setNewFileError(err instanceof Error ? err.message : 'Invalid file path');
    }
  };

  const handleDeleteFile = (pathToDelete: string) => {
    if (pathToDelete === 'index.html' || project.files.length <= 1) return;
    const remaining = project.files.filter((f) => f.path !== pathToDelete);
    onUpdateFiles(remaining);
    if (selectedFilePath === pathToDelete) {
      setSelectedFilePath(remaining[0]?.path || 'index.html');
    }
  };

  const commitRename = () => {
    if (draftName.trim()) {
      onRename(draftName.trim());
    } else {
      setDraftName(project.name);
    }
    setIsRenaming(false);
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#070913] flex flex-col h-dvh'
          : 'min-h-dvh md:h-dvh flex flex-col bg-[#070913] overflow-x-hidden'
      }
    >
      {/* Editor Top Toolbar */}
      <div className="bg-[#0B0F1E] border-b border-slate-800/90 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Back + Project Name */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={isFullscreen ? () => setIsFullscreen(false) : onBack}
            aria-label={isFullscreen ? t.editor.exitFullscreen : t.editor.back}
            className="min-h-[42px] px-3 rounded-xl bg-[#131A31] hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">
              {isFullscreen ? t.editor.exitFullscreen : t.editor.back}
            </span>
          </button>

          {isRenaming ? (
            <div className="flex items-center gap-1.5 min-w-0 flex-1 max-w-xs">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                aria-label={t.editor.renameTooltip}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename();
                  if (e.key === 'Escape') {
                    setDraftName(project.name);
                    setIsRenaming(false);
                  }
                }}
                className="min-h-[38px] w-full px-3 rounded-xl bg-[#070913] border border-cyan-400/60 text-sm text-white focus-visible:outline-none"
              />
              <button
                type="button"
                onClick={commitRename}
                aria-label={t.projects.confirm}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsRenaming(true)}
              title={t.editor.renameTooltip}
              className="min-h-[42px] px-2.5 rounded-xl hover:bg-slate-800/60 flex items-center gap-2 min-w-0 text-left transition-colors"
            >
              <span className="font-display text-sm sm:text-base font-semibold text-white truncate max-w-[160px] sm:max-w-[260px]">
                {project.name}
              </span>
              <Pencil className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            </button>
          )}

          {project.status === 'completed' && (
            <span className="hidden lg:inline text-xs font-medium text-teal-400 whitespace-nowrap">
              · {t.editor.finishedBadge}
            </span>
          )}
        </div>

        {/* Right: Save, Download, Refresh, Fullscreen */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void onSave()}
            disabled={isSaving}
            className={`min-h-[42px] px-3 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              hasUnsavedChanges
                ? 'bg-indigo-600 hover:bg-indigo-500 border-indigo-400/50 text-white'
                : 'bg-[#131A31] hover:bg-slate-800 border-slate-800 text-teal-300'
            }`}
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {isSaving ? t.editor.saving : hasUnsavedChanges ? t.editor.save : t.editor.saved}
            </span>
          </button>

          {/* Download Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDownloadOpen((prev) => !prev)}
              aria-expanded={isDownloadOpen}
              aria-haspopup="menu"
              className="min-h-[42px] px-3 rounded-xl bg-[#131A31] hover:bg-slate-800 border border-slate-800 text-slate-100 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Download className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              <span className="hidden sm:inline">{t.editor.download}</span>
            </button>

            {isDownloadOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsDownloadOpen(false)}
                  aria-hidden="true"
                />
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#0E1324] border border-slate-700/90 shadow-2xl p-1.5 z-50 space-y-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsDownloadOpen(false);
                      void onDownloadAsset('html');
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl hover:bg-slate-800 text-left text-sm text-slate-100 flex items-center gap-2.5"
                  >
                    <FileCode2 className="w-4 h-4 text-orange-400 shrink-0" aria-hidden="true" />
                    <span>{t.editor.downloadMenu.html}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsDownloadOpen(false);
                      void onDownloadAsset('css');
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl hover:bg-slate-800 text-left text-sm text-slate-100 flex items-center gap-2.5"
                  >
                    <FileCode2 className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                    <span>{t.editor.downloadMenu.css}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsDownloadOpen(false);
                      void onDownloadAsset('js');
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl hover:bg-slate-800 text-left text-sm text-slate-100 flex items-center gap-2.5"
                  >
                    <FileCode2 className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>{t.editor.downloadMenu.js}</span>
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsDownloadOpen(false);
                      void onDownloadAsset('zip');
                    }}
                    className="w-full min-h-[46px] px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600/20 to-teal-500/20 hover:from-indigo-600/35 hover:to-teal-500/35 text-left text-sm text-cyan-200 flex items-start gap-2.5"
                  >
                    <Archive className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <span className="block font-semibold">{t.editor.downloadMenu.zip}</span>
                      <span className="block text-[11px] text-slate-400">
                        {t.editor.downloadMenu.zipSubtitle}
                      </span>
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setPreviewNonce((n) => n + 1)}
            aria-label={t.editor.refreshPreview}
            title={t.editor.refreshPreview}
            className="min-h-[42px] min-w-[42px] sm:px-3 rounded-xl bg-[#131A31] hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span className="hidden lg:inline">{t.editor.refreshPreview}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            aria-label={isFullscreen ? t.editor.exitFullscreen : t.editor.fullscreen}
            title={isFullscreen ? t.editor.exitFullscreen : t.editor.fullscreen}
            className="min-h-[42px] min-w-[42px] sm:px-3 rounded-xl bg-[#131A31] hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-cyan-300" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">
              {isFullscreen ? t.editor.exitFullscreen : t.editor.fullscreen}
            </span>
          </button>
        </div>
      </div>

      {/* Sub-navigation bar: Preview | Files & Code | Versions */}
      {!isFullscreen && (
        <div className="bg-[#090D1B] border-b border-slate-800/70 px-3 sm:px-5 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 bg-[#0E1324] border border-slate-800 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setCenterMode('preview')}
              className={`min-h-[36px] px-3 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                centerMode === 'preview'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.editor.viewTabs.preview}</span>
            </button>
            <button
              type="button"
              onClick={() => setCenterMode('files')}
              className={`min-h-[36px] px-3 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                centerMode === 'files'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.editor.viewTabs.files}</span>
              <span className="text-[11px] opacity-80 tabular-nums">({project.files.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setCenterMode('versions')}
              className={`min-h-[36px] px-3 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                centerMode === 'versions'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.editor.viewTabs.versions}</span>
              <span className="text-[11px] opacity-80 tabular-nums">({project.versions.length})</span>
            </button>
          </div>

          {centerMode === 'preview' && (
            <div className="hidden md:flex items-center gap-1 bg-[#0E1324] border border-slate-800 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setPreviewDevice('full')}
                aria-label="Desktop preview"
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                  previewDevice === 'full' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                aria-label="Mobile preview"
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                  previewDevice === 'mobile' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mobile</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Runtime Preview Error Banner */}
      {previewRuntimeError && (
        <div className="bg-rose-950/60 border-b border-rose-500/40 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-rose-200 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
            <span className="font-semibold shrink-0">{t.editor.errorBannerTitle}:</span>
            <span className="truncate">{previewRuntimeError}</span>
          </div>
          <button
            type="button"
            disabled={isUpdating}
            onClick={() =>
              void onApplyModification(
                `Fix this runtime error in the application: ${previewRuntimeError}`
              )
            }
            className="min-h-[36px] px-3.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.editor.fixWithAi}</span>
          </button>
        </div>
      )}

      {/* Center Content Area */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden p-2 sm:p-4">
        {centerMode === 'preview' ? (
          <div className="flex-1 flex items-stretch justify-center min-h-0">
            <div
              className={`flex-1 min-h-[420px] rounded-2xl overflow-hidden border border-slate-800 bg-white shadow-2xl transition-all ${
                previewDevice === 'mobile' && !isFullscreen
                  ? 'max-w-[390px] w-full flex-none'
                  : 'w-full'
              }`}
            >
              <iframe
                key={`${project.id}-${previewNonce}`}
                title={`${project.name} Preview`}
                srcDoc={bundledHtml}
                sandbox="allow-scripts allow-forms allow-modals"
                className="w-full h-full min-h-[420px] border-0 bg-white block"
              />
            </div>
          </div>
        ) : centerMode === 'files' ? (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[420px]">
            {/* File Tree Sidebar */}
            <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl bg-[#0E1324] border border-slate-800 p-3 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  {t.editor.fileTreeTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingFile((v) => !v);
                    setNewFileError(null);
                  }}
                  className="min-h-[36px] px-2.5 rounded-lg bg-[#131A31] hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-medium inline-flex items-center gap-1"
                >
                  <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.editor.newFile}</span>
                </button>
              </div>

              {isAddingFile && (
                <div className="space-y-2 rounded-xl bg-[#070913] border border-slate-800 p-2.5">
                  <input
                    type="text"
                    value={newFilePath}
                    onChange={(e) => setNewFilePath(e.target.value)}
                    placeholder={t.editor.newFilePrompt}
                    aria-label={t.editor.newFilePrompt}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateFile();
                    }}
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#0E1324] border border-slate-700 text-xs font-mono text-white focus:border-cyan-400 focus-visible:outline-none"
                  />
                  {newFileError && (
                    <p className="text-[11px] text-rose-400">{newFileError}</p>
                  )}
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsAddingFile(false)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 text-slate-300 text-xs"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateFile}
                      className="min-h-[34px] px-3 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                    >
                      OK
                    </button>
                  </div>
                </div>
              )}

              <ul className="space-y-1 overflow-y-auto max-h-[340px] lg:max-h-[460px]">
                {project.files.map((file) => {
                  const active = file.path === selectedFile?.path;
                  return (
                    <li key={file.path} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedFilePath(file.path)}
                        className={`flex-1 min-h-[40px] px-3 rounded-xl text-left font-mono text-xs truncate transition-colors ${
                          active
                            ? 'bg-indigo-600/25 border border-cyan-400/40 text-cyan-200'
                            : 'text-slate-300 hover:bg-slate-800/60 border border-transparent'
                        }`}
                      >
                        {file.path}
                      </button>
                      {file.path !== 'index.html' && project.files.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteFile(file.path)}
                          aria-label={`${t.editor.deleteFile} ${file.path}`}
                          title={t.editor.deleteFile}
                          className="min-h-[40px] min-w-[38px] rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 flex items-center justify-center transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </aside>

            {/* Code Editor */}
            <div className="lg:col-span-8 xl:col-span-9 rounded-2xl bg-[#0E1324] border border-slate-800 flex flex-col overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono text-cyan-300">{selectedFile?.path}</span>
                <span className="tabular-nums">
                  {selectedFile?.content.split('\n').length ?? 0} lines
                </span>
              </div>
              <textarea
                value={selectedFile?.content ?? ''}
                onChange={(e) => handleFileContentChange(e.target.value)}
                aria-label={`Edit ${selectedFile?.path}`}
                spellCheck={false}
                className="flex-1 w-full min-h-[340px] bg-[#070913] text-slate-100 font-mono text-xs sm:text-sm p-4 focus-visible:outline-none resize-none leading-relaxed"
              />
            </div>
          </div>
        ) : (
          /* Version History Panel */
          <div className="max-w-3xl mx-auto w-full space-y-3 py-2">
            {project.versions.length === 0 ? (
              <div className="rounded-2xl bg-[#0E1324] border border-slate-800 p-8 text-center text-sm text-slate-400">
                {t.editor.noVersions}
              </div>
            ) : (
              project.versions.map((ver) => (
                <div
                  key={ver.id}
                  className="rounded-2xl bg-[#0E1324] border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{ver.label}</p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {ver.files.length} {t.projects.filesCount} ·{' '}
                      {new Date(ver.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreVersion(ver.id);
                      setCenterMode('preview');
                    }}
                    className="min-h-[42px] px-4 rounded-xl bg-slate-800 hover:bg-indigo-600 text-cyan-300 hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.editor.restoreVersion}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Bottom Modification & Finalize Dock */}
      {!isFullscreen && (
        <div className="bg-[#0B0F1E] border-t border-slate-800/90 px-3 sm:px-5 py-3 space-y-2.5">
          {/* Quick modification examples */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {t.editor.modifyExamples.map((ex) => (
              <button
                key={ex}
                type="button"
                disabled={isUpdating}
                onClick={() => onModifyInstructionChange(ex)}
                className="min-h-[34px] px-3 rounded-xl bg-[#131A31] hover:bg-slate-800 border border-slate-800 hover:border-cyan-400/40 text-xs text-slate-300 hover:text-cyan-200 whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
              >
                {ex}
              </button>
            ))}
          </div>

          {modifyError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-950/40 border border-rose-500/40 px-3 py-2 text-xs text-rose-200 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
              <span>{modifyError}</span>
            </div>
          )}

          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
            <input
              type="text"
              value={modifyInstruction}
              onChange={(e) => onModifyInstructionChange(e.target.value)}
              disabled={isUpdating}
              placeholder={t.editor.modifyPlaceholder}
              aria-label={t.editor.modifyPlaceholder}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void onApplyModification();
                }
              }}
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#070913] border border-slate-800 focus:border-cyan-400 focus-visible:outline-none text-sm text-white placeholder:text-slate-500 disabled:opacity-60"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 lg:flex lg:items-center shrink-0">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void onApplyModification()}
                className="min-h-[48px] px-5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-400 hover:brightness-110 text-white text-xs sm:text-sm font-bold tracking-wide whitespace-nowrap inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-all"
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>{t.editor.updatingButton}</span>
                  </>
                ) : (
                  <span>{t.editor.updateButton}</span>
                )}
              </button>

              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void onFinishWebApp()}
                className="min-h-[48px] px-5 rounded-xl bg-[#131A31] hover:bg-teal-950/60 border border-teal-400/40 text-teal-300 text-xs sm:text-sm font-bold tracking-wide whitespace-nowrap inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{t.editor.finishButton}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
