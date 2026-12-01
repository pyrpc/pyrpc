---
name: typescript-practices
description: Write or review pyRPC TypeScript with the project's type-safety rules. Use when changing a public package surface, a client link, a generated type consumer, or a protocol boundary.
---

# TypeScript practices

Nearby code and existing public APIs win. Apply this skill to the code you
touch; do not refactor unrelated TypeScript to satisfy it.

## Boundaries

- JSON-RPC payloads are untyped at the edge. `Operation.params` and
  `PyRPCError.data` are intentionally open because the wire contract allows
  arbitrary JSON. Do not spread that openness into procedure argument and result
  types.
- Use `unknown` for new external data and narrow it before use. A cast is not a
  parse.
- The generated `Types` interface owns procedure names, arguments, and results.
  Do not hand-write a parallel procedure map.
- `get_registry_schema()` remains the only Python-side schema source. TypeScript
  must not re-derive types from Python objects. Apply
  `.agents/skills/contract-change/SKILL.md` when the boundary changes.

## Modeling

- Model variants with a literal discriminant, such as
  `kind: 'query' | 'mutation'`, instead of a bag of optional fields.
- Switch exhaustively over protocol variants. Use an inline
  `const _exhaustive: never = value` in the default arm so a new variant fails
  typecheck.
- Prefer `satisfies` for configuration literals that must keep their literal
  types.
- Use `as` only after validation, for a deliberate test double, or where the
  existing public contract already requires it. Do not cast to silence a type
  error.
- Use `@ts-expect-error` only in a test that proves a rejection. Do not add
  `@ts-ignore`.
- Avoid non-null assertions unless the surrounding code has already proved the
  value cannot be absent.

## Public surface

- Keep exported entrypoints intentional. Do not export an internal helper to
  make a test or another package reach it.
- Configuration objects such as `ClientOptions` are appropriate for setup.
  Procedure calls mirror the Python signature; do not force them into an options
  object.
- Declare return types on exported functions. Let local helpers infer.
- Document a public declaration with `.agents/skills/jsdocs/SKILL.md`.

## Tests and checks

- Test doubles may use `as any` for a partial `fetch` response, matching the
  existing client tests. Keep that cast inside the test.
- Vitest transpiles without typechecking. Run
  `npm run typecheck --workspaces --if-present` for a public type change.
- For a runtime behavior change, run the focused package test. Apply
  `.agents/skills/test-development/SKILL.md`.

Do not add a lint rule, dependency, or compiler option as part of a normal
change. That is a separate tooling decision.

The task is complete when the changed TypeScript uses the boundary and modeling
rules above, public types still come from the generated source, and the focused
test and typecheck pass or are reported as blocked.

Adapted from pstack's `typescript-best-practices` and
`principle-type-system-discipline` skills. See
`.agents/skills/NOTICE-pstack.md`.
