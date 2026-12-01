# Generated migration reference

Status: not adopted. pyRPC has no generated migration reference and no API diff
tool. Do not add one as part of an API change.

When a generator exists:

- generate from explicit committed refs that contain both the old and new API,
  read through detached worktrees rather than the working tree,
- run the check before writing, then regenerate,
- inspect the diff for unrelated movement, stale references, and entries for
  APIs that did not change,
- explain every generated difference,
- if the API change is uncommitted, update known entries, defer the check and
  regeneration, and report the limitation. Do not create a temporary commit
  only to run the tool.

Until then, the reviewable migration record is the PR body and the release
notes, with the affected symbols listed by hand.
