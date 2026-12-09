# ECC for DSH

Adds the ECC (Engineering Coordination & Control) operating discipline to DeepSeek Harness, adapted from [affaan-m/ECC](https://github.com/affaan-m/ECC).

## What it does

- Injects ECC's core loop (plan, test, implement, review, verify, remember, improve) as standing instructions in the agent's system prompt.
- Reproduces ECC's hook intent as pre-coding and pre-finalizing cues (activate a skill, check security, prefer tests first; verify changed paths and state what was validated).
- Ships 22 adapted ECC skills (TDD, verification, security review, language patterns, content workflows) in the repository's `.agents/skills/` directory, auto-discovered when this repository is the project root.

## Usage

1. Install this bundle from its directory via **Plugins > Add plugin**.
2. Keep this repository as the project root so `.agents/skills/` is discovered automatically, or point `customSkillDirs` at its `skills` path.
3. Load a skill by name (for example `tdd-workflow`, `verification-loop`, `security-review`) when the task matches.

## Limitations

This is the manual-adaptation tier of ECC: skills plus standing-instruction discipline. Native ECC hooks, memory persistence, and the 72-agent orchestration are not reproduced. Skills are a curated subset; extend `config/manifest.json` and re-run the sync/adapt scripts to grow the catalog.
