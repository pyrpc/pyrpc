---
name: ci-maintenance
description: Author or review pyRPC GitHub Actions workflows, workflow triggers, permissions, actions, artifacts, concurrency, or publishing. Use when changing .github/workflows or action references.
---

# CI maintenance

Treat a workflow change as a change to a trust boundary, not just YAML. This
skill covers `.github/workflows/test.yml` and the tagged release workflow in
`.github/workflows/publish.yml`.

## 1. Establish intent and scope

Decide whether this is a review or an implementation. Reviews report
evidence-backed findings without edits. Implementations make the smallest
change that preserves the required trust boundary.

Read every affected workflow and caller. List the affected jobs, triggers,
external actions, artifacts, and secrets before editing. For each job, record:

- event and actor, including whether fork-originated code can run,
- checked-out revision and any reusable workflow or action,
- token permissions and credentials available to steps,
- untrusted inputs and where they flow, including refs, PR fields, outputs,
  artifacts, caches, and generated files,
- whether the work is replaceable (tests) or must complete (publication).

For platform-specific behavior, consult the current GitHub documentation.
Local workflow precedent does not establish GitHub event or token semantics.

## 2. Apply repository and security rules

- Keep routine pull-request checks on the existing `pull_request` boundary.
- Keep publishing on the existing version-tag boundary; do not move secrets or
  publication credentials into untrusted PR execution.
- Grant the minimum `GITHUB_TOKEN` permissions required, at job scope where
  possible. State why any write permission is necessary.
- Do not interpolate untrusted expressions directly into shell source. Pass
  them through environment variables, then validate and quote before use.
- Make checkout revision, credential persistence, and action inputs explicit
  when they affect trust.
- Pin third-party actions to full commit SHAs only when the repository adopts
  that policy; include the upstream version in a comment and verify the SHA.
  Current workflows use version tags, so do not silently mix pinning policies.
- Add realistic timeouts and concurrency only when interruption is safe. Do
  not cancel release publication midway through irreversible package uploads.
- Validate cross-run or downloaded data for expected source, identity, type,
  shape, and bounded size before using it in commands or privileged steps.

For forks, secrets, release publication, cross-run artifacts, or other
privileged workflows, use `privileged-workflows.md` before editing.

## 3. Verify

Run the narrowest available YAML/workflow validation and the repository checks
for every affected job. Inspect the full diff, not only the changed hunk.
Identify checks that require GitHub-hosted runners, actual fork events, secrets,
or a release tag; local validation cannot prove those behaviors.

The task is complete when each affected job's trust boundary is accounted for,
all applicable local checks pass or are reported, and GitHub-only verification
is named explicitly.
