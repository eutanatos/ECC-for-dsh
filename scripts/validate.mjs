#!/usr/bin/env node
// Validate every adapted skill under .agents/skills/ against the DSH skill
// contract and the adaptation's no-Claude-leftovers rule.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(
  readFileSync(join(root, 'config', 'manifest.json'), 'utf8'),
);
const outRoot = join(root, '.agents', 'skills');

// Hard failures: unambiguous Claude-Code artifacts that the transform must remove.
const HARD_FORBIDDEN = [
  { re: /~\/\.claude/, label: '~/.claude' },
  { re: /CLAUDE_CONFIG_DIR|CLAUDE_PLUGIN_ROOT|CLAUDE_PACKAGE_MANAGER/, label: 'CLAUDE_* env' },
  { re: /\.claude\//, label: '.claude/' },
  { re: /npx ecc-/, label: 'npx ecc-*' },
  { re: /\becc@ecc\b/, label: 'ecc@ecc' },
  { re: /install\.sh/, label: 'install.sh' },
  { re: /PostToolUse/, label: 'PostToolUse' },
];
// Warnings: worth reviewing but not automatically fatal.
const WARN = [
  { re: /\bClaude\b/, label: 'Claude' },
  { re: /(?<![\w/])\/(plan|verify|tdd|review)\b/, label: 'slash command' },
];

let errors = 0;
let warnings = 0;
const enabled = manifest.skills.filter((s) => s.enabled !== false);
const seen = new Set();

for (const entry of enabled) {
  const file = join(outRoot, entry.name, 'SKILL.md');
  if (!existsSync(file)) {
    console.error(`[MISSING] ${entry.name}`);
    errors += 1;
    continue;
  }
  const raw = readFileSync(file, 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) {
    console.error(`[NO-FRONTMATTER] ${entry.name}`);
    errors += 1;
    continue;
  }
  let fm;
  try {
    fm = parse(m[1]);
  } catch (e) {
    console.error(`[BAD-YAML] ${entry.name}: ${e.message}`);
    errors += 1;
    continue;
  }
  const name = fm?.name;
  if (!name) {
    console.error(`[NO-NAME] ${entry.name}`);
    errors += 1;
    continue;
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) {
    console.error(`[BAD-NAME] ${entry.name}: "${name}" is not kebab-case`);
    errors += 1;
  }
  if (name !== entry.name) {
    console.error(`[NAME-MISMATCH] dir=${entry.name} frontmatter=${name}`);
    errors += 1;
  }
  if (seen.has(name)) {
    console.error(`[DUPLICATE] ${name}`);
    errors += 1;
  }
  seen.add(name);
  if (!fm.description || !String(fm.description).trim()) {
    console.error(`[NO-DESCRIPTION] ${name}`);
    errors += 1;
  }
  const body = raw.slice(m[0].length);
  for (const { re, label } of HARD_FORBIDDEN) {
    if (re.test(body)) {
      console.error(`[FORBIDDEN:${label}] ${name}`);
      errors += 1;
    }
  }
  for (const { re, label } of WARN) {
    if (re.test(body)) {
      console.warn(`[warn:${label}] ${name}`);
      warnings += 1;
    }
  }
}

// No output file without an enabled manifest entry.
if (existsSync(outRoot)) {
  for (const d of readdirSync(outRoot)) {
    if (!enabled.some((e) => e.name === d)) {
      console.error(`[ORPHAN] .agents/skills/${d} has no enabled manifest entry`);
      errors += 1;
    }
  }
}

console.log(
  `\nvalidate: ${enabled.length} skills, ${errors} error(s), ${warnings} warning(s)`,
);
if (errors) process.exitCode = 1;
