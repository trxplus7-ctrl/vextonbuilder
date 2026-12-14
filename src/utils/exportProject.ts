import JSZip from 'jszip';
import type { ProjectFile, WebAppProject } from '../types/project.ts';
import { normalizeFilePath, scrubSecretsForExport } from './projectFiles.ts';

export function extractSingleAsset(
  files: ProjectFile[],
  kind: 'html' | 'css' | 'js'
): { filename: string; content: string; mimeType: string } {
  if (kind === 'html') {
    const htmlFile =
      files.find((f) => normalizeFilePath(f.path) === 'index.html') ||
      files.find((f) => f.language === 'html' || f.path.endsWith('.html'));
    return {
      filename: htmlFile ? normalizeFilePath(htmlFile.path).split('/').pop() || 'index.html' : 'index.html',
      content: scrubSecretsForExport(htmlFile?.content ?? '<!doctype html><html><body></body></html>', 'index.html'),
      mimeType: 'text/html;charset=utf-8',
    };
  }

  if (kind === 'css') {
    const cssFiles = files.filter((f) => f.language === 'css' || f.path.endsWith('.css'));
    if (cssFiles.length === 0) {
      return {
        filename: 'styles.css',
        content: '/* No standalone CSS files in this project */\n',
        mimeType: 'text/css;charset=utf-8',
      };
    }
    const combined = cssFiles
      .map((f) => `/* ${f.path} */\n${scrubSecretsForExport(f.content, f.path)}`)
      .join('\n\n');
    return {
      filename: cssFiles.length === 1 ? (cssFiles[0].path.split('/').pop() || 'styles.css') : 'styles.css',
      content: combined,
      mimeType: 'text/css;charset=utf-8',
    };
  }

  const jsFiles = files.filter(
    (f) => f.language === 'javascript' || f.path.endsWith('.js') || f.path.endsWith('.mjs')
  );
  if (jsFiles.length === 0) {
    return {
      filename: 'app.js',
      content: '// No standalone JavaScript files in this project\n',
      mimeType: 'application/javascript;charset=utf-8',
    };
  }
  const combined = jsFiles
    .map((f) => `// ${f.path}\n${scrubSecretsForExport(f.content, f.path)}`)
    .join('\n\n');
  return {
    filename: jsFiles.length === 1 ? (jsFiles[0].path.split('/').pop() || 'app.js') : 'app.js',
    content: combined,
    mimeType: 'application/javascript;charset=utf-8',
  };
}

export function sanitizeArchiveSlug(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9а-яё\-_\s]+/gi, '')
    .trim()
    .replace(/\s+/g, '-');
  return slug || 'vexton-webapp';
}

export async function createProjectZipBlob(project: Pick<WebAppProject, 'name' | 'description' | 'files'>): Promise<{
  blob: Blob;
  filename: string;
  fileCount: number;
}> {
  const zip = new JSZip();
  let hasServerCode = false;
  let hasReadme = false;

  for (const file of project.files) {
    const safePath = normalizeFilePath(file.path);
    if (safePath.toLowerCase().includes('server') || safePath.toLowerCase().startsWith('api/')) {
      hasServerCode = true;
    }
    if (safePath.toLowerCase() === 'readme.md') {
      hasReadme = true;
    }
    // Never include .env with real keys
    if (safePath.toLowerCase() === '.env' || safePath.toLowerCase() === '.env.local') {
      continue;
    }
    const cleanContent = scrubSecretsForExport(file.content, safePath);
    zip.file(safePath, cleanContent);
  }

  if (!hasReadme) {
    const setupNotes = [
      `# ${project.name}`,
      '',
      project.description || 'Generated with VEXTON BUILDER.',
      '',
      '## Local Setup',
      '1. Open `index.html` in a modern browser or serve the folder with any static server (`npx serve .`).',
      hasServerCode
        ? '2. For server files included in this project, install Node.js dependencies (`npm install`) and configure any required environment variables in `.env` (never commit secret API keys).'
        : '',
    ]
      .filter(Boolean)
      .join('\n');
    zip.file('README.md', setupNotes);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `${sanitizeArchiveSlug(project.name)}.zip`;
  return {
    blob,
    filename,
    fileCount: Object.keys(zip.files).filter((k) => !zip.files[k].dir).length,
  };
}

export function triggerBrowserDownload(
  filename: string,
  payload: string | Blob,
  mimeType = 'text/plain;charset=utf-8'
): void {
  const blob = payload instanceof Blob ? payload : new Blob([payload], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 250);
}
