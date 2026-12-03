import Link from 'next/link'

export default function OneMapTenSurfacesPost() {
    return (
        <article className="max-w-3xl mx-auto px-6 py-20">
            <div className="mb-12">
                <Link href="/blog" className="text-[10px] font-mono uppercase tracking-[0.2em] text-fd-muted-foreground hover:text-fd-foreground transition-colors">
                    &larr; Back to Blog
                </Link>
                <h1 className="text-2xl font-bold tracking-tight mt-6 mb-3">
                    Ten surfaces, one fact: the map that keeps pyRPC in sync
                </h1>
                <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-fd-muted-foreground">
                    <time>December 3, 2026 at 11:00am</time>
                    <span>&middot;</span>
                    <span>8 min read</span>
                </div>
            </div>

            <section className="prose dark:prose-invert max-w-none text-sm leading-relaxed space-y-5 text-fd-muted-foreground [&_strong]:text-fd-foreground">
                <p>
                    A library, a README, a docs site, a landing page, a blog, an MCP distribution,
                    a skills pack, a set of contributor skills, an architecture model and a folder of
                    brand assets. Every one of them repeats something about pyRPC, and every one of
                    them is edited separately. That is not a bug in any single file. It is the shape
                    of a project that got big enough to have surfaces.
                </p>
                <p>
                    The failure mode is quiet. A version number lives in three places, an adapter
                    extra is named in the README and in a docs page, a skill install command points
                    at a repository that has to exist. When one of those drifts, nothing crashes,
                    nothing fails, and a reader just gets the wrong instruction. So we wrote the
                    places down and turned the mechanical half of the question into a check.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">The rule that makes it short</h2>
                <p>
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">.agents/surfaces.md</code>{' '}
                    is a table with four columns: surface, source of truth, when to update it, and
                    what checks it. Ten rows, 85 lines, and one definition that keeps the list from
                    growing into a documentation project of its own.
                </p>
                <p>
                    A surface is a place where the same fact is repeated. If a place only links to
                    the source, it is not a surface, and it stays untouched. That is what keeps
                    derived outputs out of the map: the LLM text, the per-page Markdown, and the
                    docs MCP all read from{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">docs/content/docs/</code>{' '}
                    at request time, so there is nothing to keep in sync. Docs are the only
                    authored copy. If a page needs different wording, change the page.
                </p>
                <p>
                    The blog is the deliberate exception and the file says so. It is prose about a
                    change rather than a restatement of one, so it stays hand written and hand
                    registered in{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">docs/app/blog/page.tsx</code>.
                    The skills pack is a layer, not a copy: decisions and failure modes, with links
                    to the pages that own each topic. And the version is still one version, with the
                    root{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyproject.toml</code>{' '}
                    as the source and{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">@pyrpc/mcp</code>{' '}
                    the one standalone distribution.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">The checks, and the number five</h2>
                <p>
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">scripts/check_surfaces.py</code>{' '}
                    is 211 lines and five checks: every local asset the README points at exists,
                    every{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc-core[...]</code>{' '}
                    extra named in prose exists, every{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">npx skills add</code>{' '}
                    source is{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc/skills</code>,
                    every Python and npm package matches the workspace version, and{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">server.json</code>{' '}
                    still names this repository and this version.
                </p>
                <p>
                    Five is not an arbitrary number. Each check corresponds to a row that repeats a
                    fact mechanically, and each one is a fact that had already drifted at least once
                    in the last month. The rest of the table is a review question, and the file says
                    that out loud instead of pretending a script covers it: whether a docs paragraph
                    and a skill still describe the same procedure, whether the landing page still
                    promises what the library does, whether the architecture model still matches the
                    call path, whether the blog post reads correctly once the change ships.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Advisory on purpose</h2>
                <p>
                    The script prints findings and exits 0. The workflow is one job with{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">continue-on-error: true</code>{' '}
                    and writes to{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">$GITHUB_STEP_SUMMARY</code>,
                    so drift is reported on the pull request instead of blocking it.
                </p>
                <p>
                    That is a deliberate first stage. A new gate that fails pull requests on day one
                    spends its credibility on the findings nobody expected, and the map is new enough
                    that the checks need a week of real pull requests before they can be trusted.
                    The exit path is written in the script and in the workflow comment:{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">--strict</code>{' '}
                    turns findings into a failure, and removing{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">continue-on-error</code>{' '}
                    makes the job required. The pull request template also gained a Surfaces
                    checklist, so the review question is asked even when the script stays quiet.
                </p>
                <p>
                    The first real run is the argument for the whole thing:
                </p>
                <pre className="bg-fd-muted/30 p-4 rounded-lg text-xs overflow-x-auto"><code>{`python3 scripts/check_surfaces.py

surfaces: 5 checks, 1 findings
  warning: version: packages/pyrpc-fastapi/pyproject.toml is 0.14.1, workspace is 0.14.0`}</code></pre>
                <p>
                    One finding, and it is real. The FastAPI adapter was bumped to 0.14.1 for the
                    batch fix while the workspace stayed at 0.14.0, which is a release question and
                    not a docs question. A blocking gate inside an unrelated pull request would have
                    put that decision in the wrong hands. An advisory line puts it in the summary
                    where it belongs, and the release commit can settle it.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">The same week, the smaller surfaces</h2>
                <p>
                    The map landed alongside four small corrections that are exactly the kind of
                    thing it is for:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                    <li>The README got a real cover. A transparent wordmark, then an <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">h1</code>, then an <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">h4</code>, then badges read as four stacked pieces rather than one image. Two 2560x640 banners built from the existing wordmark assets replaced them: one dark and one light, selected with <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">&lt;picture&gt;</code> and <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">prefers-color-scheme</code>, with badges and links inside the same centered block. That is the Branding row.</li>
                    <li>The skills page told people to run <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">npx skills add pyrpc</code>, which resolves to <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc/pyrpc</code> and fails with <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">SKILLS_GIT_CLONE_FAILED</code>. The repository it meant, <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc/skills</code>, now exists with one thin skill, and the page installs from it. That is the Skills pack row, and its check is the one that would have caught the old command.</li>
                    <li>The issue templates got numbers and a documentation form, so a docs request stops being a bug report with a vague title.</li>
                    <li>The new issue chooser gained contact links to the docs site and to Discussions, so a question does not become a bug report at all.</li>
                </ul>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">The counterexample</h2>
                <p>
                    The same day, a Dockerfile for the local MCP server was verified and closed.
                    The map still named{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">Dockerfile</code>{' '}
                    in the MCP distribution row, so for a while the row pointed at a build
                    recipe that was not in the repository, and nothing failed because of it.
                </p>
                <p>
                    That is the honest limit of the design. A map lists the places a fact is
                    repeated; it does not create them and it does not delete them. The row was
                    removed in a follow-up pull request, and the image can come back with a row
                    and a check of its own. Either way the map is the place where that decision
                    is visible.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Adding a surface</h2>
                <p>
                    The file ends with one instruction for the next person: if a new place starts
                    repeating a fact, add a row with its source of truth, its trigger, and its check.
                    If the check can be mechanical, add it to the script and let the workflow report
                    it. If it cannot, say so in the row and expect a reviewer to look.
                </p>
                <p>
                    That sentence is the whole system. The map is not a promise that everything is
                    in sync, it is a list of where to look, with a script that catches the cheap
                    half. The docs standard it sits beside is in{' '}
                    <Link href="/docs/community/contributing" className="underline underline-offset-4 hover:text-fd-foreground">the contributing guide</Link>,
                    and the full table is <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">.agents/surfaces.md</code>.
                </p>
            </section>
        </article>
    )
}
