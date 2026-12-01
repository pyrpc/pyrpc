# pyRPC check action

Runs [`pyrpc check`](https://pyrpc.com/docs/get-started/ci) on every pull
request: the job fails when the committed `__pyrpc.ts` no longer matches the
Python procedures, and the exact call sites the contract change breaks are
posted once as a sticky comment that later pushes update in place instead of
appending.

```yaml
name: Contract

on:
  pull_request:
    branches: ["main"]

permissions:
  contents: read
  pull-requests: write

jobs:
  pyrpc-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: pyrpc/pyrpc/.github/actions/pyrpc-check@v0
        with:
          working-directory: .
```

## Inputs

| Input | Default | Meaning |
|---|---|---|
| `working-directory` | `.` | Directory containing `pyrpc.json`; `uv sync` and `pyrpc check` run there |
| `comment` | `true` | Post or update the sticky PR comment |

## Outputs

| Output | Meaning |
|---|---|
| `status` | Exit code of `pyrpc check`, `0` when the types are in sync |
| `report` | Path to the captured report on the runner |

## What it needs

- A uv project: the action runs `uv sync` in `working-directory`, so
  `pyrpc-core` must be installed there.
- A `pyrpc.json` and at least one client root, written by `pyrpc dev`.
- `permissions: pull-requests: write` on the calling job for the comment.
  Without it the check still runs and still fails the job, but nothing is
  commented.
- Node, for the type check. It runs only when `__pyrpc.ts` is stale, so a pull
  request that keeps the types current needs no Node setup in the job. When it
does run, the report is only complete if the client's dependencies are
installed, so add a step such as `npm ci` in the client root before the action
if your project does not already install them.

Fork pull requests are checked but never commented: their `GITHUB_TOKEN` is
read-only. The action passes no secrets to any step.
