import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSandboxedPreviewHtml } from './previewBundler.ts';
import type { ProjectFile } from '../types/project.ts';

test('buildSandboxedPreviewHtml inlines linked CSS, JS, and error bridge', () => {
  const files: ProjectFile[] = [
    {
      path: 'index.html',
      language: 'html',
      content: `<!doctype html><html><head><link rel="stylesheet" href="./styles/main.css"></head><body><button id="btn">Go</button><script src="./scripts/app.js"></script></body></html>`,
    },
    {
      path: 'styles/main.css',
      language: 'css',
      content: 'body { background: #111; }',
    },
    {
      path: 'scripts/app.js',
      language: 'javascript',
      content: 'const x = "</script>"; console.log(x);',
    },
  ];

  const bundled = buildSandboxedPreviewHtml(files, 'index.html');
  assert.ok(bundled.includes('body { background: #111; }'));
  assert.ok(bundled.includes('data-vexton-file="styles/main.css"'));
  assert.ok(bundled.includes('data-vexton-file="scripts/app.js"'));
  assert.ok(bundled.includes('<\\/script>'));
  assert.ok(bundled.includes('vexton-preview-error'));
});

test('buildSandboxedPreviewHtml injects unreferenced CSS files as fallback', () => {
  const files: ProjectFile[] = [
    { path: 'index.html', language: 'html', content: '<head></head><body>Hi</body>' },
    { path: 'styles/extra.css', language: 'css', content: '.card { padding: 12px; }' },
  ];
  const bundled = buildSandboxedPreviewHtml(files);
  assert.ok(bundled.includes('.card { padding: 12px; }'));
});
