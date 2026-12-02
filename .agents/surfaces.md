# Surfaces

One change, several places. This file says what each surface owns, when a change
must touch it, and what is checked automatically. Nothing here blocks a pull
request. `scripts/check_surfaces.py` warns, and
`.github/workflows/surfaces.yml` reports it as an advisory job.

The rule is simple: a surface is a place where the same fact is repeated. If you
change a fact, find every row that repeats it. If a surface only links to the
source, leave it alone.

## The surfaces

| Surface | Source of truth | Update when | Checked by |
|---|---|---|---|
| Library | `packages/*/src/` | protocol, procedures, adapters, CLI, or error text change | `test.yml`, the verify matrix in `.agents/AGENTS.md` |
| TypeScript packages | `packages/{client,types,react,next,vue,svelte}/src/` | a Python contract or a client surface changes | `test.yml`, `npm run typecheck --workspaces` |
| Docs | `docs/content/docs/` | behavior, install, naming, or error text changes | `scripts/check_docs_code.py`, the `ai-docs` skill |
| Landing page | `docs/app/(home)/` | the pitch, install command, or headline changes | `npm run lint --prefix docs` |
| Blog | `docs/app/blog/` | a post announces the change, and it is registered in `docs/app/blog/page.tsx` | `npm run lint --prefix docs` |
| MCP distribution | `packages/mcp/`, `server.json`, `mcp-listing.md`, `glama.json`, `Dockerfile` | MCP tools, install, or version changes | `scripts/check_surfaces.py`, the handshake in `mcp-listing.md` |
| Skills pack | `github.com/pyrpc/skills` | a decision, a rule, or a docs link changes | `npx skills add pyrpc/skills --list`, `scripts/check_surfaces.py` |
| Contributor skills | `.agents/skills/`, `.agents/AGENTS.md` | a workflow, a rule, or a skill changes | `python3 scripts/check_agent_docs.py` |
| Architecture | `architecture/` | a component, boundary, or call path changes | review by hand, LikeC4 model |
| Branding | `docs/public/branding/` | the mark, wordmark, or cover changes | `scripts/check_surfaces.py`, README and docs images |

## Docs are the only authored copy

`docs/content/docs/` is the source. The LLM text, the per-page Markdown, and the
docs MCP read from it at request time. Never write a second copy of a page in
another folder, and never edit a derived output directly. If wording needs to
change, change the page.

The blog is different. It is deliberate prose about a change, so it stays hand
written and registered by hand in `docs/app/blog/page.tsx`.

## Skills are a layer, not a copy

`github.com/pyrpc/skills` holds decisions and the failure modes the docs do not
make obvious, then links to the pages that own each topic. When a procedure
changes in the docs, check that the link still points at a page that says the same
thing. Do not paste the procedure into the skill.

## One version everywhere

`pyproject.toml` at the root is the version. Python packages, npm packages, and
`server.json` follow it in the same release commit. `@pyrpc/mcp` is the one
standalone distribution and keeps its own `0.1.x` version.

## Design changes need a doc first

These do not belong in a feature branch, and they do not belong in a surface
either. The library behavior changes first, the docs describe it, and then the
landing page and the skills pack follow:

- the JSON-RPC wire format, `pyrpc.json`, or a generated `__pyrpc.ts` shape,
- a public export, a CLI flag, or an error message,
- a minimum Python or Node version.

`.agents/AGENTS.md` already lists these under "Stop and ask". A migration note
belongs in the same PR as the change.

## What is checked, and what is not

Checked automatically:

- every local asset the README points at exists,
- every adapter extra named in the README or the docs exists,
- every `npx skills add` source names a real repository,
- the workspace version matches the packages and `server.json`,
- `server.json` still names this repository.

Checked by hand, in review:

- the paragraph a docs page and a skill both describe still agree,
- the landing page still promises what the library does,
- the architecture model still matches the call path,
- the blog post reads correctly once the change ships.

## Add a surface

If a new place starts repeating a fact, add a row here with its source of truth,
its trigger, and its check. If the check is mechanical, add it to
`scripts/check_surfaces.py` and let the workflow report it. If it cannot be
mechanical, say so in the row and expect a reviewer to look.
