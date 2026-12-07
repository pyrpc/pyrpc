# Coordinated upgrades

Select every applicable row and derive the exact commands and versions from the
current repository.

| Change | Synchronize | Validation source |
|---|---|---|
| Shared dependency or build/test tool | Owning manifests, peer/development pairs, configs, generated artifacts | Root and package scripts, affected tests and typechecks |
| npm or Node.js | Root `package.json`, workspaces, lockfile, CI setup, engines and compatibility docs | Current Node workflow, workspace install, typecheck/build/tests |
| `uv` or Python | Python manifests, `uv.lock`, CI setup, minimum-version claims | Python workflow matrix, focused tests and mypy/ruff if applicable |
| TypeScript support or compiler | Tool versions, package peer ranges, TypeScript configs, compatibility docs and type fixtures | Package typechecks and focused type tests |
| Native package or install policy | Owning manifest, lockfile, CI setup and build prerequisites | Fresh install plus focused package build/tests |
| Container image or Testcontainers package | Workflow pre-pulls, image call sites, manifests, integration project names | Current integration workflow and configured test suites |
| Patched dependency | Version range, patch registration, patch file and lockfile patch hash | Fresh install and the behavior requiring the patch |

For a patched dependency, test the current release without the patch when
feasible and remove obsolete registration and files. Otherwise refresh the
patch using the repository's current package-manager workflow, verify that it
applies, and test that the behavior still requires it.

If an upgraded component lies on a measured performance path, use the existing
repository benchmark protocol. Do not invent a benchmark or claim a speedup
without a measurement.
