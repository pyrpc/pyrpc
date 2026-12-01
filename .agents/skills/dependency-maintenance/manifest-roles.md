# Manifest roles

Inspect the nearest package with the same integration shape before adding or
moving a dependency. Select the role based on who provides it at runtime:

| Role | Use when | Completion check |
|---|---|---|
| `dependencies` | Published runtime code needs its own installed copy | A packed consumer receives it without adding an undeclared package |
| `peerDependencies` | Consumers provide a shared package or the public API integrates with their copy | The range states supported consumer versions; add a development entry when local builds or tests need an installed copy |
| `devDependencies` | Only repository build, test, type, benchmark, or code-generation work needs it | Published runtime code and declarations do not require consumers to install it |
| `optionalDependencies` | A runtime feature handles absence and install failure must not block base use | Focused checks cover both package-present and package-absent behavior |
| Optional peer (`peerDependenciesMeta`) | A consumer-provided integration is genuinely optional | Keep the peer in `peerDependencies`; load or require it only when selected |

Role selection is complete when each changed entry has a justified role and
peer compatibility remains independent from the version used for repository
validation. For Python packages, keep runtime requirements in the owning
package's `[project].dependencies` and development-only tools in the workspace
dev group unless the package itself documents another convention.
