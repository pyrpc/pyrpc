# Package registration

Use current configuration and the closest package in the same family as the
sources of truth. A package-local build does not prove repository registration.
Classify every row as applicable or not applicable.

## Workspace and discovery

| Surface | Check |
|---|---|
| `package.json` workspace globs | `packages/*` covers the path; `npm install` creates the workspace link |
| `package-lock.json` | The importer exists with the intended name, version, and dependency shape; a stale importer from a rename or move is gone |
| `pyproject.toml` uv workspace | `[tool.uv.workspace].members` lists the Python package; `[tool.uv.sources]` maps its name to the workspace |
| `pyproject.toml` pytest paths | `testpaths` and `pythonpath` include the package's tests and `src` |
| package `tsconfig.json` | `include`, `outDir`, and module settings match the family; pyRPC has no root project-reference graph, so do not invent one |
| `vitest.config.ts` | Present only for runtime TypeScript tests; environment is node unless the framework needs jsdom |
| `package.json` entrypoints | `exports`, `main`, `module`, `types`, and `bin` match the intended source entrypoints; `files` ships only intended output |

## Tests and CI

| Surface | Check |
|---|---|
| `.github/workflows/test.yml` | Python packages enter CI through pytest `testpaths`; TypeScript packages enter through `npm run test --workspaces --if-present`, `npm run typecheck --workspaces --if-present`, and `npm run lint:packages` |
| `test-ts` build step | The workflow builds only the workspace dependencies tests need. Add a build step when the new package's tests resolve another package's `dist` |
| `.github/workflows/publish.yml` | The package appears in the correct stage and dependency order, or its absence is reported |
| `scripts/release.mjs` | Direct children of `packages/` are discovered automatically; confirm it finds the manifest and the Python version file when present |
| `scripts/verify_examples.py` | Examples cover the package only when a real example uses it; do not add an example for registration alone |

## Release and documentation

| Surface | Check |
|---|---|
| `.github/PULL_REQUEST_TEMPLATE.md` | The subsystem appears when the package is user-facing |
| `.github/release.yml` | A new label or subsystem has a category; existing categories are reused otherwise |
| `README.md` | Install or adapter instructions mention the package only when users install it |
| `PYRPC.md` | The package table has the name, ecosystem, and description |
| `.agents/AGENTS.md` | The layout table and verification table mention the path and its focused command when they differ from the family default |
| `CONTRIBUTING.md` | The repository tree and subsystem review table include the package |
| `docs/content/docs/meta.json` | A new docs section is registered; a package with no docs page needs no change |

## Path and consumer audit

Search the repository for the old name and path after a rename or move. Explain
every remaining reference in scripts, workflows, examples, lockfiles, and docs.
A match in an archived changelog or a third-party fixture can stay, but say why.

Registration is complete when every row is classified, every applicable surface
is updated, and no unexplained old reference remains.
