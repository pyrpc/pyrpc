# Contributing to pyRPC

Thank you for considering contributing to pyRPC. This guide will help you get started.

## Repository Setup

### Prerequisites

- **Python** >= 3.11
- **Node.js** >= 20
- **npm** (with workspaces; the repo has a package-lock.json)
- **uv** or **pip** (Python package manager)

### Repository Structure

```
pyrpc/
├── packages/
│   ├── client/          # TypeScript client (@pyrpc/client)
│   ├── types/           # TypeScript type declarations (@pyrpc/types)
│   ├── react/           # React adapter (@pyrpc/react)
│   ├── next/            # Next.js adapter (@pyrpc/next)
│   ├── vue/             # Vue adapter (@pyrpc/vue)
│   ├── svelte/          # Svelte adapter (@pyrpc/svelte)
│   ├── mcp/             # MCP distribution CLI (@pyrpc/mcp, npm)
│   ├── pyrpc-core/      # Python runtime + CLI (dev, watch, serve, codegen, pull, inspect)
│   ├── pyrpc-codegen/   # Python codegen library (pure, standalone)
│   ├── pyrpc-fastapi/   # FastAPI adapter
│   ├── pyrpc-flask/     # Flask adapter
│   └── pyrpc-django-adapter/ # Django adapter
├── docs/                # Documentation site (Next.js + fumadocs)
├── examples/            # Example projects (12 framework combinations)
└── scripts/             # Release and utility scripts
```

### Python Setup

```bash
uv sync --all-extras --dev
# or
pip install -e ".[dev]" -e packages/pyrpc-core -e packages/pyrpc-codegen -e packages/pyrpc-flask -e packages/pyrpc-fastapi -e packages/pyrpc-django-adapter
```

The pip path installs pytest and the framework test dependencies from the root
workspace's `dev` extra. Install it with the editable packages when using pip.

### TypeScript Setup

```bash
npm install
```

### Docs Site

```bash
cd docs
npm run dev
```

## Scope Your Change

PRs should be scoped to one subsystem. A single PR touching core, adapters, and codegen is hard to review and easy to break.

| Subsystem | Path | Review focus |
|-----------|------|-------------|
| Core | `packages/pyrpc-core/` | Protocol behavior, validation invariants, router semantics |
| Adapter | `packages/pyrpc-fastapi/`, `packages/pyrpc-flask/`, `packages/pyrpc-django-adapter/` | Correct HTTP translation, error mapping, framework integration |
| Client | `packages/client/`, `packages/types/` | TypeScript ergonomics, type inference, API surface |
| Codegen | `packages/pyrpc-codegen/` | Type mapping accuracy, output correctness, introspection alignment |
| MCP | `packages/mcp/` (npm `@pyrpc/mcp`), `packages/pyrpc-core/src/pyrpc_core/mcp_server.py` | Agent configuration, tool schemas, protocol compliance, add-mcp integration |
| Docs | `docs/` | Accuracy, build output |
| Release | `scripts/`, root config | Version consistency, tag discipline |

## Branches

Branch off main. Use these prefixes (kebab-case):

| Prefix | Use for |
|--------|---------|
| `feat/` | New feature |
| `fix/` | Bug fix |
| `chore/` | Refactor, tooling, config, dependencies |
| `docs/` | Docs-only changes |
| `perf/` | Performance work |
| `security/` | Security fix or hardening |

## Commits and PRs

The PR title becomes the squash commit for most PRs. Multi-commit PRs with well-crafted atomic commits may be merged with a merge commit at the maintainer's discretion (security audits, multi-step refactors). Title must follow Conventional Commits:

```
feat(core): add named parameters support
fix(client): prevent null reference on timeout
chore(deps): bump pydantic to 2.x
security(codegen): tighten path traversal guard
```

Types: `feat`, `fix`, `chore`, `docs`, `perf`, `refactor`, `test`, `build`, `ci`, `security`.

Common scopes: `core`, `adapter`, `client`, `codegen`, `mcp`, `docs`, `release`, `cli`.

Within a PR, individual commit messages can be free-form (they get squashed or grouped).

Fill out the PR template. Include: what changed, why, how you tested. Screenshots/GIFs for UI changes. "Tested manually by ..." is the bare minimum.

Open a draft PR early if you want feedback mid-flight. Mark "Ready for review" when done.

