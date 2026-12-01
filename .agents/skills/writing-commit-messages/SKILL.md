---
name: writing-commit-messages
description: Draft a commit message or PR title for pyRPC in Conventional Commits form, with the right type, scope, and body. Use when the human asks for a commit message, a PR title, or a squash commit subject, or when preparing a branch for review.
---

# Writing commit messages

The PR title becomes the squash commit, so the subject is the permanent record.
Write it first and treat the body as supporting evidence.

If the human asked only for a message or a title, show it and stop. If they
asked you to implement and deliver a change, committing is part of the normal
delivery path; use `.agents/skills/pull-requests/SKILL.md` for the branch, push,
and PR. Merging, tagging, and publishing still need a separate request.

## Format

```text
<type>(<scope>): <summary>

<body>
```

## Subject line

- Type, one of: `feat`, `fix`, `chore`, `docs`, `perf`, `refactor`, `test`,
  `build`, `ci`, `security`.
- Scope, one of: `core`, `adapter`, `client`, `codegen`, `mcp`, `docs`,
  `release`, `cli`. Use the subsystem the diff actually changes. If a change
  spans several, the PR is too broad; name the primary one and split the rest.
- Summary: lowercase start, imperative mood, no trailing period, under about 60
  characters including type and scope.
- No emojis and no em-dashes.

Examples that match this repository:

```text
feat(core): add named parameters support
fix(client): prevent null reference on timeout
chore(deps): bump pydantic to 2.x
security(codegen): tighten path traversal guard
```

## Body

Only when the subject cannot carry the change. Three things, in plain prose:

1. What changed.
2. What the previous behavior was.
3. How the new behavior works.

Wrap at 72 characters. Reference issues on their own line (`Closes #123`,
`Refs #456`). Keep it to a few paragraphs. Restating the diff is noise; the why
and the user-visible effect are the value.

Omit the body for a change the subject fully describes.

## Attribution

Never credit the tool. Commits carry the human author only:

- no `Co-Authored-By` trailers naming an assistant, agent, or editor,
- no `Generated with` footer,
- no byline or session link in the body.

The rule covers every commit you create or amend, including fixups, squashes,
and rewritten history. PR titles and bodies follow it too.

## Workflow

1. Read the diff against the base branch, not your memory of the work.
2. Identify the subsystem from the changed paths, using the table in
   `CONTRIBUTING.md`.
3. Decide whether the change is breaking. If a user must regenerate
   `__pyrpc.ts`, change a decorator, change `pyrpc.json`, or change a call site,
   say so in the body and in the PR description.
4. Draft the subject, then the body.
5. If the human asked only for a draft, show it and stop. If the change is being
delivered, use the message in the commit as part of the pull-request flow.

## Failures to avoid

- A subject that names the file instead of the behavior.
- A type that does not match the change (`fix` for a feature is the common one).
- A body that explains how hard the change was instead of what it does.
- Bundling a refactor into a feature commit. Split the branch.
- An attribution trailer or `Generated with` footer appended to the message.
