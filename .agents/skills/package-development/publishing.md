# Publishing a package

Compare the package with a neighboring published package in the same family.
Do not infer the published payload from the source tree.

## Development and packed exports

- Keep development entrypoints and published entrypoints aligned by key. A
  source entrypoint becomes its built `dist` target; `@pyrpc/types` is the
  deliberate exception because it publishes its source.
- Confirm every public source entrypoint has one published counterpart, and no
  internal module becomes reachable through `exports` or `files`.
- Check `files` for every artifact the package needs. `packages/mcp` ships its
  README alongside `dist`; the libraries ship `dist`.
- If `publishConfig` is used, verify that the transformed manifest still points
  at the shipped files. pyRPC does not use it today.

## Inspect the payload

For npm, build the package and its workspace dependencies, then pack into a
temporary directory outside the repository:

```bash
npm run build --workspace=@pyrpc/<name>
(cd packages/<name> && npm pack --pack-destination <temp-directory>)
tar -tzf <temp-directory>/pyrpc-<name>-<version>.tgz
```

Inspect the file list and the packed `package.json`. The tarball should contain
the built entrypoints, declarations, and intended metadata, and no tests,
source maps, or local files that were not meant to ship.

For Python, use the same build path as the publish workflow:

```bash
uv build packages/<pkg> --outdir <temp-directory>
unzip -l <temp-directory>/<wheel>
```

Confirm the wheel contains `src/<module>`, the project metadata, and no tests or
bytecode caches. Do not publish from a local machine; publication belongs to the
tag workflow.

## Release coverage and order

Read `.github/workflows/publish.yml` before claiming a package is published:

- PyPI packages are built from an explicit list in `publish-pypi`. A new Python
  package must be added there.
- npm stages are ordered types, client, react, then the remaining adapters. A
  new npm package must be added to the stage that matches its dependencies.
- `@pyrpc/mcp` is not in the tag workflow. Do not silently add it; a release
  boundary change needs a maintainer decision.
- `skip-existing: true` on PyPI and the npm version checks make a rerun safe,
  but they do not publish a package that is missing from the job.

Version changes happen in release work through `scripts/release.mjs`, and every
PyPI and npm package releases in lockstep. Do not bump a single package inside
a feature branch. If you find version drift, report it instead of fixing it
there.

Publishing verification is complete when the packed npm and Python payloads
contain exactly the intended files, the package is covered by a publish stage or
the gap is reported, and no secret or local path is in the payload.
