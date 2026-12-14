import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import type { ChatMessage, ProjectFile, ProjectVersion, WebAppProject } from '../types/project.ts';

const LOCAL_PROJECTS_KEY = 'vexton_builder_local_projects_v1';
const ACTIVE_PROJECT_ID_KEY = 'vexton_builder_active_project_id_v1';

export function generateSafeId(prefix = 'id'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '');
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

function clampProjectPayload(project: WebAppProject) {
  const safeName = project.name.trim().slice(0, 120) || 'Vexton WebApp';
  const safeDesc = project.description.slice(0, 2000);
  const safeEntry = (project.entryFile || 'index.html').slice(0, 160);
  const safeFiles: ProjectFile[] = project.files.slice(0, 30).map((f) => ({
    path: f.path.slice(0, 160),
    content: f.content,
    language: f.language,
  }));
  const safeMessages: ChatMessage[] = project.messages.slice(-50).map((m) => ({
    id: m.id.slice(0, 128),
    role: m.role,
    content: m.content.slice(0, 4000),
    timestamp: m.timestamp,
    ...(m.changedPaths ? { changedPaths: m.changedPaths.slice(0, 30) } : {}),
    ...(m.deletedPaths ? { deletedPaths: m.deletedPaths.slice(0, 30) } : {}),
  }));

  return {
    safeName,
    safeDesc,
    safeEntry,
    safeFiles,
    safeMessages,
  };
}

// Local storage workspace helpers (used before sign-in)
export function loadLocalProjects(): WebAppProject[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as WebAppProject[];
  } catch {
    return [];
  }
}

export function saveLocalProjects(projects: WebAppProject[]): void {
  try {
    window.localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function getSavedActiveProjectId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_PROJECT_ID_KEY);
  } catch {
    return null;
  }
}

export function setSavedActiveProjectId(id: string | null): void {
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_PROJECT_ID_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_PROJECT_ID_KEY);
    }
  } catch {
    // ignore
  }
}

export async function ensureUserProfileDoc(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    await setDoc(
      ref,
      {
        uid: user.uid,
        email: (user.email || '').slice(0, 200),
        displayName: (user.displayName || user.email || 'Builder').slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    // If document already exists with immutable createdAt, update only mutable profile fields
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        email: (user.email || '').slice(0, 200),
        displayName: (user.displayName || user.email || 'Builder').slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    } catch {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
}

export async function fetchCloudProjects(uid: string): Promise<WebAppProject[]> {
  const path = `users/${uid}/projects`;
  try {
    const q = query(
      collection(db, 'users', uid, 'projects'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    const projects: WebAppProject[] = [];
    for (const d of snap.docs) {
      const data = d.data();
      // Load versions subcollection lazily or up to 15 latest snapshots
      let versions: ProjectVersion[] = [];
      try {
        const vQ = query(
          collection(db, 'users', uid, 'projects', d.id, 'versions'),
          where('ownerId', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(15)
        );
        const vSnap = await getDocs(vQ);
        versions = vSnap.docs.map((vd) => {
          const vData = vd.data();
          return {
            id: String(vData.id || vd.id),
            label: String(vData.label || 'Snapshot'),
            entryFile: String(vData.entryFile || 'index.html'),
            files: Array.isArray(vData.files) ? (vData.files as ProjectFile[]) : [],
            createdAt: toIsoString(vData.createdAt),
          };
        });
      } catch {
        versions = [];
      }

      projects.push({
        id: String(data.id || d.id),
        ownerId: String(data.ownerId || uid),
        name: String(data.name || 'Untitled'),
        description: String(data.description || ''),
        entryFile: String(data.entryFile || 'index.html'),
        status: data.status === 'completed' ? 'completed' : 'draft',
        files: Array.isArray(data.files) ? (data.files as ProjectFile[]) : [],
        messages: Array.isArray(data.messages) ? (data.messages as ChatMessage[]) : [],
        versions,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
        source: 'cloud',
      });
    }
    return projects;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudProject(
  uid: string,
  project: WebAppProject,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/projects/${project.id}`;
  const clamped = clampProjectPayload(project);
  const docRef = doc(db, 'users', uid, 'projects', project.id);

  try {
    if (isNew) {
      await setDoc(docRef, {
        id: project.id,
        ownerId: uid,
        name: clamped.safeName,
        description: clamped.safeDesc,
        entryFile: clamped.safeEntry,
        status: project.status,
        files: clamped.safeFiles,
        messages: clamped.safeMessages,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        name: clamped.safeName,
        description: clamped.safeDesc,
        entryFile: clamped.safeEntry,
        status: project.status,
        files: clamped.safeFiles,
        messages: clamped.safeMessages,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function saveCloudVersionSnapshot(
  uid: string,
  projectId: string,
  version: ProjectVersion
): Promise<void> {
  const path = `users/${uid}/projects/${projectId}/versions/${version.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'projects', projectId, 'versions', version.id), {
      id: version.id,
      ownerId: uid,
      projectId,
      label: version.label.slice(0, 200) || 'Snapshot',
      entryFile: version.entryFile.slice(0, 160) || 'index.html',
      files: version.files.slice(0, 30),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function renameCloudProject(uid: string, projectId: string, name: string): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'projects', projectId), {
      name: name.trim().slice(0, 120) || 'Untitled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudProject(uid: string, projectId: string): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    // Delete child version snapshots first so no orphan docs remain
    const vSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'projects', projectId, 'versions'),
        where('ownerId', '==', uid),
        limit(50)
      )
    );
    await Promise.all(vSnap.docs.map((vd) => deleteDoc(vd.ref)));
    await deleteDoc(doc(db, 'users', uid, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
