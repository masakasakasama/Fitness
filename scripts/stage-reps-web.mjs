/**
 * This is the sole input manifest for GitHub Pages. Do not stage the git
 * checkout, Android assets, bundled snapshots, latest-weight-v1.js or data.json.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const target = resolve(process.argv[2] || '_site');
const app = {
  'index.html': 'web/index.html',
  'manifest.webmanifest': 'manifest.webmanifest',
  'training-engine-v1.js': 'training-engine-v1.js',
  'coach-logic-v2.js': 'coach-logic-v2.js',
  'record-recommendation-v1.js': 'record-recommendation-v1.js',
  'auto-rest-v1.js': 'auto-rest-v1.js',
  'daily-plan-v1.js': 'daily-plan-v1.js',
  'familiar-recommendations-v1.js': 'familiar-recommendations-v1.js',
  'long-term-growth-v1.js': 'long-term-growth-v1.js',
  'workout-flow-v1.js': 'workout-flow-v1.js',
};
const source = file => readFile(resolve(repo, file), 'utf8');
const self = await source('web/sw.js');
const migration = await source('migrate.html');
const files = await Promise.all(Object.entries(app).map(async ([output, input]) => [output, await source(input)]));
const html = files[0][1];
for (const specifier of [...html.matchAll(/<script\s+src="\.\/([^"]+)"/g)].map(m => m[1])) {
  if (!Object.hasOwn(app, specifier)) throw new Error('Non-allowlisted script: ' + specifier);
}
if (/REPS_BUNDLED_DATA|bundled-data|latest-weight-v1|ghFetchPublic|gym-tracker-gh-token/.test(html)) {
  throw new Error('Web-only entry must not read from APK snapshots, old credentials, or default remote data.');
}
const version = createHash('sha256').update(self)
  .update(JSON.stringify(files)).digest('hex').slice(0, 16);
const worker = `const APP_FILES = Object.freeze(${JSON.stringify(Object.keys(app))});\nconst RELEASE_ID = ${JSON.stringify(version)};\n` + self;

// Refuse an existing target so unlisted files can never leak into the artifact.
await mkdir(target);
await mkdir(resolve(target, 'reps'));
await writeFile(resolve(target, 'index.html'), migration);
for (const [output, content] of files) await writeFile(resolve(target, 'reps', output), content);
await writeFile(resolve(target, 'reps', 'sw.js'), worker);
console.log('Staged the unchanged root migration page with', files.length + 1, 'static REPS web files.');
