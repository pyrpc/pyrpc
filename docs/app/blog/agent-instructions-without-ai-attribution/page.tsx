import Link from 'next/link'

export default function AgentInstructionsNoAttribution() {
 return (
 <article className="max-w-3xl mx-auto px-6 py-20">
 <div className="mb-12">
 <Link href="/blog" className="text-[10px] font-mono uppercase tracking-[0.2em] text-fd-muted-foreground hover:text-fd-foreground transition-colors">
 &larr; Back to Blog
 </Link>
 <h1 className="text-2xl font-bold tracking-tight mt-6 mb-3">
 Agent instructions that keep AI out of your git history
 </h1>
 <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-fd-muted-foreground">
 <time>December 1, 2026 at 9:00am</time>
 <span>&middot;</span>
 <span>6 min read</span>
 </div>
 </div>

 <section className="prose dark:prose-invert max-w-none text-sm leading-relaxed space-y-5 text-fd-muted-foreground [&_strong]:text-fd-foreground">
 <p>
 Most agent policy documents are about what an agent may do:
 which files it can touch, which commands it can run, whether it may
 push. This post is about something smaller and more permanent:
 what an agent may leave behind.
 </p>
 <p>
 pyRPC now forbids AI attribution anywhere in Git history or GitHub text.
 Commits carry the human author only. There are no
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">Co-Authored-By</code>
 agent trailers, no
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">Generated with</code>
 footers, and no tool bylines in pull request bodies or squash messages.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">The problem with attribution trailers</h2>
 <p>
 A trailer looks harmless in a single commit. The problems appear at the
 scale of a repository that will outlive the tool that wrote it:
 </p>
 <ul className="text-fd-muted-foreground space-y-2">
 <li>
 <strong>It is permanent.</strong> A commit message cannot be edited after
 merge. A byline for a tool that was renamed, abandoned, or made
 embarrassing two years later stays in the log forever.
 </li>
 <li>
 <strong>It is misleading.</strong> The trailer suggests a second author
 with standing in the project. In practice the human who ran the tool,
 read the diff, and merged it is the author. A tool does not review.
 </li>
 <li>
 <strong>It is noise in the place where signal is expensive.</strong>
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">git log</code>
 is how people reconstruct why a change happened. A four-line footer on
 every commit pushes the actual explanation off the first screen.
 </li>
 <li>
 <strong>Squash merges copy it everywhere.</strong> The pull request title
 becomes the commit subject, so a footer added while drafting a PR ends up
 in the permanent history of the default branch, not just in the branch
 that gets deleted.
 </li>
 </ul>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Where the rule lives</h2>
 <p>
 The rule is in two places, and they are deliberately different in kind.
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">.agents/AGENTS.md</code>
 holds the hard constraint, next to the other things that are true for
 almost every task in this repository:
 </p>
 <pre className="bg-fd-muted p-4 rounded-lg text-[10px] font-mono overflow-x-auto">
{`- No AI attribution anywhere in Git history or GitHub text. Commits carry the
  human author only: no Co-Authored-By agent trailers, no Generated with
  footers, no tool bylines. The same holds for PR bodies and squash messages.`}
 </pre>
 <p>
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">.agents/skills/writing-commit-messages/SKILL.md</code>
 holds the procedure: the shape of a subject line, the body conventions, and
 the same prohibition restated where a commit message is actually drafted.
 A constraint an agent reads once at session start is weaker than an
 instruction it reads while writing the thing it applies to.
 </p>
 <p>
 The two files serve different moments. The constraint tells an agent what
 the repository believes. The skill tells it what to type.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Why this belongs in the repository</h2>
 <p>
 Attribution policy is not a personal preference that survives in chat. Chat
 context is per session. Repository instructions are per repository: every
 future agent session, every contributor using the same tooling, and every
 reviewer reading the diff inherits the same rule without being told.
 </p>
 <p>
 There is a second, subtler reason. An agent instruction file is the cheapest
 place to encode a decision that humans would otherwise re-litigate. Without
 it, the default behavior of most tooling is to add a footer, and the default
 is what ships unless someone notices. Writing the rule down inverts the
 default: silence is now the expected output, and a footer has to be
 defended.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Removing it from history that had not merged yet</h2>
 <p>
 The rule arrived after a branch already had fifteen commits carrying
 attribution. The branch was still open, so the fix was local: rewrite the
 messages, verify the result, and force-push the branch before merge. The
 verification is a single command, and it is the one we run now:
 </p>
 <pre className="bg-fd-muted p-4 rounded-lg text-[10px] font-mono overflow-x-auto">
{`git log origin/main..HEAD --format=%B | grep -iE "co-authored|generated with"`}
 </pre>
 <p>
 No output means the range is clean. Running it against a range rather than
 the whole repository keeps it honest about published history: commits
 already on the default branch are not rewritten, because rewriting shared
 history to remove a footer costs more than the footer did.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">What the rule does not do</h2>
 <p>
 It does not hide that a tool was used, and it is not a claim about who
 deserves credit. Tool use is visible in pull request descriptions when it
 matters, and the human who reviewed the change is the one accountable for
 it. The rule is narrower: history should contain the information a future
 reader needs, written in the form that survives copying, quoting, and
 decades of rebases.
 </p>
 <p>
 It also is not enforced by a bot. There is no commit-message linter in CI
 for this, because the set of phrases to block is unknowable and the
 false-positive cost is high. It is enforced the same way most repository
 conventions are: it is written down where the work happens, and review
 catches what the instructions miss.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">The general shape</h2>
 <p>
 If you maintain a project that accepts agent contributions, the useful
 split is the same one used here. Put the invariant in the file every agent
 loads first. Put the mechanics in the skill that covers the moment of
 writing. Then verify the invariant with a command that anyone can run,
 so the answer to
 <em>is our history clean</em> takes one line instead of an argument.
 </p>
 </section>
 </article>
 )
}
