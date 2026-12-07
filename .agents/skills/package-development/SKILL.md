---
name: package-development
description: Register, move, rename, or publish a pyRPC workspace package. Use when adding a Python or npm package, making a package publishable, or changing a package path or name.
---

# Package development

A package is a registration change, not a directory copy. The manifest and
source can be correct while `uv`, npm, pytest, CI, or the release workflow still
cannot see the package.

## 1. Classify against the nearest package

Read the closest package in the same family before writing files:

| Family | Example | Runtime |
|---|---|---|
| Python library | `packages/pyrpc-codegen/` | pure Python, no HTTP |
| Python adapter | `packages/pyrpc-fastapi/` | framework integration |
| TypeScript library | `packages/client/` | tsup build, Vitest |
| TypeScript framework adapter | `packages/react/` | peer framework, jsdom tests |
| TypeScript CLI | `packages/mcp/` | tsc build, bin entry |

For each proposed file, name the precedent or the repository need. Do not copy
files the package does not use: a pure Python library needs no vitest config,
and a types-only npm package needs no build script.

Record publication status before writing: PyPI, npm, both, or internal only.
`packages/types` publishes its source; `packages/mcp` has its own version and is
not in the tag publish workflow, so treat its release path as a separate
decision.

## 2. Create only required files

- Python: `pyproject.toml`, `src/<module>/`, and `tests/`. Hatchling packages
  `src/<module>` explicitly; match the neighboring wheel target.
- TypeScript: `package.json`, `tsconfig.json`, `src/`, and `vitest.config.ts`
  only when the package has runtime tests.
- Add declarations and exports only for real public entrypoints. Do not expose
  an internal module to make a test pass.

When dependencies change, load `.agents/skills/dependency-maintenance/SKILL.md`
and classify each entry with
`.agents/skills/dependency-maintenance/manifest-roles.md`. Do not invent a second
dependency policy here.

## 3. Register every surface

Read `registration.md` and mark each row applicable or not applicable. The root
workspace globs cover a new `packages/*` directory, but Python workspace
membership, pytest paths, CI build order, and publish stages do not.

For workflow edits, load `.agents/skills/ci-maintenance/SKILL.md`. Package
registration is not permission to change a trust boundary.

## 4. Check generated output

Workspace packages export through hand-written `src/index.ts` files; pyRPC does
not generate package barrels. The generated surface that matters is
`<client>/__pyrpc.ts`, produced by `pyrpc-codegen`. If the package owns a
codegen template, regenerate the examples and inspect the output instead of
editing it.

## 5. Verify the package and the registration

Run the focused checks for the package, then the root checks its registration
affects:

```bash
uv sync --all-extras --dev
npm install
uv run pytest packages/<pkg>/tests -q
npm run test --workspace=@pyrpc/<name>
npm run typecheck --workspaces --if-present
npm run lint:packages
```

Use `uv run pytest` for Python packages and the workspace test script only when
the package defines tests. For a published package, also follow `publishing.md`
and inspect the packed output. A passing package-local build does not prove npm
or PyPI will receive the intended files.

## 6. Route the root changes

Update the tables that describe the package set: `README.md`, `PYRPC.md`,
`.agents/AGENTS.md`, and `CONTRIBUTING.md` where the package list or subsystem
table applies. Add the subsystem to `.github/PULL_REQUEST_TEMPLATE.md` if users will
see it. Add a release category to `.github/release.yml` only when the package
introduces a new label or subsystem.

The task is complete when discovery works in both package managers, every
registration surface is classified, generated output is untouched by hand,
focused checks pass, and the packed surface is intended.
