# AGENTS.md

Instructions for coding agents working in this repository. Humans should read
`CONTRIBUTING.md`.

The root `AGENTS.md` is the discovery pointer to this file. This file holds facts
that are true for almost every task. Procedures live in `.agents/skills/`.
Product rules live in `PYRPC.md` and `ROADMAP.md`; the DX standard and review
procedure live in `.agents/skills/dx-review/SKILL.md`.

## What this repository is

pyRPC is type-safe RPC between Python backends and TypeScript frontends. One
`@rpc` decorator defines the runtime endpoint, and `pyrpc dev` generates
`__pyrpc.ts` for the client. JSON-RPC 2.0 over HTTP.

Backends: FastAPI, Flask, Django, standalone ASGI.
Clients: TypeScript, React, Next.js, Vue, Svelte.
Published to PyPI and npm under MIT.

## Toolchain

| Tool | Version | Notes |
|---|---|---|
| Python | >= 3.11 | workspace managed by `uv` |
| Node | >= 20 | npm workspaces, `package-lock.json` |
| `uv` | latest | Python packages and dev group |
| `npm` | bundled with Node | do not switch to pnpm, yarn, or bun |

Setup:

```bash
uv sync --all-extras --dev
npm install
```

Install both even for a single-language change. Python tests that exercise
tsconfig injection shell out to npm, so they fail without a Node install.

## Layout

| Path | Contents |
|---|---|
| `packages/pyrpc-core/` | protocol, router, interpreter, validation, CLI |
| `packages/pyrpc-codegen/` | introspection to TypeScript, Jinja templates |
| `packages/pyrpc-{fastapi,flask,django-adapter}/` | framework adapters |
| `packages/{client,types,react,next,vue,svelte}/` | TypeScript packages |
| `packages/mcp/` | MCP distribution CLI |
| `examples/` | 12 backend and frontend combinations |
| `docs/` | documentation site (Next.js and Fumadocs); canonical content is in `docs/content/docs/`, with LLM text and docs MCP outputs derived from it |
| `scripts/` | release, docs validation, examples smoke |
| `architecture/` | LikeC4 model |

## Verify the change, not the repository

Run the narrowest command that covers what you touched. Do not run the whole
matrix, and do not run another row "just in case".

| If you changed | Run |
|---|---|
| `packages/pyrpc-core/src` | `uv run pytest packages/pyrpc-core/tests -q` |
| one adapter | `uv run pytest packages/pyrpc-fastapi/tests -q` (or flask, django-adapter) |
| `packages/pyrpc-codegen/src` | `uv run pytest packages/pyrpc-codegen/tests -q` |
| any Python `src/` | `uv run ruff check .` and `uv run mypy` |
| `packages/client/src` | `npm run test --workspace=@pyrpc/client` |
| any TypeScript package | `npm run typecheck --workspaces --if-present` |
| docs prose or fences | `uv run python scripts/check_docs_code.py` |
| a user-facing flow | the matching project under `examples/` |
| agent or skills docs | `python3 scripts/check_agent_docs.py` |

Coverage floor is 78 percent across the five Python packages. Raise it when you
add code. Never lower it to make a change pass.

## Hard constraints

- `pyrpc-core` must not import FastAPI, Flask, Starlette, or Django. HTTP
  concerns belong in an adapter.
- Adapters translate HTTP into `Interpreter.handle_request()`. They do not add
  validation, fork protocol behavior, or invent semantics.
- `get_registry_schema()` is the only schema source. Codegen must not re-derive
  types from Python objects.
- `<client>/__pyrpc.ts` is committed to the user's repository. Output must be
  deterministic: stable ordering, no timestamps, no absolute paths, no
  machine-specific values.
- All PyPI and npm packages release in lockstep. Version drift is a bug.
- Never hand-edit a committed `__pyrpc.ts`, including the ones in `examples/`.
  Regenerate it.
- No em-dashes in prose, docs, blog posts, or user-facing strings.
- No emojis in code, commits, or PR titles.
- No AI attribution anywhere in Git history or GitHub text. Commits carry the
  human author only: no `Co-Authored-By` agent trailers, no `Generated with`
  footers, no tool bylines. The same holds for PR bodies and squash messages.
