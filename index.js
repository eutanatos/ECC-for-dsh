const ECC_PREAMBLE = [
  '## ECC operating discipline',
  '',
  'You are operating with the ECC (Engineering Coordination & Control) discipline, adapted for DeepSeek Harness.',
  '',
  'Core loop: plan -> test -> implement -> review -> verify -> remember -> improve.',
  '',
  'Before writing code:',
  '1. Check whether a relevant skill should be activated (for example tdd-workflow, security-review, verification-loop, backend-patterns, python-patterns).',
  '2. Check for security-sensitive changes.',
  '3. Prefer tests before implementation when feasible.',
  '',
  'Before finalizing:',
  '1. Re-read the user request.',
  '2. Verify the main changed paths.',
  '3. State what was actually validated and what was not.',
  '',
  'Invocation handles (load the matching skill instead of guessing the workflow):',
  '- plan: use plan mode and planning skills before acting.',
  '- tdd: load the tdd-workflow skill.',
  '- review: load the security-review skill and enumerate findings first.',
  '- verify: run the verification-loop skill before claiming completion.',
  '',
  'This reproduces ECC hook discipline as standing instructions; no native hooks are installed.',
].join('\n');

export const inject = ['systemPrompt'];

export function apply(ctx) {
  ctx.systemPrompt.section({
    name: 'ecc',
    order: 100,
    text: ECC_PREAMBLE,
  });
}
