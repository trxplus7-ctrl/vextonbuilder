import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { CheckCircle2, X } from 'lucide-react';
import { ChatHistoryView } from './components/ChatHistoryView.tsx';
import { EditorWorkspace } from './components/EditorWorkspace.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { HeaderBar } from './components/HeaderBar.tsx';
import { HelpModal } from './components/HelpModal.tsx';
import { MobileBottomNav } from './components/MobileBottomNav.tsx';
import { NewTaskView } from './components/NewTaskView.tsx';
import { SavedProjectsView } from './components/SavedProjectsView.tsx';
import { auth, googleProvider } from './firebase.ts';
import { TRANSLATIONS } from './i18n/translations.ts';
import {
  deleteCloudProject,
  ensureUserProfileDoc,
  fetchCloudProjects,
  generateSafeId,
  getSavedActiveProjectId,
  loadLocalProjects,
  renameCloudProject,
  saveCloudProject,
  saveCloudVersionSnapshot,
  saveLocalProjects,
  setSavedActiveProjectId,
} from './services/projectStorage.ts';
import type {
  ActiveTab,
  BuildStage,
  LanguageCode,
  ProjectFile,
  ProjectVersion,
  WebAppProject,
} from './types/project.ts';
import {
  createProjectZipBlob,
  extractSingleAsset,
  triggerBrowserDownload,
} from './utils/exportProject.ts';

