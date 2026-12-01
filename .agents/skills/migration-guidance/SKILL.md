---
name: migration-guidance
description: Account for breaking public API changes and write pyRPC migration notes. Use when a released Python or TypeScript export, wire shape, generated file, or config field is renamed, moved, removed, replaced, or changes contract.
---

# Migration guidance

pyRPC has no versioned API annotation catalog, no migration annotation
directory, and no generated migration reference. Do not create those surfaces
inside an unrelated change. If the project adopts them, follow `annotations.md`
and `generation.md`. Until then, the shipped mechanism is the PR migration note
and the GitHub release notes generated from merged PR labels.

## 1. Decide whether guidance is needed

Guidance is needed when an existing consumer could be affected: a rename, move,
removal, replacement, or materially different contract. A new API with no
previous counterpart does not need one.

pyRPC has no announced v3/v4 split. Apply this skill to the next breaking
release instead of inventing version names.

## 2. Account for every affected surface

For each old symbol, list every public place it appears:

- Python exports in `packages/pyrpc-core/src/pyrpc_core/__init__.py` and the
  adapter `__init__.py` files,
- CLI commands and flags in `packages/pyrpc-core/src/pyrpc_core/cli.py`,
- npm `exports`, `main`, `module`, and `types` in `packages/*/package.json`,
  plus the declarations reachable from them,
- the generated `__pyrpc.ts` shape and its `Types` and procedure maps,
- the JSON-RPC envelope, error codes, and batch shape,
- `pyrpc.json` fields and accepted values,
- docs pages and examples that show the old form.

Mark each as renamed, moved, removed, replaced, changed contract, or unchanged.
The Python decorator is not the whole contract; the generated TypeScript and
the wire shape are part of it.

## 3. Verify each replacement

Open the implementation and the tests that cover it. A suggested replacement is
valid only when it exists in the target version, accepts the old use case, and
has a test or a runnable example. When there is no direct replacement, write
`none` and describe the supported migration path instead of naming a
near-equivalent API.

Do not copy a replacement from a changelog, an issue, or another project
without checking this tree.

## 4. Write the note

In the PR body and the release notes:

- name the old API and the new one, or state that there is none,
- show the smallest before and after snippet when the change is not mechanical,
- state whether the user must regenerate `__pyrpc.ts`, change `pyrpc.json`, or
  change call sites,
- link the docs page that now shows the new form.

The definitions of a breaking change live in `PYRPC.md` and
`.agents/skills/contract-change/SKILL.md`. Do not duplicate them here.

## 5. Check generation only when it exists

`generation.md` applies only after the project commits an annotation catalog
and a generator. There is nothing to run today, so report migration generation
as deferred rather than inventing a command. An uncommitted change would not be
visible to a ref-based generator either; defer instead of creating a temporary
commit.

The task is complete when every affected public symbol is listed with its
disposition, every proposed replacement is verified against code and tests, and
generation is either run from a committed ref or reported as deferred.
