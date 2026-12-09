# ECC → DSH adaptation guide

How the curated ECC skills are transformed into DeepSeek Harness skills, and
how to extend or re-sync the catalog.

## Pipeline

```
upstream affaan-m/ECC (pinned commit)
        │  scripts/sync.mjs
        ▼
vendor/ecc/skills/<name>/SKILL.md   (raw snapshot, committed)
        │  scripts/adapt.mjs
        ▼
.agents/skills/<name>/SKILL.md      (adapted, committed)
        │  scripts/validate.mjs
        ▼
pass / fail
```

The transform is deterministic: re-running `adapt` on the same `upstream.json`
commit produces byte-identical output, so a changed result means the source or
the rules changed.

## Skill format (target)

DSH discovers one level of `<root>/<name>/SKILL.md` (or `<name>.md`). Frontmatter
requires `name` (kebab-case) and `description`; optional `whenToUse`, `metadata`,
`disable-model-invocation`, `user-invocable`.

## Frontmatter normalization

- Keep `name`, `description`, `license`.
- `name` is forced to the manifest entry name (kebab-case), so directory name,
  frontmatter name, and catalog name are identical.
- Drop Claude-only keys: `argument-hint`, `model`, `allowed-tools`, `tools`,
  `color`, and any key outside the keep-list.
- Add `metadata: { origin: ECC, adaptedFor: dsh, upstream: <commit> }`.

## Body rewrite table (Claude → DSH)

Ordered, most-specific first; see `scripts/adapt.mjs` for the exact list:

| From | To |
|------|----|
| `$CLAUDE_CONFIG_DIR`, `$CLAUDE_PLUGIN_ROOT` | `$DSH_HOME` |
| `CLAUDE_*` bare names | `DSH_*` |
| `~/.claude.json` | `~/.dsh/config.json` |
| `~/.claude` | `~/.agents` |
| `.claude/` | `.agents/` |
| `CLAUDE.md` | `AGENTS.md` |
| `Claude Code` | `DeepSeek Harness` |
| `/verify` (standalone) | `the verification-loop skill` |
| `/tdd` (standalone) | `the tdd-workflow skill` |
| `/plan` (standalone) | `plan mode` |
| `PostToolUse hooks` | `verification steps` |
| `Stop hook` | `final verification step` |

Slash commands are matched only when they are a standalone command token (a
negative lookbehind excludes path segments such as `.github/tdd/`).

## Per-skill overrides

`config/manifest.json` entries may set:

- `enabled: false` — exclude a skill (with a `reason`).
- `overrides.description` — replace the description.
- `overrides.skipBody: true` — use a hand-tuned body from
  `config/hand/<name>.md` instead of the transformed upstream body.

`delivery-gate` and `security-scan` are disabled: they are Claude Code hook /
`.claude/` config scanners with no DSH equivalent; their intent is covered by
the persona and the `security-review` / `verification-loop` skills.

## Validation

`scripts/validate.mjs` hard-fails on: missing/bad frontmatter, non-kebab or
mismatched `name`, missing `description`, duplicates, orphaned output files, and
unambiguous Claude leftovers (`~/.claude`, `CLAUDE_*`, `.claude/`, `npx ecc-`,
`ecc@ecc`, `install.sh`, `PostToolUse`). It warns on remaining `Claude` and
standalone slash-command mentions.

## Adding or removing a skill

1. Edit `config/manifest.json`.
2. `node scripts/sync.mjs` (network) to vendor new skills.
3. `node scripts/adapt.mjs && node scripts/validate.mjs`.
4. Review the diff; commit the vendor snapshot, generated skills, and pin.
