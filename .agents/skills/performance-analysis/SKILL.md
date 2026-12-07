---
name: performance-analysis
description: Measure and report pyRPC runtime or TypeScript compiler performance without overstating the result. Use when asked for a benchmark, a latency or throughput comparison, a regression check, or compiler cost analysis.
---

# Performance analysis

pyRPC has no committed benchmark suite. The roadmap lists baseline latency and
throughput per adapter as future work. Do not add a harness, threshold, or CI
benchmark inside an unrelated change; propose it separately.

A single unpaired run is not evidence. Validate correctness with the focused
tests for the changed path before measuring.

## Runtime claims

- Measure one operation in one environment: same machine, same Python and Node
  versions, same payload, same server mode. Do not compare a laptop run to CI.
- Compare committed revisions in the same session, using separate checkouts or
  worktrees. Do not infer a difference from before and after in one dirty tree.
- Warm up reusable state, then run at least 30 repetitions. Report the median,
  the p95, and the sample count. One number is exploratory.
- Keep setup outside the measured region unless setup is the operation. Close
  servers, clients, and event loops. Pin test servers to `127.0.0.1`.
- Separate protocol cost from framework cost. Measure the adapter path and the
  core interpreter path when the claim is about one of them.
- Report the exact command, commit SHAs, payload size, concurrency, and machine.
  If any is missing, label the result exploratory.

## Compiler cost

- Use the package's own `tsconfig.json`; do not measure a synthetic config for a
  package claim.
- Baseline with `npx tsc -p packages/<pkg>/tsconfig.json --noEmit
  --extendedDiagnostics`.
- For a trace, add `--generateTrace <temp-directory>` to the same command.
- Compare the same package pair and TypeScript version. Report check time and
  instantiation counts, not wall time that includes a cold install.
- Do not claim a type-level improvement from one run. Do not change a public
  type only to lower a number.

## Report

State what was measured, what was not, and whether the result supports the
claimed change. If no repeatable protocol was run, say the result is exploratory
and do not put a speedup figure in docs or a release note.

The task is complete when the measured operation, revisions, environment,
sample count, and result are reported together, or the analysis is explicitly
reported as not measured.
