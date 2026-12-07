---
name: dx-review
description: Review a proposed or implemented pyRPC public surface against the product DX standard, and decide whether it should ship, ship smaller, be deferred, or be rejected. Use when adding or changing a CLI command, flag, config field, decorator, client method, adapter export, default value, or error message.
---

# DX review

Use this before writing the code for a public surface, not after. The goal is to
find the smallest version that solves the user's problem, and to remove choices
the tool can make itself.

## Product standard

The product promise is a Python developer adding pyRPC, running one command, and
writing a typed TypeScript call. The target is under two minutes for a developer
who already has a backend and frontend; this target has not been measured.

DX is the total cost of decisions, concepts, steps, and recovery. The product's
five invariants are:

1. One install per ecosystem: `uv add pyrpc-core[fastapi]` and
   `npm install @pyrpc/client`.
2. One default command: `pyrpc dev` starts the native server, watches Python
   files, regenerates types, and wires the alias.
3. One config file: `pyrpc.json`, written by the first-run wizard; hand-editing
   it is possible but never a prerequisite.
4. Zero schemas: types come from Python, without a second contract source.
5. Errors name what happened, the responsible value or path, and the exact
   command or edit that resolves it.

Abstraction is useful when it removes work and a tax when it moves work. Before
adding a layer, flag, mode, or option, confirm that it removes a user decision,
has two real callers or is a product guarantee, leaves one obvious path,
prefers detection or a default over configuration, fits in one sentence with
no caveat, and can be deleted in one commit. A new flag is not a fix for a bad
default. The preferred verdicts are ship, ship smaller, defer until a second
caller exists, or reject. "Ship with a flag" is not a verdict.

Complexity is acceptable when it is invisible and load-bearing, such as stable
generated output, adapter translation, and error taxonomy. It should not leak
into the first five minutes. Existing applications of this standard include
the confirmed framework detection in the wizard, `pyrpc dev --yes` failing
rather than guessing, `get_registry_schema()` as the only schema source, the
idempotent tsconfig alias injection, and the missing-bundler-alias error.

For a new or changed public surface, answer these questions:

- Does its name mean the same thing on both sides of the boundary?
- Does the zero-config path work without configuring it?
- Does it create a second way to do something?
- What does the user see when it fails?
- Can the user stop using it without rewriting their app?
- What would it cost to delete in two years?
- Is the first documentation snippet copy-pasteable and runnable?

A user-facing error states, in order, what happened, the value, path, or file
that caused it, and the exact next action. Never use a traceback as the only
output, say "invalid config" without identifying the file/key/accepted values,
ask users to fix something the tool can fix itself, or describe a command
without quoting it.

`<client>/__pyrpc.ts` is the user's committed, reviewable file. Its header names
the generating command, the pyRPC version that produced it, and the docs and
repository links; that line is the surface most users see, because it lands in
every review diff. Output has stable ordering and no timestamps, absolute paths,
machine names, or other environment-specific values. Regenerating an unchanged
schema with the same pyRPC version must produce no diff, and generated files
must never be hand-edited. A diff larger than the schema change, or one caused
by anything other than the pyRPC version in the header, indicates a bug.

The executable examples and docs fences are also part of the product truth:
examples are checked by `scripts/verify_examples.py`, and docs snippets marked
`python test` run through `scripts/check_docs_code.py`. New public surfaces
answer the checklist above; DX regressions are reviewed as product bugs.

The explicit product non-goals live in `ROADMAP.md`; do not relitigate them in
a public-surface review.

## 1. Name the user cost

State in one sentence each:

- Who hits this, and how often.
- What they do today instead.
- What it costs them: time, a bug class, or a concept they must learn.

If you cannot name the cost, stop. There is nothing to review.

## 2. Count the additions

Tally what the user must now learn or do:

- new concepts (nouns),
- new commands or steps,
- new config keys or flags,
- new files,
- new failure modes.

Zero additions with a solved problem is the ideal outcome. Any addition must be
paid for by removing a decision, not by relocating one.

## 3. Apply the simplification test

Apply the simplification test above. Any "no" means go back to step 2 and
shrink the change.

## 4. Walk the failure path

Write the exact text the user sees for:

- a missing or wrong value,
- a version mismatch,
- a misconfigured client root or bundler alias,
- a failure that happens inside their framework.

Apply the error standard above. If the message needs a doc link to be
actionable, rewrite the message.

## 5. Check the exit

- Can the user stop using this without rewriting their app?
- Does it work with the zero-config path and all four client frameworks?
- Does it work in CI with `--yes` and no interactive prompts?
- Does it add a required step to the first five minutes? If so, reject or
  default it.

## 6. Write the verdict

Reply in this shape:

```
Verdict: ship | ship smaller | defer | reject
Smallest version: <the change, in one sentence>
Adds: <concepts, steps, flags, files>
Removes: <decisions or work the user no longer does>
Failure message: <the literal first line they see>
Open question: <only if a maintainer decision is genuinely required>
```

"Ship smaller" is the expected answer more often than "ship". "Ship with a flag"
is not a verdict; a flag that defaults off is a deferred feature with a
maintenance cost.

## Anti-patterns

- A flag that exists because the default is wrong.
- A second API for the same outcome, without deprecating the first.
- An abstraction with one implementation and one caller.
- A silent fallback where an error would teach the fix.
- A config key that could be detected from the project.
- A new command that is a required step before the first typed call.
- An error that names the symptom but not the responsible value.
