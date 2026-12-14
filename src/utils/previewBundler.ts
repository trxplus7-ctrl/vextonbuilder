import type { ProjectFile } from '../types/project.ts';
import { normalizeFilePath } from './projectFiles.ts';

function resolveRelativePath(baseHtmlPath: string, refPath: string): string | null {
  const cleanRef = refPath.split('?')[0].split('#')[0].trim();
  if (!cleanRef || /^(https?:|data:|blob:|mailto:|tel:|\/\/)/i.test(cleanRef)) {
    return null;
  }

  const baseDirParts = baseHtmlPath.includes('/')
    ? baseHtmlPath.split('/').slice(0, -1)
    : [];

  const combined = cleanRef.startsWith('/')
    ? cleanRef.slice(1).split('/')
    : [...baseDirParts, ...cleanRef.split('/')];

  const resolved: string[] = [];
  for (const part of combined) {
    if (!part || part === '.') continue;
    if (part === '..') {
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }

  try {
    return normalizeFilePath(resolved.join('/'));
  } catch {
    return null;
  }
}

function escapeInlineScript(js: string): string {
  return js.replace(/<\/script>/gi, '<\\/script>');
}

const PREVIEW_ERROR_BRIDGE = `
<script>
(function() {
  window.addEventListener('error', function(event) {
    try {
      window.parent.postMessage({
        type: 'vexton-preview-error',
        message: event.message || 'Runtime script error',
        source: event.filename || '',
        line: event.lineno || 0
      }, '*');
    } catch (_) {}
  });
  window.addEventListener('unhandledrejection', function(event) {
    try {
      var reason = event.reason && event.reason.message ? event.reason.message : String(event.reason || 'Unhandled promise rejection');
      window.parent.postMessage({
        type: 'vexton-preview-error',
        message: reason
      }, '*');
    } catch (_) {}
  });
})();
</script>
`;

export function buildSandboxedPreviewHtml(
  files: ProjectFile[],
  entryFile = 'index.html'
): string {
  const fileMap = new Map<string, ProjectFile>();
  for (const file of files) {
    try {
      fileMap.set(normalizeFilePath(file.path), file);
    } catch {
      // skip invalid paths
    }
  }

  let normalizedEntry = 'index.html';
  try {
    normalizedEntry = normalizeFilePath(entryFile);
  } catch {
    normalizedEntry = 'index.html';
  }

  const entry =
    fileMap.get(normalizedEntry) ||
    fileMap.get('index.html') ||
    files.find((f) => f.language === 'html' || f.path.endsWith('.html'));

  if (!entry) {
    const cssParts = files
      .filter((f) => f.language === 'css' || f.path.endsWith('.css'))
      .map((f) => f.content)
      .join('\n');
    const jsParts = files
      .filter((f) => f.language === 'javascript' || f.path.endsWith('.js'))
      .map((f) => f.content)
      .join('\n');

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>${cssParts}</style>
${PREVIEW_ERROR_BRIDGE}
</head>
<body>
<div id="app"></div>
<script>${escapeInlineScript(jsParts)}</script>
</body>
</html>`;
  }

  let html = entry.content;
  const inlinedCssPaths = new Set<string>();
  const inlinedJsPaths = new Set<string>();

  // Replace <link rel="stylesheet" href="..."> with inline <style>
  html = html.replace(
    /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*\/?>/gi,
    (match, href: string) => {
      const targetPath = resolveRelativePath(entry.path, href);
      if (targetPath && fileMap.has(targetPath)) {
        inlinedCssPaths.add(targetPath);
        return `<style data-vexton-file="${targetPath}">\n${fileMap.get(targetPath)!.content}\n</style>`;
      }
      return match;
    }
  );

  // Also handle reversed attribute order: href before rel="stylesheet"
  html = html.replace(
    /<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']stylesheet["'][^>]*\/?>/gi,
    (match, href: string) => {
      const targetPath = resolveRelativePath(entry.path, href);
      if (targetPath && fileMap.has(targetPath)) {
        inlinedCssPaths.add(targetPath);
        return `<style data-vexton-file="${targetPath}">\n${fileMap.get(targetPath)!.content}\n</style>`;
      }
      return match;
    }
  );

  // Replace <script src="..."></script> with inline <script>
  html = html.replace(
    /<script\b([^>]*)src=["']([^"']+)["']([^>]*)>\s*<\/script>/gi,
    (match, before: string, src: string, after: string) => {
      const targetPath = resolveRelativePath(entry.path, src);
      if (targetPath && fileMap.has(targetPath)) {
        inlinedJsPaths.add(targetPath);
        const attrs = `${before} ${after}`.trim();
        const isModule = /\btype=["']module["']/i.test(attrs);
        const typeAttr = isModule ? ' type="module"' : '';
        return `<script${typeAttr} data-vexton-file="${targetPath}">\n${escapeInlineScript(fileMap.get(targetPath)!.content)}\n</script>`;
      }
      return match;
    }
  );

  // Replace local SVG <img src="..."> with inline data URLs so isolated srcDoc renders local SVGs cleanly
  html = html.replace(
    /<img\b([^>]*)src=["']([^"']+)["']([^>]*)>/gi,
    (match, before: string, src: string, after: string) => {
      const targetPath = resolveRelativePath(entry.path, src);
      if (targetPath && fileMap.has(targetPath) && targetPath.endsWith('.svg')) {
        const svgContent = fileMap.get(targetPath)!.content;
        const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`;
        return `<img${before}src="${encoded}"${after}>`;
      }
      return match;
    }
  );

  // Inject any unreferenced project CSS files so styling still applies if HTML forgot the tag
  const extraCss = files
    .filter(
      (f) =>
        (f.language === 'css' || f.path.endsWith('.css')) &&
        !inlinedCssPaths.has(normalizeFilePath(f.path))
    )
    .map((f) => `<style data-vexton-file="${f.path}">\n${f.content}\n</style>`)
    .join('\n');

  if (/<head\b[^>]*>/i.test(html)) {
    html = html.replace(/<head\b[^>]*>/i, (headTag) => `${headTag}\n${PREVIEW_ERROR_BRIDGE}\n${extraCss}`);
  } else {
    html = `${PREVIEW_ERROR_BRIDGE}\n${extraCss}\n${html}`;
  }

  return html;
}
