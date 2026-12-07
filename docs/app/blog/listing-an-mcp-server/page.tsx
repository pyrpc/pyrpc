import Link from 'next/link'

export default function ListingAnMcpServerPost() {
    return (
        <article className="max-w-3xl mx-auto px-6 py-20">
            <div className="mb-12">
                <Link href="/blog" className="text-[10px] font-mono uppercase tracking-[0.2em] text-fd-muted-foreground hover:text-fd-foreground transition-colors">
                    &larr; Back to Blog
                </Link>
                <h1 className="text-2xl font-bold tracking-tight mt-6 mb-3">
                    Listing an MCP server: the registry, the directories, and the backlink rule
                </h1>
                <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-fd-muted-foreground">
                    <time>December 2, 2026 at 9:00am</time>
                    <span>&middot;</span>
                    <span>9 min read</span>
                </div>
            </div>

            <section className="prose dark:prose-invert max-w-none text-sm leading-relaxed space-y-5 text-fd-muted-foreground [&_strong]:text-fd-foreground">
                <p>
                    pyRPC ships two MCP servers. One is local: <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc mcp</code> starts a
                    stdio server inside your project so an agent can introspect your backend, validate a call against the
                    live schema, and regenerate the TypeScript client. The other is remote:
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">https://mcp.pyrpc.com/mcp</code> serves the pyRPC
                    documentation over Streamable HTTP with no install and no authentication.
                </p>
                <p>
                    Both worked. Neither could be found. People do not discover MCP servers by browsing GitHub, they
                    discover them in directories, and increasingly they ask an agent to find one. A working server that
                    is not listed is invisible, so the release work after v0.14.0 was distribution: the official MCP
                    Registry, a Glama connector and a Glama server listing, the README backlink, and entries in two
                    awesome lists. This is what that work actually looks like, including the parts nobody documents.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Registry and directory are different things</h2>
                <p>
                    A <strong>registry</strong> is the canonical machine-readable record. The official one lives at
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">registry.modelcontextprotocol.io</code>, stores a
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">server.json</code>, and serves it over an API so
                    clients and aggregators can read it. It does not rank anything. A <strong>directory</strong> is a
                    human-facing site that crawls repositories, builds servers, scores tool descriptions, and links them.
                    Glama is the directory that matters here, because both awesome lists require its badges.
                </p>
                <p>
                    You need both, and the order matters: publish the registry manifest first. Glama reads the registry
                    and creates a connector listing for a hosted endpoint as a side effect. One publish, two listings.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Connector versus server listing</h2>
                <p>
                    Glama keeps two kinds of listing, and mixing them up sends you to the wrong form. A
                    <strong> connector</strong> is a hosted URL. It has a two-level path built from the registry name
                    (<code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">com.pyrpc.mcp/py-rpc-docs</code>) and its badge sits under
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">/mcp/connectors/</code>. A
                    <strong> server</strong> is a repository you install and run. Its path is the GitHub owner and repo
                    (<code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc/pyrpc</code>), its badge sits under
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">/mcp/servers/</code>, and it comes from a manual
                    submission through <strong>Add Server</strong>, choosing <strong>Runs from source</strong>.
                </p>
                <p>
                    Two consequences that cost time. Approval is not indexing: the email approving the submission queues
                    the checks, and the listing goes live separately. And a badge URL returns HTTP 200 before a listing
                    exists, so a status code proves nothing. Read the title inside the SVG:
                </p>
                <pre className="bg-fd-muted/30 p-4 rounded-lg text-xs overflow-x-auto"><code>{`curl -s https://glama.ai/mcp/servers/pyrpc/pyrpc/badges/score.svg \\
  | grep -o '<title>[^<]*</title>'`}</code></pre>
                <p>
                    Before listing it says the server is not listed; after listing it says <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyRPC on Glama</code>.
                    That single check settled every claim in this post. There is also no write API to automate this
                    away: Glama&rsquo;s directory API is read-only plus usage telemetry, and the submission form needs a
                    signed-in GitHub session, which means a human clicks it.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Proving a namespace you own</h2>
                <p>
                    The registry hands out names in namespaces, and <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">com.pyrpc</code> belongs to
                    whoever can prove control of <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc.com</code>. Signing in with
                    a personal GitHub account is not enough when the repository belongs to an organization, so the
                    registry uses a DNS proof: generate an Ed25519 key pair, publish its base64 public key in a TXT
                    record at the domain apex, and sign the publish with the private key.
                </p>
                <pre className="bg-fd-muted/30 p-4 rounded-lg text-xs overflow-x-auto"><code>{`# one time: key pair, kept out of the repository, mode 600
openssl genpkey -algorithm Ed25519 -out key.pem

# the TXT record value: v=MCPv1; k=ed25519; p=<base64 public key>
openssl pkey -in key.pem -pubout -outform DER | tail -c 32 | base64

# authenticate, validate, publish
mcp-publisher login dns --domain pyrpc.com --private-key <hex key>
mcp-publisher validate
mcp-publisher publish`}</code></pre>
                <p>
                    A published version is immutable, so every later release bumps <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">version</code> in
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">server.json</code> and publishes again. One trap: a stale cached TXT
                    answer makes <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">login</code> fail with no useful message, so check the
                    record from two public resolvers before debugging anything else.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Claiming an organization listing</h2>
                <p>
                    Signing in to Glama and clicking <strong>Claim</strong> works for a repository under a personal
                    account. For an organization the claim goes through a file at the repository root,
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">glama.json</code>:
                </p>
                <pre className="bg-fd-muted/30 p-4 rounded-lg text-xs overflow-x-auto"><code>{`{
  "$schema": "glama.ai/mcp/schemas/server.json",
  "maintainers": ["Atnatewoss"]
}`}</code></pre>
                <p>
                    Keep it minimal. The schema has exactly one required property, <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">maintainers</code>, and
                    tool definitions come from introspection rather than this file. The username casing has to match
                    GitHub exactly, and merging the file is only half the step: run the claim flow again afterwards so
                    Glama re-reads it. What that unlocks is editing the listing name and description, setting the Docker
                    image, usage reports, and review notifications.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Backlinks before list entries</h2>
                <p>
                    The two awesome lists are not neutral places to paste a line. The remote list only accepts servers
                    reachable at a hosted URL, and it only merges a pull request when the author&rsquo;s <em>website</em> links
                    the Glama connector. A README does not count there, so the link went on the
                    <Link href="/docs/ai-resources/mcp" className="underline underline-offset-4 hover:text-fd-foreground">MCP page of the pyRPC docs</Link>.
                    The local list requires the Glama score badge plus a backlink from the project README, which is why
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">README.md</code> gained an <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">## MCP server</code> section now
                    linked from the list entry as <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">#mcp-server</code>.
                </p>
                <p>
                    The ordering is the part that is easy to get wrong, and it is not alphabetical. Backlink changes
                    merge <em>first</em>, because the lists verify the backlink before a human merges the entry. Open the
                    list pull request first and it waits, or gets closed. Once the README PR merged, the list PR body was
                    edited to cite the merged commit and the anchor. Editing a PR description re-runs its checks, which
                    is a clean way to re-trigger a bot without pushing a commit.
                </p>
                <p>
                    Both lists use a fixed three-line entry: a link to the repository, then the Glama badge, then marker
                    emojis and a sentence. Their CI labels the PR rather than blocking it:
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">has-glama</code>,
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">has-emoji</code>,
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">valid-name</code> mean the automated part
                    passed and a human still verifies the backlink. Three rules the checks enforce: the primary link
                    must be a <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">github.com</code> URL, the name must be the full
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">owner/repo</code> string, and at least one permitted marker
                    emoji must be present. Read the bot comment instead of guessing when a label is unexpected.
                </p>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">The checklist, in the order that works</h2>
                <ul className="list-disc pl-5 space-y-2">
                    <li><strong>Test the server first.</strong> Run MCP Inspector against the stdio command and the HTTPS URL, and make every tool description state what it does, what it returns and when to use it. That text is what Glama scores.</li>
                    <li><strong>Write <code>server.json</code> and prove the namespace.</strong> GitHub login for a personal account, DNS for an organization or a domain. Validate, publish, verify through the registry API.</li>
                    <li><strong>Submit the Glama server listing.</strong> Add Server, Runs from source, name, one-sentence description, repository URL. Wait for approval, then wait again for indexing.</li>
                    <li><strong>Add <code>glama.json</code> if the repo is an organization.</strong> Minimal maintainers list, merged, then claim again.</li>
                    <li><strong>Land the backlinks.</strong> Website page for the connector, README badge for the server. Merge before the list entries.</li>
                    <li><strong>Open the list PRs from upstream main.</strong> One line each, in the right category, alphabetically by <code>owner/repo</code>, with the listing URL in the description.</li>
                </ul>

                <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">What is live today</h2>
                <p>
                    The registry entry <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">com.pyrpc/pyrpc-docs</code> 0.14.0 points at
                    the remote docs endpoint. Glama lists the connector as healthy with two read-only tools and a TDQS
                    grade of 3.9 out of 5, and the server listing now resolves under
                    <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">glama.ai/mcp/servers/pyrpc/pyrpc</code> with the score badge in the
                    README. The claim file merged with the backlink section. Both awesome list entries are open and
                    mergeable, waiting on human review, which is the honest state of any directory work: the technical
                    part is a checklist, and the last step is somebody else&rsquo;s queue.
                </p>
                <p>
                    The reusable lesson is that distribution is a sequence, not a marketing task. Registry first, because
                    it is the machine-readable source of truth and directories read it. Listing second, because a
                    directory is where people and agents look. Backlinks third, because the lists verify them. Entries
                    last, because every earlier step is a prerequisite. Run it out of order and you get a mergeable pull
                    request that sits for a week.
                </p>
            </section>
        </article>
    )
}
