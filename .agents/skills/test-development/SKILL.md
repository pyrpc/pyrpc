---
name: test-development
description: Add or change pyRPC Python and TypeScript test coverage. Use when fixing a bug, adding behavior, or when a change needs runtime or compile-time coverage.
---

# Test development

Read the acceptance criteria before editing. Choose the branch that matches
what must be proven:

- Runtime behavior: the result is observable when code runs. Read `python.md`
  or `typescript.md`.
- Compiler behavior: TypeScript must accept, reject, or infer a consumer
  expression in a specific way. Read `typescript.md`.

An exported signature alone is covered by typecheck. It enters the compiler
branch only when inference, assignability, rejection, overload selection, or a
displayed type is part of the task. A runtime bug in generic code with an
unchanged type contract needs a runtime regression test, not a type test.

Some changes need both branches.

## Placement

Put the test in the existing test file for the module. Do not start a new test
package, test runner, or fixture library for one case. Python tests live in
`packages/<package>/tests/`; TypeScript tests live beside the source as
`*.test.ts`, except `packages/mcp/test/`.

## Prove the failure

For a bug fix, apply `.agents/skills/tdd/SKILL.md` when a cheap local test path
exists. Make the test fail against the previous behavior before making it pass.
A test that passed before the fix does not prove the fix.

## Finish

Run the targeted test, then the narrow root check for the change type from
`.agents/AGENTS.md`. Report a check that cannot run instead of calling it a pass.

The task is complete when each intended behavior has one focused test, the
targeted test passes, and applicable root checks pass or are reported.
