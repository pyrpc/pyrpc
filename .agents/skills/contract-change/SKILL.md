---
name: contract-change
description: Change anything that crosses the Python to TypeScript boundary in pyRPC, including procedure signatures, models, introspection, codegen, generated __pyrpc.ts, client types, procedureKinds, links, and the JSON-RPC wire format. Use when adding or changing @rpc or @model behavior, type mapping, adapter request and response shapes, or generated output.
---

# Contract change

One rule decides most of this work: `get_registry_schema()` is the single source
of truth. Change it once, then make every consumer follow. Codegen must not
re-derive types from Python objects.

## 1. Read the contract

- `PYRPC.md`, sections "Architecture > Rules" and "Quality Bar".
- `packages/pyrpc-core/src/pyrpc_core/core/introspection.py`
- `packages/pyrpc-codegen/src/pyrpc_codegen/ts_codegen.py`
- `packages/pyrpc-codegen/src/pyrpc_codegen/templates/`

Never start from a generated `__pyrpc.ts`. It is output. Read the producer.

## 2. Classify the change

| Change | Consumers that must move together |
|---|---|
| A new or changed Python annotation mapping | introspection, `ts_codegen.py`, codegen fixtures |
| A new `@model` shape or JSON Schema construct | introspection, codegen model rendering, TS types |
| A procedure kind (`query` / `mutation`) | introspection, codegen `procedureKinds`, each framework adapter, `packages/client` |
| A link or batched request change | `packages/client/src/links.ts`, `packages/types`, the four framework adapters |
| The JSON-RPC envelope or error shape | core interpreter, all three adapters, Python `RPCClient`, TS `PyRPCError`, docs |
| A `pyrpc.json` field | `pyrpc_core/config.py`, CLI wizard and `--yes` path, MCP server, docs |

If a row lists more than one package, the change is not local. Plan one PR that
keeps them consistent, or say in the PR why they can land separately.

## 3. Change the producer first

1. Update introspection so the schema carries the new information.
2. Update codegen so the new information reaches TypeScript.
3. Keep output deterministic: stable ordering, no timestamps, no absolute paths,
   no machine-specific values.
4. Update the Jinja templates only for presentation, not for schema decisions.
5. For TypeScript modeling, casts, and discriminated unions, apply
   `.agents/skills/typescript-practices/SKILL.md`.

## 4. Add a test at each layer you touched

- introspection: `packages/pyrpc-core/tests/`
- codegen output: `packages/pyrpc-codegen/tests/` (fixture or snapshot)
- adapter behavior: `packages/<adapter>/tests/`
- client typing and runtime: `packages/client/src/*.test.ts`

A contract change with only a codegen snapshot and no runtime test, or the
reverse, is incomplete.

## 5. Verify from the outside

```bash
uv run pytest packages/pyrpc-core/tests packages/pyrpc-codegen/tests -q
uv run ruff check . && uv run mypy
npm run test --workspace=@pyrpc/client
npm run typecheck --workspaces --if-present
uv run python scripts/verify_examples.py
```

Then prove the output is stable by generating the same schema twice and
diffing it:

```bash
cd examples/fastapi-nextjs/server
uv run pyrpc codegen main --client /tmp/pyrpc-check-a
uv run pyrpc codegen main --client /tmp/pyrpc-check-b
diff -r /tmp/pyrpc-check-a /tmp/pyrpc-check-b
```

No diff means deterministic output. A diff means ordering or environment data
leaked into the generated file, which is a bug in the change, not in the check.

## 6. Decide whether it is breaking

It is breaking if a user must do any of these:

- regenerate `__pyrpc.ts` and commit a changed file,
- change a Python decorator, signature, or model,
- change `pyrpc.json`,
- change client call sites.

A breaking change needs a migration note in the PR and in the release notes.
Apply `.agents/skills/migration-guidance/SKILL.md` and account for every old
symbol. Renaming or removing a public export, or changing the wire format,
stops and asks a maintainer first.

## 7. Update the written truth

In the same PR, update whichever apply:

- `PYRPC.md` if a rule or invariant changed,
- `docs/` guides and reference pages that show the old shape,
- the changelog entry for the release,
- `.agents/skills/dx-review/SKILL.md` if the change alters a stated promise.

Docs fences marked `python test` execute in CI, so keep them runnable.
