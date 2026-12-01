import Link from 'next/link'

export default function PyrpcCheckContractDrift() {
 return (
 <article className="max-w-3xl mx-auto px-6 py-20">
 <div className="mb-12">
 <Link href="/blog" className="text-[10px] font-mono uppercase tracking-[0.2em] text-fd-muted-foreground hover:text-fd-foreground transition-colors">
 &larr; Back to Blog
 </Link>
 <h1 className="text-2xl font-bold tracking-tight mt-6 mb-3">
 pyrpc check: making the type-sync promise visible in CI
 </h1>
 <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-fd-muted-foreground">
 <time>December 1, 2026 at 2:00pm</time>
 <span>&middot;</span>
 <span>8 min read</span>
 </div>
 </div>

 <section className="prose dark:prose-invert max-w-none text-sm leading-relaxed space-y-5 text-fd-muted-foreground [&_strong]:text-fd-foreground">
 <p>
 pyRPC has one promise that is hard to see: the types stay in sync. When it
 holds, the developer never notices, because autocomplete simply works. When
 it breaks, nothing announces it either. A renamed procedure leaves a
 committed <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">__pyrpc.ts</code>
 behind, the client keeps calling a name that no longer exists, and the first
 signal is a blank page or a 500 in production.
 </p>
 <p>
 The promise only existed while someone was running
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc dev</code>
 in their editor. <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc check</code>
 moves it into the place teams already share: the pull request.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">What it actually does</h2>
 <p>
 The command is five steps, and the first two are the whole gate:
 </p>
 <ol className="text-fd-muted-foreground space-y-2">
 <li>
 Import the configured types module, exactly like
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc dev</code>
 does, and read the registry.
 </li>
 <li>
 Generate TypeScript from it in memory and compare the result with each
 client&apos;s committed
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">__pyrpc.ts</code>.
 </li>
 <li>
 If they match, stop. Exit 0.
 </li>
 <li>
 If they differ, write the regenerated file so TypeScript resolves
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">@pyrpc/types</code>
 to the new contract, and run the client&apos;s own compiler with
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">--noEmit</code>.
 </li>
 <li>
 Restore the committed file byte for byte, then report.
 </li>
 </ol>
 <p>
 The report answers the two questions a reviewer has: which procedures
 changed, and where does the client break because of it.
 </p>
 <pre className="bg-fd-muted p-4 rounded-lg text-[10px] font-mono overflow-x-auto">
{`✗ web/__pyrpc.ts is out of date
  removed: get_user
  added: fetch_user

  2 call sites break against the new types
    web/page.tsx:3:25
      export const user = api.get_user(1)
      TS2339 Property 'get_user' does not exist on type 'Types'.
    web/sidebar.tsx:4:14
      return api.get_user(id)
      TS2339 Property 'get_user' does not exist on type 'Types'.

  → Run \`pyrpc dev\` to regenerate the types, then fix the call sites above.`}
 </pre>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Three decisions worth explaining</h2>
 <p>
 <strong>It type-checks only when the file is stale.</strong> A run against
 current types does no TypeScript work at all, so the fast path needs no Node
 toolchain, no installed dependencies, and no compiler. The check is answering
 one question, and it only needs the expensive half when the answer is
 already no.
 </p>
 <p>
 <strong>It always prints the diff.</strong> The first version of the command
 printed the toolchain error and skipped the procedure list when TypeScript
 was unavailable. That was wrong: the list of changed procedures is the part
 that needs no compiler at all, and hiding it behind a missing
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">npm install</code>
 would make the weakest environments the least informed ones. The diff prints
 first now, and the toolchain problem prints after it as its own line.
 </p>
 <p>
 <strong>It does not add a dependency.</strong> There is no bundled compiler.
 The command looks for
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">node_modules/typescript/lib/tsc.js</code>
 in the client root and then in each parent, which is how npm workspaces hoist
 it, and runs it with the Node that the project already uses. Nothing to pin,
 nothing to version separately, and the compiler is the same one the
 client&apos;s own build uses.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">It found two real bugs on the first day</h2>
 <p>
 The value of a gate is measured by what it catches, and this one caught two
 problems before it ever ran in someone else&apos;s repository.
 </p>
 <p>
 <strong>Codegen dropped procedure kinds.</strong>
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc dev</code>
 generates types from the registry, which knows whether a procedure is a
 query or a mutation. <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc codegen</code>
 generates types from an extracted schema dictionary, and that dictionary
 never carried the kind. Every mutation came out as a query:
 </p>
 <pre className="bg-fd-muted p-4 rounded-lg text-[10px] font-mono overflow-x-auto">
{`create_item: ((name: string) => Promise<any>) & {
  readonly _pyrpcKind: "query";   // should be "mutation"
};`}
 </pre>
 <p>
 That is a correctness bug with real consequences: framework adapters read
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">procedureKinds</code>
 at runtime to decide how to call a procedure, so a mutation generated by
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc codegen</code>
 was described as a query to the client. It also meant the two writing paths
 could never agree, so a file generated by one was permanently stale to the
 other. A committed example made this visible in seconds, because the check
 compared the output of both paths and got a diff on every run.
 </p>
 <p>
 <strong>Windows lost its slashes.</strong> Reporting a call site means making
 the compiler path relative to the project. On Windows,
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">os.path.relpath</code>
 raises when the two paths are on different drives, which is exactly what
 happens when a client lives outside the project directory. The fallback path
 printed the un-normalized absolute path, so the report contained backslashes
 while every other path pyRPC prints uses forward slashes. The fix is three
 lines and a test, but it was found by the Windows leg of CI, not by reading
 the code.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">The reusable action</h2>
 <p>
 A gate nobody wires up is a library. The repository ships a composite action
 at
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">.github/actions/pyrpc-check</code>
 that installs the project with uv, runs the check, captures the report to a
 file, and keeps exactly one comment on the pull request:
 </p>
 <pre className="bg-fd-muted p-4 rounded-lg text-[10px] font-mono overflow-x-auto">
{`permissions:
  contents: read
  pull-requests: write

steps:
  - uses: actions/checkout@v7
  - uses: pyrpc/pyrpc/.github/actions/pyrpc-check@v0
    with:
      working-directory: .`}
 </pre>
 <p>
 The comment is found by an HTML marker and updated in place, so twenty pushes
 produce one comment instead of twenty. Fork pull requests are checked but
 never commented, because their token is read-only; the check still fails the
 job, which is the part that matters. The report never reaches a shell
 variable or a workflow expression, because the action writes it to a file and
 reads that file in the comment step.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">pyRPC runs it on itself</h2>
 <p>
 The example under
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">examples/fastapi-nextjs</code>
 now commits both its <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc.json</code>
 and its generated
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">__pyrpc.ts</code>,
 and CI walks every directory that has a config:
 </p>
 <pre className="bg-fd-muted p-4 rounded-lg text-[10px] font-mono overflow-x-auto">
{`while IFS= read -r config; do
  directory="$(dirname "$config")"
  (cd "$directory" && uv run pyrpc check)
done < <(find examples -name pyrpc.json)`}
 </pre>
 <p>
 That job installs no Node toolchain. If someone edits the example&apos;s
 Python without regenerating, the gate fails and names the exact procedures
 that changed, which is all that is needed to fix it locally. Adding another
 example to the gate means adding a
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">pyrpc.json</code>,
 nothing more.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">What it is not</h2>
 <p>
 It is not a replacement for your application&apos;s type check. It answers a
 narrower question: did the Python contract change land everywhere it needed
 to? A project that regenerates types correctly but breaks a call site in the
 same commit will pass this gate and fail its own build, which is the right
 division of labor.
 </p>
 <p>
 The narrow question is the one without an owner in most Python projects. A
 schema-first system fails loudly when the contract and the client disagree,
 because the schema is the source of truth and the build is generated from it.
 A Python-first system has no such moment: the source of truth is ordinary
 code, and the generated file is committed, so disagreement looks like a
 stale diff nobody opened. Naming that failure mode, and failing the build
 with the exact call sites, is the entire feature.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Try it</h2>
 <pre className="bg-fd-muted p-4 rounded-lg text-[10px] font-mono overflow-x-auto">
{`# in the directory with pyrpc.json
pyrpc check

# add it to CI
# uses: pyrpc/pyrpc/.github/actions/pyrpc-check@v0`}
 </pre>
 <p>
 Exit 0 prints the procedures and clients it compared. Exit 1 prints what
 changed, where it breaks, and the one command that fixes it.
 </p>
 </section>
 </article>
 )
}
