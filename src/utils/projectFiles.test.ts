import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyFileOperations,
  inferFileLanguage,
  normalizeFilePath,
  scrubSecretsForExport,
} from './projectFiles.ts';

test('normalizeFilePath strips leading slashes and rejects path traversal', () => {
  assert.equal(normalizeFilePath('./styles/main.css'), 'styles/main.css');
  assert.equal(normalizeFilePath('/scripts//app.js'), 'scripts/app.js');
  assert.throws(() => normalizeFilePath('../secret.txt'));
  assert.throws(() => normalizeFilePath(''));
});

test('inferFileLanguage maps common web extensions', () => {
  assert.equal(inferFileLanguage('index.html'), 'html');
  assert.equal(inferFileLanguage('styles/theme.css'), 'css');
  assert.equal(inferFileLanguage('scripts/app.js'), 'javascript');
  assert.equal(inferFileLanguage('data/config.json'), 'json');
});

test('applyFileOperations creates, updates, and deletes files while protecting index.html', () => {
  const initial = [
    { path: 'index.html', content: '<h1>v1</h1>', language: 'html' as const },
    { path: 'styles/main.css', content: 'body{}', language: 'css' as const },
    { path: 'scripts/old.js', content: 'console.log(1)', language: 'javascript' as const },
  ];

  const result = applyFileOperations(
    initial,
    [
      { path: './styles/main.css', content: 'body{color:#fff}', language: 'css' },
      { path: 'scripts/app.js', content: 'console.log(2)', language: 'javascript' },
    ],
    ['scripts/old.js', 'index.html']
  );

  assert.equal(result.files.length, 3);
  assert.deepEqual(result.changedPaths, ['styles/main.css', 'scripts/app.js']);
  assert.deepEqual(result.deletedPaths, ['scripts/old.js']);
  assert.equal(result.files[0].path, 'index.html');
  assert.equal(result.files.find((f) => f.path === 'styles/main.css')?.content, 'body{color:#fff}');
});

test('scrubSecretsForExport removes hardcoded API key patterns', () => {
  const dirty = 'GEMINI_API_KEY="AIzaSyDummySecretValue1234567890"';
  const clean = scrubSecretsForExport(dirty, '.env');
  assert.equal(clean, 'GEMINI_API_KEY=""');
  assert.equal(
    scrubSecretsForExport('const k = "AIzaSyDummySecretValue1234567890";', 'app.js').includes('AIzaSy'),
    false
  );
});
