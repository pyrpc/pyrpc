# Privileged workflows

Use this reference for workflows that can publish packages, use secrets or write
credentials, process fork-originated changes, consume data from another run, or
write to the repository.

## Required boundaries

- Never run untrusted repository code with secrets or write credentials.
- Make the intended approval boundary explicit before fork-originated work can
  reach privileged execution.
- Validate cross-run data before use: expected source and identity, type, shape,
  and bounded size. Treat artifacts, caches, outputs, PR fields, and dispatch
  inputs as untrusted until validated.
- Make the checked-out revision and credential persistence explicit. Account
  for every write permission, secret, and token available to every step.
- Preserve release publication and other irreversible work until completion.
  Cancel only replaceable checks and previews.

## Find precedent and verify semantics

Search workflows by event, job purpose, action, and permission to find the
nearest equivalent trust boundary. Do not treat a routine check workflow as
precedent for a privileged publishing job.

Consult current GitHub documentation for event, token, secret, permission,
checkout, artifact, reusable-workflow, and environment semantics. Start with
workflow events, workflow syntax, and secure-use references. Record GitHub-only
verification that cannot be established by local YAML checks.