### Required checks

Merging into `main` requires the `Test` workflow jobs to pass. Branch protection requires the `test-python` and `test-ts` checks (matched by check-run job name, not `Test / <job>`). The Python suite itself runs as a `test-python-matrix` job (OS x Python version); the plain `test-python` job is an aggregate gate over it, which is what keeps the protected name stable no matter how the matrix expands. If you rename or restructure jobs in `test.yml`, keep that pattern or update the branch-protection required checks to match exactly, otherwise every PR will silently fail to merge.

The same workflow also runs these informational (non-required) jobs: `lint-agents`, `lint-docs`, `lint-python` (ruff), `typecheck-python` (mypy), `coverage`, `examples-smoke`, and `docs-code`. Treat red as a review blocker even where protection does not.

## Testing

Every package owns its tests, and CI runs the full matrix. Run the narrowest suite that covers your change.

### Test suites

| What you changed | Suite | Command |
|------------------|-------|---------|
| Core protocol, router, validation | Python, `pytest` | `uv run pytest packages/pyrpc-core/tests -q` |
| One adapter | Python, `pytest` | `uv run pytest packages/pyrpc-fastapi/tests -q` (or `pyrpc-flask`, `pyrpc-django-adapter`) |
| Codegen | Python, `pytest` | `uv run pytest packages/pyrpc-codegen/tests -q` |
| `@pyrpc/client`, React, Next, Vue, Svelte | TypeScript, `vitest` | `npm run test --workspace=@pyrpc/client` (repeat per package) |
| `@pyrpc/mcp` | TypeScript, `vitest` | `cd packages/mcp && npx vitest run` |
| Examples | Python and TypeScript smoke checks | `uv pip install flask-cors django-cors-headers && uv run python scripts/verify_examples.py` |
| Docs code fences | Syntax check and execution | `uv run python scripts/check_docs_code.py` |

The Python suites are unit and integration tests: core covers the protocol, router, and validation invariants, adapters cover HTTP translation, and codegen covers type mapping. The TypeScript packages use vitest. `@pyrpc/types` contains generated declarations only and has no runtime tests.

### Quality gates

| Gate | Command |
|------|---------|
| Lint (Python) | `uv run ruff check .` |
| Types (Python) | `uv run mypy` |
| Tests + coverage floor | `uv run pytest --cov=pyrpc_core --cov=pyrpc_codegen --cov=pyrpc_fastapi --cov=pyrpc_flask --cov=pyrpc_django --cov-fail-under=78` |
| Types (packages) | `npm run typecheck --workspaces --if-present` |
| Lint (packages) | `npm run lint:packages` |
| Tests (mcp) | `cd packages/mcp && npx vitest run` |
| Examples | `uv pip install flask-cors django-cors-headers && uv run python scripts/verify_examples.py` |
| Docs code blocks | `uv run python scripts/check_docs_code.py` |

Notes for contributors:

