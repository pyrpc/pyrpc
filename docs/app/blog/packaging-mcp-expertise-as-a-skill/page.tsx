import Link from 'next/link'

export default function ShippingAnMcpSkillPost() {
    return (
        <article className="max-w-3xl mx-auto px-6 py-20">
            <div className="mb-12">
                <Link href="/blog" className="text-[10px] font-mono uppercase tracking-[0.2em] text-fd-muted-foreground hover:text-fd-foreground transition-colors">
                    &larr; Back to Blog
                </Link>
                <h1 className="text-2xl font-bold tracking-tight mt-6 mb-3">
                    Packaging MCP expertise as a skill: how pyrpc/mcp-skills was built
                </h1>
                <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-fd-muted-foreground">
                    <time>December 2, 2026 at 11:00am</time>
                    <span>&middot;</span>
                    <span>7 min read</span>
                </div>
            </div>

            <section className="prose dark:prose-invert max-w-none text-sm leading-relaxed space-y-5 text-fd-muted-foreground [&_strong]:text-fd-foreground">
                <p>
                    Documentation explains a product to a person. A skill explains a procedure to an agent. Those are
                    different artifacts with different shapes, and pyRPC had accumulated a lot of the second kind
                    without publishing any of it: how the docs MCP is put together, why the local MCP refuses to
                    execute anything, and the exact order in which an MCP server gets listed in directories. That
                    knowledge lived in commit history, blog posts, and one long runbook.
                </p>
                <p>
                    So it became a repository: <a href="https://github.com/pyrpc/mcp-skills" className="underline underline-offset-4 hover:text-fd-foreground">pyrpc/mcp-skills</a>,
                    three Agent Skills for building and shipping MCP servers, in the open format so any client can
                    install them with one command.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">What a skill actually is</h2>
                <p>
                    A skill is a directory with a <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">SKILL.md</code> inside it.
                    The file starts with YAML frontmatter and continues as Markdown instructions. Two fields are
                    required: <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">name</code> and
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">description</code>. The name must match the
                    parent directory, use lowercase letters, digits and hyphens only, and stay under 64 characters. The
                    description is capped at 1024 characters and is the only part an agent sees before deciding to load
                    the skill.
                </p>
                <p>
                    That last sentence is the whole design constraint. A skill is not a document the agent reads from
                    top to bottom; it is a procedure the agent loads when the description matches the task. So the
                    description has to say what the skill produces and when to use it, in the vocabulary of the person
                    asking. Everything else goes in the body, and the body can point at <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">references/</code>
                    for the long copy-paste material.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Three skills, one contract each</h2>
                <ul className="list-disc pl-5 space-y-2">
                    <li><strong>docs-mcp</strong> builds a hosted documentation server: two tools, <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">search_docs</code> and <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">get_doc</code>, over Streamable HTTP at <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">mcp.company.com/mcp</code>, stateless, read-only, no auth for public docs. It starts with inventorying the docs source, because reusing the site&rsquo;s own search index and markdown renderer is what keeps the server current.</li>
                    <li><strong>project-mcp</strong> builds a local stdio server that introspects a repository&rsquo;s live API surface, validates hypothetical calls without executing them, and regenerates clients as a dry run by default. Exactly three tools, and no execution tool at all, because the security claim is the product.</li>
                    <li><strong>mcp-listing</strong> is the distribution order: registry first, listing second, backlinks third, list entries last. It also carries the check that actually proves a Glama listing exists, which is the SVG title and not the HTTP status.</li>
                </ul>
                <p>
                    Each skill keeps its detail in a reference file: a TypeScript and a Python implementation for the
                    docs server, exact tool schemas and a Python skeleton for the project server, and every publishing
                    command with the eleven pitfalls for the listing skill.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Reproducing it, exactly</h2>
                <p>
                    Repository creation and file layout are the entire build step. There is no generator and nothing to
                    compile.
                </p>
                <pre className="bg-fd-muted/30 p-4 rounded-lg text-xs overflow-x-auto"><code>{`gh repo create pyrpc/mcp-skills --public \\
  --description "Agent skills for building and shipping MCP servers"

mkdir -p skills/docs-mcp/references \\
         skills/project-mcp/references \\
         skills/mcp-listing/references

# one SKILL.md per directory, then commit and push to main
git init -b main
git add -A
git commit -m "feat: add docs, project, and listing skills for MCP servers"
git push -u origin main`}</code></pre>
                <p>
                    The resulting tree is the format:
                </p>
                <pre className="bg-fd-muted/30 p-4 rounded-lg text-xs overflow-x-auto"><code>{`skills/
  docs-mcp/
    SKILL.md
    references/implementation.md
  project-mcp/
    SKILL.md
    references/tool-contract.md
  mcp-listing/
    SKILL.md
    references/publishing.md`}</code></pre>
                <p>
                    The frontmatter for one skill, complete:
                </p>
                <pre className="bg-fd-muted/30 p-4 rounded-lg text-xs overflow-x-auto"><code>{`---
name: docs-mcp
description: Build and ship a hosted documentation MCP server so AI coding
  clients can search and read a company's docs over Streamable HTTP. Use when
  someone asks for an MCP server for their documentation, a docs MCP, or an
  agent-readable docs endpoint.
license: MIT
compatibility: Requires an existing documentation source and a host that
  serves an HTTPS endpoint.
---`}</code></pre>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">The bug the format caught</h2>
                <p>
                    Validation is one command, and it is the reason to run it before announcing anything:
                </p>
                <pre className="bg-fd-muted/30 p-4 rounded-lg text-xs overflow-x-auto"><code>{`npx skills add pyrpc/mcp-skills --list`}</code></pre>
                <p>
                    The first run found two skills out of three. <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">project-mcp</code>
                    was skipped with a YAML parse error: <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">Nested mappings are not allowed in compact mappings</code>.
                    The description contained the phrase <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">API surface: introspect the live registry</code>,
                    and in YAML an unquoted colon followed by a space starts a mapping. A perfectly readable English
                    sentence silently deleted a skill from the repository&rsquo;s public surface.
                </p>
                <p>
                    The fix is one sentence, not a quoting layer: remove the colon. After that the same command reports
                    three skills. This is the useful lesson about the skills format: it looks like prose, it is parsed
                    like data, and the parser is what decides whether your work exists.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Making it findable</h2>
                <p>
                    Skills are distributed as ordinary git repositories, which is the part that makes them work outside
                    one vendor. The <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">skills</code> CLI clones the
                    repository, discovers every <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">SKILL.md</code> in
                    known locations including <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">skills/</code>, writes one canonical copy
                    into <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">.agents/skills/</code>, and symlinks it into the
                    agent folders it knows, from Claude Code to Codex and Cursor. One install covers the agents that
                    read that directory natively.
                </p>
                <pre className="bg-fd-muted/30 p-4 rounded-lg text-xs overflow-x-auto"><code>{`# everything
npx skills add pyrpc/mcp-skills

# one skill
npx skills add pyrpc/mcp-skills --skill docs-mcp

# discover it from search
npx skills find "mcp server"`}</code></pre>
                <p>
                    The directory at skills.sh ranks by anonymous install counts and indexes public repositories, so
                    searchability is a consequence of publishing an honest public repo with valid files. The badge is
                    just a rendered install count:
                </p>
                <pre className="bg-fd-muted/30 p-4 rounded-lg text-xs overflow-x-auto"><code>{`[![skills.sh](https://skills.sh/b/pyrpc/mcp-skills)](https://skills.sh/pyrpc/mcp-skills)`}</code></pre>
                <p>
                    What we deliberately did not do matters as much as what shipped. No scripts, because a skill is
                    instructions and a half-maintained helper script is worse than none. No copy of the pyRPC servers
                    inside the repo, only the contract and a reference implementation, so the skill cannot drift into a
                    stale fork of its own example. And no invented marketplace submission, because the distribution
                    channel is the repository plus the CLI, and the directory reads installs.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Try it on your own product</h2>
                <p>
                    The two servers exist on opposite ends of a spectrum: one serves public documentation and touches
                    nothing, the other imports a repository and touches only generated files. That is why they are two
                    skills instead of one, and why the third skill is about being found rather than being built.
                    Install them, point an agent at a docs site or a backend, and the procedure is the same one that
                    produced <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">mcp.pyrpc.com</code> and
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc mcp</code>.
                </p>
                <p>
                    Repository: <a href="https://github.com/pyrpc/mcp-skills" className="underline underline-offset-4 hover:text-fd-foreground">github.com/pyrpc/mcp-skills</a>.
                    The servers it encodes are documented at <Link href="/docs/ai-resources/mcp" className="underline underline-offset-4 hover:text-fd-foreground">the MCP guide</Link>.
                </p>
            </section>
        </article>
    )
}
