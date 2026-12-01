---
name: tdd
description: Fix a bug test-first when a cheap local test path exists. Use when the human asks for TDD, a failing test, or a regression test, or when a bug has an obvious focused test target.
---

# Test-driven bug fix

When fixing a bug with a clear, cheap test path, make the broken behavior
executable before changing production code. The goal is a focused regression
test that fails before the fix and passes after it.

Do not force a test when it would be impractical. If the available test would
require broad harness setup, brittle mocks, slow end-to-end infrastructure,
production-only state, vague reproduction steps, or large unrelated fixture
churn, skip the new test and use the closest useful verification instead.

## Workflow

1. **Understand the bug.** Identify the intended behavior, current behavior,
   affected path, and smallest observable reproduction.
2. **Choose the narrowest executable check.** Prefer the closest unit,
   component, integration, or regression test already used for that code path.
   Apply `.agents/skills/test-development/SKILL.md` for placement. If no
   practical test path is obvious, do not create one from scratch just to
   satisfy the workflow.
3. **Write the failing test first.** Add the smallest focused test that would
   have caught the bug. Encode intended behavior, not the current
   implementation.
4. **Run the new test before fixing.** Confirm it fails for the intended reason:

   ```bash
   uv run pytest packages/<package>/tests/test_<module>.py -k <name> -q
   npm run test --workspace=@pyrpc/<name> -- <file>
   ```

   If it passes, or fails for an unrelated reason, correct the test or the
   reproduction before editing production code.
5. **Fix the bug.** Make the smallest production change that satisfies the
   intended behavior and preserves nearby contracts.
6. **Rerun the regression test.** Confirm it now passes, then run the narrow
   validation for the change type from `.agents/AGENTS.md`.

## If a failing test is impractical

Use the closest executable regression check instead: a targeted CLI
reproduction in a temporary directory, an adapter test client, a manual
reproduction command, a log assertion, or a focused integration check.

Prefer no new test over a bad test. A bad test mostly tests mocks, encodes
implementation details, depends on timing or unrelated global state, needs
expensive infrastructure for a small fix, or would be deleted immediately after
proving the fix.

## Guardrails

- Do not change tests merely to match a wrong implementation.
- Do not weaken existing assertions unless the expected behavior genuinely
  changed and the reason is clear.
- Keep the regression test focused on the bug. Avoid broad fixture churn or
  unrelated coverage expansion.
- If the bug is flaky, make the test deterministic where possible and document
  the signal being locked down.
- If the bug exposes a broader class of failures, land the focused regression
  path first, then consider sibling coverage.
- Do not add a new test runner or dependency for one bug. Use the existing
  pytest or Vitest setup.

## Final response

Report the evidence, not just the outcome:

- the failing-before test or executable check and the failure it produced,
- the passing-after test run and any nearby validation,
- if failing-before evidence could not be shown, why, and the closest
  regression check used instead.

The task is complete when the regression check fails for the intended reason
before the fix, passes after it, and the nearby validation passes or is reported
as blocked.

Adapted from pstack's `tdd` skill. See `.agents/skills/NOTICE-pstack.md`.