- Conventional Commits. The PR title becomes the squash commit.

## Git and GitHub workflow

Deliver requested code through a feature branch and a pull request. Unless the
human asks for a local-only change, a patch, a review, or a plan, an
implementation request includes the normal delivery steps:

1. create or reuse a feature branch that follows `CONTRIBUTING.md`; never
   commit directly on `main`,
2. commit the change with a clear message; the PR title follows
   Conventional Commits,
3. push the branch,
4. open or update the PR using `.github/PULL_REQUEST_TEMPLATE.md`,
5. report the PR URL and the checks that ran.

Do not ask for permission for each of those steps. They are how the requested
work reaches review. A question, a diagnosis, a review, or a request for only a
commit message does not authorize them.

These actions still need an explicit request in the current turn:

- merging a PR, including after green checks,
- pushing directly to `main` or another protected branch,
- creating or pushing a release tag, publishing packages, or creating a GitHub
  release,
- force-pushing, rewriting published history, or deleting a branch,
- changing repository settings, secrets, or branch protection,
- filing, editing, or closing an issue unless the task is to file or update that
  issue.

Opening an issue is allowed when the task is to report or track a concrete
problem. Include the reproduction, expected behavior, and affected version. Do
not file unsolicited issues for unrelated findings; report those in the PR or
the final message instead.

The human merges. A green run is not permission to merge, and a failing check is
never bypassed. If a required check fails, fix the cause or report the blocker.

Use `.agents/skills/pull-requests/SKILL.md` for the full flow and
`.agents/skills/writing-commit-messages/SKILL.md` for the subject. Keep secrets,
tokens, and private user data out of commits, PR bodies, issues, and logs.

## Stop and ask

Get a maintainer decision before you:

- change the JSON-RPC wire format,
- rename or remove a public export,
- change the shape of `pyrpc.json`,
- add a dependency,
- raise a minimum Python or Node version.

Each of these needs a migration note. Do not decide it inside a feature branch.

Do not refactor or reformat code you passed through on the way to the real fix.
If you notice unrelated problems, say so in the PR description instead of fixing
them.

## Where to read more

| Topic | File |
|---|---|
| Architecture, invariants, protocol rules, releases | `PYRPC.md` |
| Product DX bar and API review checklist | `.agents/skills/dx-review/SKILL.md` |
| Surfaces map, what repeats a fact, advisory surface check | `.agents/surfaces.md` |
| Human flow, branches, review, quality gates | `CONTRIBUTING.md` |
| Direction and explicit non-goals | `ROADMAP.md` |

## Skills

Load the matching skill before starting. A skill is a procedure, not background
reading.

| Skill | Use when |
|---|---|
| `ai-docs` | You edit `docs/content/docs/` or maintain the LLM text, docs MCP, or per-page Markdown outputs derived from those pages |
| `ci-maintenance` | You author or review GitHub Actions workflows or composite actions, especially security boundaries or publishing |
| `contract-change` | You touch anything that flows from a Python annotation to a TypeScript type, or the wire format |
| `dependency-maintenance` | You add, move, or update dependencies, runtimes, package managers, or dependency policy |
| `dx-review` | You add or change a public API, CLI command, flag, default, or error message |
| `jsdocs` | You author or review JSDoc on a public TypeScript package API |
| `migration-guidance` | You rename, move, remove, or replace a released public API, wire shape, generated file, or config field |
| `package-development` | You add, move, rename, or publish a workspace package |
| `performance-analysis` | You measure runtime latency, throughput, or TypeScript compiler cost, or review a performance claim |
| `pull-requests` | You finish a requested implementation and deliver it through a PR, or continue an existing PR |
| `review-branch` | You are asked to review a branch or PR, or to check work before merge |
| `tdd` | You are asked for TDD, a failing test, or a regression test, or a bug has an obvious cheap local test target |
| `test-development` | You add or change Python or TypeScript test coverage |
| `typescript-practices` | You write or review TypeScript in a package's public surface |
| `writing-commit-messages` | You are asked for a commit message or PR title, or are preparing a branch for review |
