import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

test('Pages stages only the root helper and privacy-safe Web files', t => {
  const dir = mkdtempSync(join(tmpdir(), 'reps-pages-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const out = join(dir, 'pages');
  const stage = fileURLToPath(new URL('./stage-reps-web.mjs', import.meta.url));
  execFileSync(process.execPath, [stage, out]);
  assert.deepEqual(readdirSync(out).sort(), ['index.html', 'reps']);
  assert.deepEqual(readdirSync(join(out, 'reps')).sort(), [
    'auto-rest-v1.js', 'coach-logic-v2.js', 'daily-plan-v1.js',
    'familiar-recommendations-v1.js', 'index.html', 'long-term-growth-v1.js',
    'manifest.webmanifest', 'record-recommendation-v1.js', 'sw.js',
    'training-engine-v1.js', 'workout-flow-v1.js',
  ]);
  assert.deepEqual(readFileSync(join(out, 'index.html')), readFileSync(new URL('../migrate.html', import.meta.url)));
  const ui = readFileSync(join(out, 'reps', 'index.html'), 'utf8');
  assert.match(ui, /const STORAGE_KEY = 'gym-tracker-v1'/);
  assert.match(ui, /const TOKEN_KEY = 'reps-web-gh-token'/);
  assert.doesNotMatch(ui, /latest-weight-v1|bundled-data|REPS_BUNDLED_DATA|ghFetchPublic|\.android/);
  const sw = readFileSync(join(out, 'reps', 'sw.js'), 'utf8');
  assert.doesNotMatch(sw, /data\.json|\.\.\/|bundled-data|latest-weight/);
  assert.match(sw, /names\.filter\(name => name\.startsWith\(cachePrefix\)/);
  assert.match(ui, /class="web-badge">WEB/);
  assert.throws(() => execFileSync(process.execPath, [stage, out], { stdio: 'pipe' }), /EEXIST/);
});
