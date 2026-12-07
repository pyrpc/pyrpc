---
name: dependency-maintenance
description: Add, move, or update pyRPC dependencies, package managers, runtimes, package tooling, container images, or dependency policy. Use when changing Python or npm manifests, lockfiles, engines, patches, or Dependabot configuration.
---

# Dependency maintenance

Treat dependency changes as synchronization across all places that declare,
install, test, publish, or promise compatibility. Derive commands and versions
from this repository rather than importing another project's workflow.

## Discover

When the work adds, moves, or renames a package rather than changing an
existing manifest, load `.agents/skills/package-development/SKILL.md` first.

Read the affected package manifests and scripts, root `pyproject.toml`,
`package.json`, lockfiles (`uv.lock` and `package-lock.json`), relevant CI jobs,
release workflow, and compatibility documentation. Search for the dependency
and each current version, range, runtime input, image, patch, and engine claim.
Classify each result as a development version, tested version, peer range,
minimum supported version, advertised minimum, or intentional difference.

For JavaScript dependencies, use the correct role:

| Role | Use when | Completion check |
|---|---|---|
| `dependencies` | Shipped runtime code needs the package | Packed consumer gets it without an undeclared install |
| `peerDependencies` | Consumer supplies a shared package or public API uses the consumer's copy | Compatibility range is intentional; add a development entry if local checks need it |
| `devDependencies` | Only repository build, test, typecheck, or codegen needs it | Shipped code and declarations do not require it |
| `optionalDependencies` | Feature works when absent and install failure must not block base use | Test both present and absent paths |

Inspect the nearest package with the same integration shape before selecting a
role. A peer range is a support promise, not a copy of the version used in CI.

## Choose the change scope

A package-local update is valid only if runtime, compiler, package manager,
images, patches, engines, and shared tooling policy remain unchanged. Update
only the owning manifest and its lockfile.

If a coordinated surface changes, update every affected source before
installing: root and package manifests, lockfiles, setup actions, workflows,
engines, compatibility docs, tests, generated files, image call sites, and
patch policy as applicable. Keep all PyPI and npm package release versions in
lockstep as required by `PYRPC.md`.

For image or container changes, search workflow pre-pulls, image call sites,
package manifests, and integration project names. Do not add an image entry to
Dependabot unless the repository actually contains a supported manifest or
Dockerfile at the configured directory.

## Install and finish

After all coordinated edits, use the package manager already specified by the
repo. Inspect install warnings and the semantic lockfile diff, including
specifiers, resolutions, duplicate transitives, peer changes, integrity,
patches, and lifecycle effects. An install exit code alone is not enough.

Run the narrowest checks covering the changed package and every selected
synchronization point. Repeat repository searches and account for each match;
explain any intentionally unchanged compatibility point.

The task is complete when manifests and lockfiles agree, compatibility claims
are intentional, every search result is classified, lockfile churn is
explained, and applicable checks pass or are reported as not runnable.