function BuilderApp() {
  const [language, setLanguage] = useState<LanguageCode>('ru');
  const [activeTab, setActiveTab] = useState<ActiveTab>('new');
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [projects, setProjects] = useState<WebAppProject[]>(() => loadLocalProjects());
  const [activeProjectId, setActiveProjectId] = useState<string | null>(() =>
    getSavedActiveProjectId()
  );
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  // Generation state
  const [prompt, setPrompt] = useState('');
  const [buildStage, setBuildStage] = useState<BuildStage>('idle');
  const [generateError, setGenerateError] = useState<string | null>(null);

  // Modification state
  const [modifyInstruction, setModifyInstruction] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [modifyError, setModifyError] = useState<string | null>(null);

  // Save & Toast feedback
  const [isSaving, setIsSaving] = useState(false);
  const [unsavedIds, setUnsavedIds] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const t = TRANSLATIONS[language];

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  // Keep HTML lang attribute synchronized
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Auth readiness gate and cloud project loading
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          await ensureUserProfileDoc(nextUser);
          const cloudProjects = await fetchCloudProjects(nextUser.uid);
          setProjects(cloudProjects);
          const savedId = getSavedActiveProjectId();
          if (savedId && !cloudProjects.some((p) => p.id === savedId)) {
            setActiveProjectId(cloudProjects[0]?.id ?? null);
          }
        } catch (err) {
          console.error('Failed to load cloud projects:', err);
        }
      } else {
        const local = loadLocalProjects();
        setProjects(local);
        const savedId = getSavedActiveProjectId();
        if (savedId && !local.some((p) => p.id === savedId)) {
          setActiveProjectId(local[0]?.id ?? null);
        }
      }
    });
    return unsub;
  }, []);

  // Persist local projects whenever guest mode projects change
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      saveLocalProjects(projects);
    }
  }, [projects, user, authReady]);

  useEffect(() => {
    setSavedActiveProjectId(activeProjectId);
  }, [activeProjectId]);

  const activeProject = projects.find((p) => p.id === activeProjectId) || null;
  const localProjectsWaiting = user ? loadLocalProjects() : [];

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sign-in cancelled');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsEditorOpen(false);
    setActiveProjectId(null);
  };

  const persistProject = async (project: WebAppProject, isNew: boolean) => {
    if (user) {
      await saveCloudProject(user.uid, project, isNew);
    }
  };

  const handleSyncLocalToCloud = async () => {
    if (!user) return;
    const locals = loadLocalProjects();
    if (locals.length === 0) return;

    for (const lp of locals) {
      const migrated: WebAppProject = {
        ...lp,
        ownerId: user.uid,
        source: 'cloud',
      };
      const existsInCloud = projects.some((cp) => cp.id === migrated.id);
      await saveCloudProject(user.uid, migrated, !existsInCloud);
      for (const ver of migrated.versions.slice(0, 5)) {
        await saveCloudVersionSnapshot(user.uid, migrated.id, ver).catch(() => {});
      }
    }

    const refreshed = await fetchCloudProjects(user.uid);
    setProjects(refreshed);
    saveLocalProjects([]);
    showToast(language === 'ru' ? 'Локальные проекты перенесены в облако' : 'Local projects synced to cloud');
  };

  const handleCreateWebApp = async () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      setGenerateError(t.errors.emptyPrompt);
      return;
    }

    setGenerateError(null);
    setBuildStage('analyzing');

    // Step progression timer for visual stage clarity while waiting on real Gemini API
    const t1 = setTimeout(() => setBuildStage((s) => (s === 'analyzing' ? 'generating' : s)), 900);
    const t2 = setTimeout(() => setBuildStage((s) => (s === 'generating' ? 'assembling' : s)), 2800);

    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          language,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || t.errors.requestFailed);
      }

      setBuildStage('previewing');

      const now = new Date().toISOString();
      const projectId = generateSafeId('proj');
      const newProject: WebAppProject = {
        id: projectId,
        ownerId: user?.uid || 'local',
        name: data.projectName || 'Vexton WebApp',
        description: trimmed,
        entryFile: data.entryFile || 'index.html',
        status: 'draft',
        files: data.files as ProjectFile[],
        messages: [
          {
            id: generateSafeId('msg'),
            role: 'user',
            content: trimmed,
            timestamp: now,
          },
          {
            id: generateSafeId('msg'),
            role: 'assistant',
            content: data.summary,
            timestamp: now,
            changedPaths: (data.files as ProjectFile[]).map((f) => f.path),
          },
        ],
        versions: [],
        createdAt: now,
        updatedAt: now,
        source: user ? 'cloud' : 'local',
      };

      setProjects((prev) => [newProject, ...prev]);
      setActiveProjectId(newProject.id);
      setIsEditorOpen(true);
      setPrompt('');

      await persistProject(newProject, true);
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : t.errors.requestFailed);
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      setBuildStage('idle');
    }
  };

  const handleApplyModification = async (overrideInstruction?: string) => {
    if (!activeProject) return;
    const instructionText = (overrideInstruction ?? modifyInstruction).trim();
    if (!instructionText) {
      setModifyError(t.errors.emptyInstruction);
      return;
    }

    setModifyError(null);
    setIsUpdating(true);

    try {
      const response = await fetch('/api/ai/modify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: instructionText,
          currentFiles: activeProject.files,
          chatHistory: activeProject.messages,
          projectName: activeProject.name,
          language,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || t.errors.requestFailed);
      }

      const now = new Date().toISOString();
      // Snapshot previous working version before applying AI update
      const snapshot: ProjectVersion = {
        id: generateSafeId('ver'),
        label: instructionText.slice(0, 80),
        entryFile: activeProject.entryFile,
        files: activeProject.files.map((f) => ({ ...f })),
        createdAt: now,
      };

      const updatedProject: WebAppProject = {
        ...activeProject,
        status: 'draft',
        files: data.files as ProjectFile[],
        versions: [snapshot, ...activeProject.versions].slice(0, 15),
        messages: [
          ...activeProject.messages,
          {
            id: generateSafeId('msg'),
            role: 'user' as const,
            content: instructionText,
            timestamp: now,
          },
          {
            id: generateSafeId('msg'),
            role: 'assistant' as const,
            content: String(data.summary || ''),
            timestamp: now,
            changedPaths: data.changedPaths as string[] | undefined,
            deletedPaths: data.deletedPaths as string[] | undefined,
          },
        ].slice(-50),
        updatedAt: now,
      };

      setProjects((prev) =>
        prev.map((p) => (p.id === updatedProject.id ? updatedProject : p))
      );
      if (!overrideInstruction) {
        setModifyInstruction('');
      }

      if (user) {
        await saveCloudProject(user.uid, updatedProject, false);
        await saveCloudVersionSnapshot(user.uid, updatedProject.id, snapshot);
      }
      setUnsavedIds((prev) => ({ ...prev, [updatedProject.id]: false }));
    } catch (err) {
      setModifyError(err instanceof Error ? err.message : t.errors.requestFailed);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSaveProject = async () => {
    if (!activeProject) return;
    setIsSaving(true);
    try {
      const updated: WebAppProject = {
        ...activeProject,
        updatedAt: new Date().toISOString(),
      };
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      if (user) {
        await saveCloudProject(user.uid, updated, false);
      } else {
        saveLocalProjects(
          projects.map((p) => (p.id === updated.id ? updated : p))
        );
      }
      setUnsavedIds((prev) => ({ ...prev, [updated.id]: false }));
      showToast(t.editor.saved);
    } finally {
      setIsSaving(false);
    }
  };

  const handleFinishWebApp = async () => {
    if (!activeProject) return;
    setIsSaving(true);
    try {
      const completed: WebAppProject = {
        ...activeProject,
        status: 'completed',
        updatedAt: new Date().toISOString(),
      };
      setProjects((prev) => prev.map((p) => (p.id === completed.id ? completed : p)));
      if (user) {
        await saveCloudProject(user.uid, completed, false);
      }
      setUnsavedIds((prev) => ({ ...prev, [completed.id]: false }));
      showToast(`${completed.name} — ${t.editor.finishedBadge}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateFiles = (nextFiles: ProjectFile[]) => {
    if (!activeProject) return;
    const updated: WebAppProject = {
      ...activeProject,
      files: nextFiles,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setUnsavedIds((prev) => ({ ...prev, [updated.id]: true }));
  };

  const handleRestoreVersion = (versionId: string) => {
    if (!activeProject) return;
    const target = activeProject.versions.find((v) => v.id === versionId);
    if (!target) return;

    const now = new Date().toISOString();
    const currentSnapshot: ProjectVersion = {
      id: generateSafeId('ver'),
      label: `Before restore (${new Date().toLocaleTimeString()})`,
      entryFile: activeProject.entryFile,
      files: activeProject.files.map((f) => ({ ...f })),
      createdAt: now,
    };

    const restored: WebAppProject = {
      ...activeProject,
      entryFile: target.entryFile,
      files: target.files.map((f) => ({ ...f })),
      versions: [currentSnapshot, ...activeProject.versions].slice(0, 15),
      updatedAt: now,
    };

    setProjects((prev) => prev.map((p) => (p.id === restored.id ? restored : p)));
    setUnsavedIds((prev) => ({ ...prev, [restored.id]: true }));
    showToast(language === 'ru' ? 'Версия восстановлена' : 'Version restored');
  };

  const handleRenameProject = async (projectId: string, nextName: string) => {
    const clean = nextName.trim().slice(0, 120);
    if (!clean) return;
    const now = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, name: clean, updatedAt: now } : p))
    );
    if (user) {
      await renameCloudProject(user.uid, projectId, clean);
    }
  };

  const handleDuplicateProject = async (projectId: string) => {
    const original = projects.find((p) => p.id === projectId);
    if (!original) return;
    const now = new Date().toISOString();
    const copyName =
      language === 'ru' ? `${original.name} (копия)` : `${original.name} (Copy)`;
    const copyProject: WebAppProject = {
      ...original,
      id: generateSafeId('proj'),
      ownerId: user?.uid || 'local',
      name: copyName.slice(0, 120),
      files: original.files.map((f) => ({ ...f })),
      messages: original.messages.map((m) => ({ ...m })),
      versions: [],
      createdAt: now,
      updatedAt: now,
    };
    setProjects((prev) => [copyProject, ...prev]);
    if (user) {
      await saveCloudProject(user.uid, copyProject, true);
    }
    showToast(copyProject.name);
  };

  const handleDeleteProject = async (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
      setIsEditorOpen(false);
    }
    if (user) {
      await deleteCloudProject(user.uid, projectId);
    }
  };

  const handleDownloadAsset = async (kind: 'html' | 'css' | 'js' | 'zip') => {
    if (!activeProject) return;
    if (kind === 'zip') {
      const { blob, filename } = await createProjectZipBlob(activeProject);
      triggerBrowserDownload(filename, blob, 'application/zip');
      showToast(filename);
      return;
    }
    const asset = extractSingleAsset(activeProject.files, kind);
    triggerBrowserDownload(asset.filename, asset.content, asset.mimeType);
    showToast(asset.filename);
  };

  return (
    <div className="min-h-screen bg-[#070913] text-slate-100 flex flex-col">
      {!isEditorOpen && (
        <HeaderBar
          t={t}
          language={language}
          onToggleLanguage={setLanguage}
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setIsEditorOpen(false);
          }}
          onOpenHelp={() => setIsHelpOpen(true)}
          user={user}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          projectsCount={projects.length}
          hasActiveProject={Boolean(activeProject)}
        />
      )}

      <main className={isEditorOpen ? 'flex-1 flex flex-col' : 'flex-1 pb-20 md:pb-8'}>
        {isEditorOpen && activeProject ? (
          <EditorWorkspace
            t={t}
            project={activeProject}
            onBack={() => setIsEditorOpen(false)}
            onRename={(nextName) => void handleRenameProject(activeProject.id, nextName)}
            onSave={handleSaveProject}
            isSaving={isSaving}
            hasUnsavedChanges={Boolean(unsavedIds[activeProject.id])}
            onDownloadAsset={handleDownloadAsset}
            onUpdateFiles={handleUpdateFiles}
            onRestoreVersion={handleRestoreVersion}
            modifyInstruction={modifyInstruction}
            onModifyInstructionChange={setModifyInstruction}
            onApplyModification={handleApplyModification}
            isUpdating={isUpdating}
            modifyError={modifyError}
            onFinishWebApp={handleFinishWebApp}
          />
        ) : activeTab === 'new' ? (
          <NewTaskView
            t={t}
            prompt={prompt}
            onPromptChange={(val) => {
              setPrompt(val);
              if (generateError) setGenerateError(null);
            }}
            onCreateWebApp={() => void handleCreateWebApp()}
            buildStage={buildStage}
            errorMessage={generateError}
            activeProject={activeProject}
            onOpenActiveEditor={() => setIsEditorOpen(true)}
          />
        ) : activeTab === 'chat' ? (
          <ChatHistoryView
            t={t}
            project={activeProject}
            modifyInstruction={modifyInstruction}
            onModifyInstructionChange={setModifyInstruction}
            onApplyModification={() => void handleApplyModification()}
            isUpdating={isUpdating}
            onGoToNew={() => setActiveTab('new')}
            onOpenPreview={() => setIsEditorOpen(true)}
          />
        ) : (
          <SavedProjectsView
            t={t}
            projects={projects}
            isSignedIn={Boolean(user)}
            hasLocalProjectsToSync={localProjectsWaiting.length > 0}
            onSignIn={() => void handleSignIn()}
            onSyncLocalToCloud={() => void handleSyncLocalToCloud()}
            onCreateNew={() => setActiveTab('new')}
            onOpenProject={(proj) => {
              setActiveProjectId(proj.id);
              setIsEditorOpen(true);
            }}
            onRenameProject={(id, name) => void handleRenameProject(id, name)}
            onDuplicateProject={(id) => void handleDuplicateProject(id)}
            onDeleteProject={(id) => void handleDeleteProject(id)}
          />
        )}
      </main>

      {!isEditorOpen && (
        <MobileBottomNav
          t={t}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          projectsCount={projects.length}
        />
      )}

      <HelpModal t={t} isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-2xl bg-[#0E1324] border border-teal-400/40 px-4 py-3 shadow-2xl flex items-center gap-2.5 text-sm text-teal-200"
        >
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Close notification"
            className="text-slate-400 hover:text-white ml-1"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BuilderApp />
    </ErrorBoundary>
  );
}
