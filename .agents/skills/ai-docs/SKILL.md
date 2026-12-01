---
name: ai-docs
description: Edit pyRPC's AI-consumable documentation sources and maintain the LLM text, per-page Markdown, and docs MCP outputs. Use when editing docs/content/docs or changing how these outputs are produced.
---

# AI documentation

Unlike Effect's separate AI-docs source corpus and generated `LLMS.md`, pyRPC's
canonical docs content under `docs/content/docs/` is the source of truth. The LLM
routes and docs MCP expose that content; they are not separately authored
copies.

## Discover the affected surface

1. Read `docs/README.md` and the relevant content page, nearby pages, and
   navigation metadata.
2. For output changes, inspect the current implementation and its tests:
   - `docs/lib/source.ts` owns page loading and `getLLMText`.
   - `docs/app/llms.txt/route.ts` builds the page index.
   - `docs/app/llms-full.txt/route.ts` concatenates all page content.
   - `docs/app/llms.mdx/docs/[[...slug]]/route.ts` serves one page as Markdown.
   - `docs/app/api/mcp/route.ts` exposes page content through MCP.
3. Identify every affected output and consumer before editing. Keep their
   content derived from the same source; do not add a parallel authored copy.

## Change the sources

- Edit docs prose in `docs/content/docs/` and preserve the surrounding MDX
  frontmatter, code-fence conventions, and neighboring voice.
- Change route or shared transformation code only when the output behavior
  itself needs to change.
- Do not invent a generation command: these routes are produced dynamically
  from the Fumadocs source, not from an `ai-docgen` build step.
- Keep generated or derived output changes explainable from the source change.

## Verify

Run the narrow checks that cover the changed surface:

```bash
uv run python scripts/check_docs_code.py
npm run test --prefix docs
npm run types:check --prefix docs
```

Run only applicable checks. When page content changes without executable
snippets or TypeScript source changes, the docs code check is the relevant
content validation; the docs test and type check are for affected implementation
or test code. Review the changed source and tests together, and report any
check that cannot run.

The task is complete when the edited source is correct, every affected LLM or
MCP output still derives from it, and applicable validation passes or is
reported as unavailable.
