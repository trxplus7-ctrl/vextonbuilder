import type { FileLanguage, ProjectFile } from '../types/project.ts';

export function normalizeFilePath(rawPath: string): string {
  const cleaned = rawPath
    .trim()
    .replace(/\\/g, '/')
    .replace(/^(\.\/)+/, '')
    .replace(/^\/+/, '')
    .replace(/\/+/g, '/');

  const parts = cleaned.split('/').filter((segment) => segment !== '' && segment !== '.');
  if (parts.length === 0 || parts.some((segment) => segment === '..')) {
    throw new Error(`Invalid project file path: "${rawPath}"`);
  }
  return parts.join('/');
}

export function inferFileLanguage(path: string): FileLanguage {
  const lower = path.toLowerCase();
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.js') || lower.endsWith('.mjs') || lower.endsWith('.ts')) return 'javascript';
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.md')) return 'markdown';
  if (lower.endsWith('.svg')) return 'svg';
  return 'text';
}

export function applyFileOperations(
  existingFiles: ProjectFile[],
  updatedFiles: ProjectFile[],
  deletedPaths: string[] = []
): {
  files: ProjectFile[];
  changedPaths: string[];
  deletedPaths: string[];
} {
  const fileMap = new Map<string, ProjectFile>();
  for (const file of existingFiles) {
    const normalized = normalizeFilePath(file.path);
    fileMap.set(normalized, {
      path: normalized,
      content: file.content,
      language: file.language || inferFileLanguage(normalized),
    });
  }

  const actuallyDeleted: string[] = [];
  for (const rawDeletePath of deletedPaths) {
    try {
      const normalized = normalizeFilePath(rawDeletePath);
      if (normalized !== 'index.html' && fileMap.delete(normalized)) {
        actuallyDeleted.push(normalized);
      }
    } catch {
      // Ignore malformed delete paths from model output
    }
  }

  const changedPaths: string[] = [];
  for (const rawFile of updatedFiles) {
    const normalized = normalizeFilePath(rawFile.path);
    const nextFile: ProjectFile = {
      path: normalized,
      content: rawFile.content,
      language: rawFile.language || inferFileLanguage(normalized),
    };
    fileMap.set(normalized, nextFile);
    changedPaths.push(normalized);
  }

  const sorted = Array.from(fileMap.values()).sort((a, b) => {
    if (a.path === 'index.html') return -1;
    if (b.path === 'index.html') return 1;
    return a.path.localeCompare(b.path);
  });

  return {
    files: sorted,
    changedPaths,
    deletedPaths: actuallyDeleted,
  };
}

export function scrubSecretsForExport(content: string, path: string): string {
  let sanitized = content
    .replace(/(GEMINI_API_KEY|OPENAI_API_KEY|API_KEY|SECRET_KEY)\s*=\s*["']?(AIza[0-9A-Za-z\-_]{10,}|sk-[0-9A-Za-z\-_]{10,}|[A-Za-z0-9_\-]{24,})["']?/gi, '$1="YOUR_API_KEY_HERE"')
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, 'YOUR_API_KEY_HERE');

  if (path.toLowerCase().endsWith('.env') || path.toLowerCase().endsWith('.env.local')) {
    sanitized = sanitized
      .split('\n')
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return line;
        const eqIdx = line.indexOf('=');
        if (eqIdx === -1) return line;
        const key = line.slice(0, eqIdx).trim();
        return `${key}=""`;
      })
      .join('\n');
  }

  return sanitized;
}