- Ruff's configured rule set is enforced in CI (`lint-python`). Line length (E501) and single-line compound statements (E701/E702) are currently accepted style, encoded as documented ignores rather than silent exceptions.
- mypy runs against every package's `src/`; tests are not yet type-checked.
- Coverage has a hard floor of 78% on the five Python packages; raise it when adding code, never lower it to make a PR pass.
- Docs fences: every ```python block is syntax-checked; blocks marked ```python test are executed in CI and must be self-contained. Pseudo-code must opt out explicitly with ```python nocheck.
- Dependency updates come from Dependabot (pip/npm/docs/actions, weekly, grouped minor+patch).

## Documentation

Product docs live in `docs/content/docs/`. That folder is the only authored copy: the docs site, the LLM text, the per-page Markdown, and the docs MCP all read from it at request time. Update the page that owns the fact, never a derived output or a second copy.

```bash
uv run python scripts/check_docs_code.py
```

README, `CONTRIBUTING.md`, `PYRPC.md`, and the agent docs are separate surfaces. Change the file that owns the fact and link to it from the others.

## Agent and DX docs

This repo keeps machine-facing instructions next to the human ones, with one source of truth per topic:

| File | Purpose |
|------|---------|
| `AGENTS.md` | One-line root discovery pointer for agents that only read a root instruction file |
| `.agents/AGENTS.md` | Repository facts: setup, commands, constraints, and which skill to load |
| `.agents/skills/<name>/SKILL.md` and nearby reference files | Task-scoped procedures and supporting material for work that is easy to get wrong |
| `.agents/skills/dx-review/SKILL.md` | The product DX bar, simplification test, and API review process |
| `PYRPC.md` | Architecture, invariants, and the product thesis |

`.agents/AGENTS.md` is a router, not a second handbook. Add facts that apply to nearly every task there; add a procedure to a skill; add a product rule to `PYRPC.md`, `ROADMAP.md`, or the DX review skill. If you change a stated rule, change it in one place and link to it from the others.

Validate the set before pushing:

```bash
python3 scripts/check_agent_docs.py
```

This checks skill frontmatter, that every skill is listed in `.agents/AGENTS.md`, and that repository paths cited in these files still exist. It runs in CI as `lint-agents`.

Prefer a check over a reminder. When a rule is repeatedly missed and can be verified mechanically, extend `scripts/check_agent_docs.py` or another validator instead of adding more prose.

Approvals are not enforced by branch protection, but maintainers review contributor PRs and may ask for changes before merging.

## What gets merged faster

- Clear problem statement
- Small, focused diff
- Follows existing patterns (read 2-3 nearby files before writing yours)
- Public API changes follow `.agents/skills/dx-review/SKILL.md`
- All type-checks / lints / tests pass
- Manual testing notes describing the steps you took

## What gets bounced back

- Mixed-concern PRs
- Large architectural PRs without prior discussion
- New dependencies without justification
- Breaking changes without migration notes
- Incidental reformatting unrelated to the change
- A new flag, config key, or command that adds a step to the default path without a DX rationale
- AI-assisted code that was not read or understood by the author (see [AI Policy](#ai-policy))

## AI Policy

We welcome AI-assisted contributions, whether code or issue reports, as long as they solve a real problem.

AI-assisted code must follow our coding standards and include appropriate tests and documentation. You should review and understand what you submit well enough to discuss it in review. PRs and issues that do not follow these guidelines will be closed.

AI can reduce implementation effort, but it does not reduce the cost of review, long-term maintenance, compatibility, or support. We prioritize changes that align with the project's direction over the volume of code submitted.

Disclose meaningful AI assistance in the PR description and name the tools you used. Expect reviewers to ask why a change is made, and answer from your own understanding rather than deferring to the model. Unreviewed generated output, including plausible but unrelated refactors, will be closed.

## Code style

Follow existing patterns. Read 2-3 adjacent files before adding new ones.

- **TypeScript:** no `any` unless you really mean it. Strict mode is on.
- **Python:** follow existing patterns in the package you're modifying.
- **Comments:** only for _why_, not _what_. Code should explain itself. No multi-paragraph docstrings.
- No emojis in code or commit messages.
- **No em-dashes** in prose, docs, blog posts, or user-facing copy. Use commas, colons, or parentheses instead.
- American English in user-facing strings.

## FAQ

**Q: Should I ask before fixing a typo or obvious bug?**

A: No, open a PR directly.

**Q: I have an idea for a new feature.**

A: Open a GitHub issue or bring it to the community. Don't open a PR without prior discussion.

**Q: My PR was closed without detailed feedback.**

A: Usually means it didn't align with project direction, or scope was too large to review responsibly. This is normal for a solo project. Reopen is welcome if you want to take another pass at a smaller scope.

**Q: Can I work on an open issue?**

A: Comment first to confirm it's still relevant and nobody else is on it. For anything non-trivial, discuss approach before implementing.

**Q: I noticed cleaner code I could write while working on my fix.**

A: Focus on your stated goal. Submit cleanup as a separate PR after discussion if it matters.

**Q: How long does review take?**

A: Depends. Small bug fix or docs: usually within a few days. Larger feature: maybe a week or two. Pre-discussed work moves faster.

**Q: My PR conflicts after main moved. Should I rebase?**

A: If the change is still relevant and reasonably small, yes. If it's a large stale PR, expect it to be closed with an offer to reopen after rebase. Rotting velocity is real, not personal.

## Security Issues

Do not file security issues as public issues. See [SECURITY.md](./SECURITY.md) for the reporting process.

## Code of Conduct

Be respectful and constructive. We're all here to build something great.
