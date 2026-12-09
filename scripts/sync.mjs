#!/usr/bin/env node
// Fetch upstream affaan-m/ECC at its current tip, vendor the curated skill
// subset into vendor/ecc/skills/, and record the pin in upstream.json.
// Reproducible: re-running on the same upstream.json commit is a no-op diff.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function git(args) {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

// 1. Fetch the upstream tip (shallow, blob-on-demand to avoid pulling assets).
console.log('Fetching upstream main (shallow, blob:none)...');
git(['fetch', '--depth', '1', '--filter=blob:none', 'upstream', 'main']);

const commit = git(['rev-parse', 'FETCH_HEAD']).trim();
let version = '';
try {
  version = git(['show', 'FETCH_HEAD:VERSION']).trim();
} catch {
  console.warn('  upstream VERSION file not found; leaving version empty');
}

// 2. Read the curated manifest.
const manifest = JSON.parse(
  readFileSync(join(root, 'config', 'manifest.json'), 'utf8'),
);
const skills = manifest.skills.filter((s) => s.enabled !== false);

// 3. Vendor each skill.
const vendorRoot = join(root, 'vendor', 'ecc', 'skills');
const missing = [];
let vendored = 0;
for (const s of skills) {
  const name = s.name;
  try {
    const content = git(['show', `FETCH_HEAD:skills/${name}/SKILL.md`]);
    const dir = join(vendorRoot, name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'SKILL.md'), content);
    vendored += 1;
    console.log(`  vendored ${name}`);
  } catch {
    missing.push(name);
    console.error(`  MISSING skills/${name}/SKILL.md`);
  }
}

// 4. Record the pin. Leave the file byte-identical when the pin is unchanged so
// a scheduled sync does not open a pull request for a timestamp-only change.
const upstreamPath = join(root, 'upstream.json');
let previous = null;
try {
  previous = JSON.parse(readFileSync(upstreamPath, 'utf8'));
} catch {
  previous = null;
}
if (previous && previous.commit === commit && previous.version === version) {
  console.log(`  upstream pin unchanged (${commit.slice(0, 7)}); upstream.json left untouched`);
} else {
  const upstream = {
    repo: 'affaan-m/ECC',
    branch: 'main',
    commit,
    version,
    fetchedAt: new Date().toISOString(),
  };
  writeFileSync(upstreamPath, JSON.stringify(upstream, null, 2) + '\n');
}

console.log(
  `\nDone. commit=${commit} version=${version || '(none)'} vendored=${vendored} missing=${missing.length}`,
);
if (missing.length) {
  console.error('Missing:', missing.join(', '));
  process.exitCode = 1;
}
