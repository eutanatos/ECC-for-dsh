#!/usr/bin/env node
// Deterministic transform: vendor/ecc/skills/<name>/SKILL.md -> .agents/skills/<name>/SKILL.md
// Frontmatter is normalized to DSH's schema (name, description, license, metadata);
// Claude-Code-specific content is rewritten to DeepSeek Harness idioms.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const upstream = JSON.parse(readFileSync(join(root, 'upstream.json'), 'utf8'));
const manifest = JSON.parse(
  readFileSync(join(root, 'config', 'manifest.json'), 'utf8'),
);

// Ordered rewrite rules: [RegExp, replacement]. Most-specific first.
const REWRITES = [
  [/\$CLAUDE_CONFIG_DIR\b/g, '$DSH_HOME'],
  [/\$CLAUDE_PLUGIN_ROOT\b/g, '$DSH_HOME'],
  [/CLAUDE_CONFIG_DIR/g, 'DSH_HOME'],
  [/CLAUDE_PLUGIN_ROOT/g, 'DSH_HOME'],
  [/CLAUDE_PACKAGE_MANAGER/g, 'DSH_PACKAGE_MANAGER'],
  [/~\/\.claude\.json/g, '~/.dsh/config.json'],
  [/~\/\.claude/g, '~/.agents'],
  [/\.claude\//g, '.agents/'],
  [/\bCLAUDE\.md\b/g, 'AGENTS.md'],
  [/Claude Code/g, 'DeepSeek Harness'],
  [/Claude plugin/g, 'DeepSeek Harness plugin'],
  [/\/ecc:[A-Za-z0-9-]+/g, 'ECC-for-DSH'],
  [/(?<![\w/])\/verify\b/g, 'the `verification-loop` skill'],
  [/(?<![\w/])\/tdd\b/g, 'the `tdd-workflow` skill'],
  [/(?<![\w/])\/plan\b/g, 'plan mode'],
  [/(?<![\w/])\/review\b/g, 'a code-review pass'],
  [/PostToolUse hooks/g, 'verification steps'],
  [/Stop hook/g, 'final verification step'],
  [/Claude-specific/g, 'DeepSeek-Harness-specific'],
  [/Claude SDK/g, 'Anthropic SDK'],
];

function kebab(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function transform(text) {
  let out = text;
  for (const [re, rep] of REWRITES) out = out.replace(re, rep);
  return out;
}

function adaptSkill(entry) {
  const name = kebab(entry.name);
  const src = join(root, 'vendor', 'ecc', 'skills', entry.name, 'SKILL.md');
  const raw = readFileSync(src, 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) throw new Error(`${name}: missing frontmatter`);
  const fm = parse(m[1]);
  if (typeof fm !== 'object' || fm === null || Array.isArray(fm)) {
    throw new Error(`${name}: frontmatter is not a mapping`);
  }

  const description = transform(
    String(entry.overrides?.description ?? fm.description ?? ''),
  );
  const license = fm.license ?? 'MIT';

  const outFm = {
    name,
    description,
    license,
    metadata: {
      origin: 'ECC',
      adaptedFor: 'dsh',
      upstream: upstream.commit,
    },
  };

  const body = entry.overrides?.skipBody
    ? readFileSync(join(root, 'config', 'hand', `${name}.md`), 'utf8')
    : transform(raw.slice(m[0].length));

  const attribution =
    `> Adapted for DeepSeek Harness from [affaan-m/ECC](https://github.com/affaan-m/ECC) ` +
    `@ ${upstream.commit.slice(0, 7)}. MIT License.\n`;

  return `---\n${stringify(outFm)}---\n\n${attribution}\n${body.trimEnd()}\n`;
}

const outRoot = join(root, '.agents', 'skills');
const enabled = manifest.skills.filter((s) => s.enabled !== false);
for (const entry of enabled) {
  const name = kebab(entry.name);
  const dir = join(outRoot, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'SKILL.md'), adaptSkill(entry));
  console.log(`  adapted ${name}`);
}
console.log(`Adapted ${enabled.length} skills -> .agents/skills/`);
