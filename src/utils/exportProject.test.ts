import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { createProjectZipBlob, extractSingleAsset, sanitizeArchiveSlug } from './exportProject.ts';
import type { ProjectFile } from '../types/project.ts';

test('extractSingleAsset returns HTML, CSS, and JS independently', () => {
  const files: ProjectFile[] = [
    { path: 'index.html', content: '<html><body>Test</body></html>', language: 'html' },
    { path: 'styles/main.css', content: 'h1 { color: cyan; }', language: 'css' },
    { path: 'scripts/app.js', content: 'console.log("ready");', language: 'javascript' },
  ];

  const html = extractSingleAsset(files, 'html');
  const css = extractSingleAsset(files, 'css');
  const js = extractSingleAsset(files, 'js');

  assert.equal(html.filename, 'index.html');
  assert.ok(html.content.includes('Test'));
  assert.equal(css.filename, 'main.css');
  assert.ok(css.content.includes('color: cyan'));
  assert.equal(js.filename, 'app.js');
  assert.ok(js.content.includes('console.log("ready")'));
});

test('createProjectZipBlob packages multi-file folders and scrubs secrets', async () => {
  const { blob, filename, fileCount } = await createProjectZipBlob({
    name: 'My Cool App',
    description: 'Test project',
    files: [
      { path: 'index.html', content: '<h1>App</h1>', language: 'html' },
      { path: 'styles/main.css', content: 'body{}', language: 'css' },
      { path: 'server/index.js', content: 'const key = "AIzaSySecretKey123456789012345";', language: 'javascript' },
      { path: '.env', content: 'GEMINI_API_KEY=real_secret', language: 'text' },
    ],
  });

  assert.equal(filename, `${sanitizeArchiveSlug('My Cool App')}.zip`);
  assert.equal(fileCount, 4); // 3 project files (.env skipped) + auto-generated README.md

  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  assert.ok(zip.file('index.html'));
  assert.ok(zip.file('styles/main.css'));
  assert.ok(zip.file('server/index.js'));
  assert.ok(zip.file('README.md'));
  assert.equal(zip.file('.env'), null);

  const serverText = await zip.file('server/index.js')!.async('string');
  assert.equal(serverText.includes('AIzaSy'), false);
});
