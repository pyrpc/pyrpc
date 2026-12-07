import Link from 'next/link'

export default function TheDockerfileWeClosedPost() {
    return (
        <article className="max-w-3xl mx-auto px-6 py-20">
            <div className="mb-12">
                <Link href="/blog" className="text-[10px] font-mono uppercase tracking-[0.2em] text-fd-muted-foreground hover:text-fd-foreground transition-colors">
                    &larr; Back to Blog
                </Link>
                <h1 className="text-2xl font-bold tracking-tight mt-6 mb-3">
                    The Dockerfile we closed: an image is not a listing
                </h1>
                <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-fd-muted-foreground">
                    <time>December 3, 2026 at 9:00am</time>
                    <span>&middot;</span>
                    <span>6 min read</span>
                </div>
            </div>

            <section className="prose dark:prose-invert max-w-none text-sm leading-relaxed space-y-5 text-fd-muted-foreground [&_strong]:text-fd-foreground">
                <p>
                    The pyRPC local MCP server was already listed at{' '}
                    <a href="https://glama.ai/mcp/servers/pyrpc/pyrpc" className="underline underline-offset-4 hover:text-fd-foreground">glama.ai/mcp/servers/pyrpc/pyrpc</a>{' '}
                    before the repository had a build recipe at its root. A directory that
                    builds a repository needs something to build, and this repository is a
                    Python workspace with an arbitrary number of backend frameworks in it. So
                    we added a <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">Dockerfile</code>{' '}
                    and a <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">.dockerignore</code>,
                    built the image, verified it, and then closed the branch instead of
                    merging it.
                </p>
                <p>
                    This is the short version of why, because the interesting part is not the
                    Dockerfile, it is the difference between a server that answers and a server
                    that can be installed.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">What the image did</h2>
                <p>
                    The image had three jobs and did all three. It installed the workspace with{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">uv sync --frozen --no-dev --package pyrpc-core --extra mcp</code>,
                    so nothing in the image is a dependency of a user application. It ran as a
                    non-root <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">app</code>{' '}
                    user. And it started <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc mcp</code>{' '}
                    on stdio, which is the only transport the local server has.
                </p>
                <p>
                    The point of an image here is that the server must answer with no project
                    mounted. That is a real constraint, since the server introspects a project
                    from the <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc.json</code>{' '}
                    it finds, and a broken container with a project baked in would hide it.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">How it was checked</h2>
                <p>
                    Build, then speak JSON-RPC to the stdin of the container, exactly as a client
                    would:
                </p>
                <pre className="bg-fd-muted/30 p-4 rounded-lg text-xs overflow-x-auto"><code>{`docker build -t pyrpc-mcp .

printf '%s\\n' \\
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"check","version":"0"}}}' \\
  '{"jsonrpc":"2.0","method":"notifications/initialized"}' \\
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \\
  | docker run --rm -i pyrpc-mcp`}</code></pre>
                <p>
                    The handshake answered. <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">tools/list</code>{' '}
                    returned <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">introspect_project</code>,{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">check_call</code> and{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">run_codegen</code>.
                    The container user was <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">app</code>,
                    and the image was 373 MB.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Why it was closed</h2>
                <p>
                    The listing was live before the image and stayed live without it. What a
                    directory checks is that the server answers, and this one answers from a clean
                    checkout because the only thing it needs is the package it was installed from.{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc mcp</code>{' '}
                    has no build step for a user: it is a console script in the workspace, and the
                    workspace is installed by <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">uv</code>.
                </p>
                <p>
                    A Dockerfile is not free after it is verified. It is a second, slower install
                    of the same package, rebuilt on every release, kept working on every Python and
                    adapter bump, and maintained by everyone who touches the workspace. For a
                    library repository that ships packages rather than a deployable application,
                    that is a lot of surface for an artifact that no contributor runs on a laptop.
                </p>
                <p>
                    The honest summary is that we built a real image, proved it works, and then
                    decided the repository should not pay for it forever. That is a fine outcome,
                    and it is the kind of decision that is much cheaper to make after the build has
                    already answered.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">The drift it left behind</h2>
                <p>
                    There is a postscript, because the surfaces map shipped later that same day
                    names <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">Dockerfile</code>{' '}
                    under the MCP distribution row. The file is closed and the row is still there,
                    so the map currently points at a build recipe that does not exist. No check
                    caught it, because the map is a review artifact and the script does not look
                    for every file a row mentions.
                </p>
                <p>
                    That is the map working exactly as designed and also being incomplete. The row
                    has to be removed, or the image has to be restored; the decision belongs to
                    the next person who touches the MCP distribution, not to a blog post. What the
                    file itself taught us is the part worth keeping: verifying a build is one
                    command, and verifying a listing is not the same thing.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">What is still listed</h2>
                <p>
                    Two MCP surfaces, both documented: the remote docs connector at{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">https://mcp.pyrpc.com/mcp</code>{' '}
                    over Streamable HTTP with no build at all, and the local server with three
                    tools over stdio. The distribution files are{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">server.json</code>,{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">mcp-listing.md</code> and{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">glama.json</code>.
                </p>
                <p>
                    If you are listing a local server somewhere that only builds repositories,
                    build the image, answer{' '}
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">tools/list</code>{' '}
                    by hand, and then decide whether the repository wants to own that build. The
                    commands above are the whole verification.
                </p>
            </section>
        </article>
    )
}
