# ECC for DSH

The [ECC](https://github.com/affaan-m/ECC) operating discipline, adapted for
[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH).

ECC gives an agent a coordinated engineering system: plan, test, implement,
review, verify, remember, improve. This repository carries that discipline into
DSH in two parts:

- **A DSH bundle (`ecc-dsh`)** that injects the ECC operating loop and its
  pre-coding / pre-finalizing cues as standing instructions in the system
  prompt.
- **22 adapted ECC skills** in `.agents/skills/`, discovered automatically when
  this repository is the project root.

> This is ECC's *manual-adaptation* tier: skills plus standing-instruction
> discipline. Native ECC hooks, memory persistence, and the 72-agent
> orchestration are not reproduced.

## Install

```powershell
git clone https://github.com/eutanatos/ECC-for-dsh.git
cd ECC-for-dsh
```

Then install the bundle from its directory via **Plugins > Add plugin** (or the
agent's `plugin_manager` tool with `install_bundle` and this directory as the
target).

Keep the repository as the project root so `.agents/skills/` is auto-discovered
(DSH scans `<project>/.agents/skills` at priority 200). To use the skills in
other projects, point `customSkillDirs` at this repository's `.agents/skills`,
or copy the skill directories into `~/.agents/skills/`.

## Included skills

Workflow and discipline: `tdd-workflow`, `verification-loop`, `security-review`,
`coding-standards`, `search-first`, `context-budget`, `docs-governance`,
`conventional-commit-review`, `contract-first`, `codebase-onboarding`,
`repo-scan`.

Languages and backend: `python-patterns`, `python-testing`,
`typescript-patterns`, `backend-patterns`, `api-design`, `database-migrations`.

Research and content: `deep-research`, `brand-voice`, `content-engine`,
`crosspost`, `article-writing`.

## Upstream sync

The adapted skills are generated from a pinned upstream commit; the raw source
snapshot lives in `vendor/ecc/skills/` and the pin in `upstream.json`.

```bash
node scripts/sync.mjs        # fetch upstream tip, refresh vendor/ and upstream.json
node scripts/adapt.mjs       # vendor/ -> .agents/skills/ (deterministic transform)
node scripts/validate.mjs    # validate frontmatter and no-Claude-leftovers rule
```

Run `npm install` once so `adapt` and `validate` can use the `yaml`
devDependency. `sync` needs network access; `adapt` and `validate` are pure
filesystem. A GitHub Actions workflow (`.github/workflows/sync.yml`) re-runs
the pipeline on a schedule and opens a pull request when upstream changes.

To grow the catalog, add a skill name to `config/manifest.json` and re-run
`sync` then `adapt`.

## Repository layout

```
.agents/skills/       generated adapted skills (committed)
vendor/ecc/skills/    raw upstream snapshot of the curated subset (committed)
config/manifest.json  curated subset + per-skill overrides
config/hand/          hand-tuned skill bodies (skipBody overrides)
scripts/              sync / adapt / validate tooling
index.js              ecc-dsh Host plugin (system-prompt section)
cordis.patch.yml      bundle patch
docs/                 bundle detail page + adaptation guide
upstream.json         pinned upstream commit
```

See [docs/ADAPTATION.md](docs/ADAPTATION.md) for the full adaptation rules.

## License and attribution

MIT. Derived from [affaan-m/ECC](https://github.com/affaan-m/ECC) (MIT). See
[NOTICE](NOTICE) and [LICENSE](LICENSE).
