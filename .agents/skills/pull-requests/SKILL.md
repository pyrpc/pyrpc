---
name: pull-requests
description: Deliver a pyRPC change through a branch, commits, and a pull request. Use when a requested implementation is ready to review, or when continuing an existing PR.
---

# Pull requests

A pull request is ready when its tests, implementation, comments, and
description are the simplest that cover the intended behavior.

This is the delivery step for a requested code change. If the human asked only
for a review, a diagnosis, a plan, a commit message, or a local patch, stop
before any write and report what you found.

Commit, push, and open or update the PR as the normal completion path. Merging,
pushing to `main`, tagging, publishing, force-pushing, deleting a branch, and
changing repository settings still need an explicit request in the current turn.

## 1. Re-establish the diff

```bash
git fetch origin main
git status --short
git diff --stat origin/main...HEAD
git diff
git log --oneline origin/main..HEAD
```

Read the full diff, not your memory of the work. If the branch contains
unrelated changes, report them instead of cleaning them up silently. Stage only
the paths that belong to this change.

## 2. Keep tests focused

Apply `.agents/skills/test-development/SKILL.md`. For a bug fix with a cheap
local path, apply `.agents/skills/tdd/SKILL.md` and keep its failing-before
evidence. Cover each intended behavior once, in the existing test file for the
module. Remove a duplicate case only when it asserts the same behavior. If the
change needs no test, record why in the PR body.

## 3. Simplify inside the diff

With tests passing, look for a smaller or more idiomatic version that uses
nearby helpers. Remove debugging output, scaffolding, and changes unrelated to
the task. Do not start a repository-wide refactor. Rerun the affected targeted
tests after a change.

## 4. Review as a maintainer

Apply `.agents/skills/review-branch/SKILL.md` to the whole range. Check failure
and interruption paths, resource cleanup, naming, public API consistency, docs,
security, and migration notes. For a public surface, apply
`.agents/skills/dx-review/SKILL.md`. For anything crossing the Python to
TypeScript boundary, apply `.agents/skills/contract-change/SKILL.md`. Fix
findings and review again until a pass produces none.

## 5. Clean up the record

- Comments explain why, not what. Remove comments that narrate the diff.
- No em-dashes, no emojis, American English.
- pyRPC has no changeset system. Release notes are generated from merged PR
  labels configured in `.github/release.yml`; a breaking change belongs in the
  PR body and the release note, not in a changeset file. Apply an existing
  label only when the human asked you to manage labels; otherwise name the
  intended category in the handoff.
- Never hand-edit `__pyrpc.ts`. If generated output is stale, run the generator
  and inspect the diff.

## 6. Run the validation table

Use the "Verify the change, not the repository" table in `.agents/AGENTS.md` for each
change type in the diff. Run the narrow rows, not the whole matrix. Report any
command that cannot run and the blocker. If a fix changes the diff, rerun the
affected rows.

## 7. Commit, push, and open or update the PR

Confirm the current branch is not `main`. If it is, create a feature branch that
follows `CONTRIBUTING.md` before committing. Then stage the relevant paths,
inspect what is staged, and commit with a clear subject. The PR title follows
Conventional Commits. Write the message to a temporary file outside the
repository.

```bash
git branch --show-current
git switch -c <type>/<slug>   # only when currently on main
git add <paths>
git diff --cached
git commit -F <message-file>
git push -u origin HEAD
```

Then create the PR, or update the existing one:

```bash
gh pr view --json number,title,state,isDraft

# New PR
gh pr create --base main --title "<type>(<scope>): <summary>" --body-file <body-file>

# Existing PR
gh pr edit <number> --body-file <body-file>
gh pr ready <number>   # only when it is still a draft
```

Write the body with:

- the problem,
- notable decisions and tradeoffs,
- breaking changes and the migration note, or "None",
- the commands actually run,
- `Regression check: <test or check> fails without the fix and passes with it`
  for a bug fix,
- `Closes #<issue>` for each resolved issue.

Do not narrate the diff. Fill `.github/PULL_REQUEST_TEMPLATE.md` honestly and
check only the subsystems and change types the diff contains.

For an existing PR, push normally and update the body. Do not force-push,
rebase, tag, merge, or change repository settings unless the human asked. Return
the PR URL and a short statement of what passed, what was deferred, and what a
reviewer should inspect.

The task is complete when the branch's checks pass or blockers are recorded, the
description matches the final diff, and the PR is open and ready for review.
