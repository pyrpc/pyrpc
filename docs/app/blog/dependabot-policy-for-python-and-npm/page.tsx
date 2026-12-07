import Link from 'next/link'

export default function DependabotPolicyForPythonAndNpm() {
 return (
 <article className="max-w-3xl mx-auto px-6 py-20">
 <div className="mb-12">
 <Link href="/blog" className="text-[10px] font-mono uppercase tracking-[0.2em] text-fd-muted-foreground hover:text-fd-foreground transition-colors">
 &larr; Back to Blog
 </Link>
 <h1 className="text-2xl font-bold tracking-tight mt-6 mb-3">
 A Dependabot policy for a repo that ships Python and npm
 </h1>
 <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider text-fd-muted-foreground">
 <time>December 1, 2026 at 11:00am</time>
 <span>&middot;</span>
 <span>7 min read</span>
 </div>
 </div>

 <section className="prose dark:prose-invert max-w-none text-sm leading-relaxed space-y-5 text-fd-muted-foreground [&_strong]:text-fd-foreground">
 <p>
 pyRPC ships five PyPI packages, seven npm packages, a docs site, and a set of
 GitHub Actions that publish all of them. That is four dependency surfaces in
 one repository, and the default Dependabot configuration treats all four the
 same way: as many pull requests as there are outdated versions, as soon as
 each one is detected.
 </p>
 <p>
 The result is predictable. A Monday morning with eleven open dependency pull
 requests, three of which touch the same lockfile, one of which is a major
 version of a package that our own code imports directly. Review stops being
 about the change and starts being about triage.
 </p>
 <p>
 The policy that replaced it follows one idea: <strong>cadence should match
 the cost of being wrong</strong>, not the cost of being out of date. Here is
 what that means in practice.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Actions move daily, packages move weekly</h2>
 <p>
 A stale GitHub Action fails quietly. The workflow still runs, still reports
 green, and behaves differently than its source suggests, or it stops running
 when the runtime it targets is removed. There is no local test that catches
 this, because the action only exists on the runner. Actions therefore update
 daily, and the window between an action release and our adoption is short by
 design.
 </p>
 <p>
 Python and npm packages are the opposite. A new version of a library is
 usually optional, our tests run against it in the same repository, and the
 cost of waiting a week is close to zero. They update weekly, on Monday, so
 the queue is predictable and the review happens at a known time.
 </p>
 <p>
 The docs site is its own entry. It has a separate lockfile, a separate
 install, and no runtime relationship to the packages we publish, so it gets
 its own weekly schedule and a smaller open pull request limit. Sharing one
 entry with the workspace npm dependencies would mix two upgrade paths that
 fail for different reasons.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Group minor and patch updates</h2>
 <p>
 Grouping is the single largest reduction in noise. Every entry defines a
 group covering minor and patch updates, so ten small bumps arrive as one pull
 request and one CI run instead of ten of each:
 </p>
 <pre className="bg-fd-muted p-4 rounded-lg text-[10px] font-mono overflow-x-auto">
{`groups:
  python-minor-and-patch:
    update-types:
      - "minor"
      - "patch"`}
 </pre>
 <p>
 Majors stay ungrouped on purpose. A major bump is a review task with a
 migration attached to it, and burying one inside a group of twelve patch
 updates is how it gets merged without reading the changelog.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Cooldowns, not just delays</h2>
 <p>
 A weekly schedule decides when Dependabot looks. A cooldown decides which
 releases are eligible when it does:
 </p>
 <pre className="bg-fd-muted p-4 rounded-lg text-[10px] font-mono overflow-x-auto">
{`cooldown:
  default-days: 7
  semver-major-days: 21`}
 </pre>
 <p>
 A release has to exist for a week before we will consider it, and a major
 has to exist for three. The reasoning is not about stability in the abstract.
 The most common failure mode of an automated bump is not a broken API, it is
 a compromised or re-published release that is yanked within days. Waiting a
 week converts a class of incident into a non-event, and the cost is that we
 adopt good releases seven days late.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Rate limits as a budget</h2>
 <p>
 Each entry sets an open pull request limit: three for the workspace
 ecosystems and for Actions, two for the docs site. This is a review budget,
 not a technical limit. If a bad week produces thirty updates, we do not want
 thirty open pull requests competing with product work for attention. We want
 the three that matter now, and the rest queued behind them.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">Commit prefixes that survive squash merges</h2>
 <p>
 Pull request titles become squash commit subjects, so the commit convention
 for dependencies has to live in the Dependabot entry itself:
 </p>
 <pre className="bg-fd-muted p-4 rounded-lg text-[10px] font-mono overflow-x-auto">
{`# pip, npm, and docs entries
commit-message:
  prefix: "chore(deps)"

# github-actions entry
commit-message:
  prefix: "chore(ci)"`}
 </pre>
 <p>
 That keeps the log sortable: dependency churn is greppable, and a release
 note generator that reads conventional commits can separate runtime changes
 from tooling changes without parsing file paths. Every entry also carries a
 <code className="text-fd-muted-foreground bg-fd-muted/50 px-1.5 py-0.5 rounded text-xs">dependencies</code>
 label so the review queue can be filtered in one click.
 </p>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">What the policy deliberately does not do</h2>
 <ul className="text-fd-muted-foreground space-y-2">
 <li>
 <strong>Automate major upgrades.</strong> Grouping minors is a win.
 Auto-merging a major is how a package boundary changes without anyone
 deciding it should.
 </li>
 <li>
 <strong>Auto-merge anything.</strong> Every dependency change goes through
 the same test matrix as a feature, including the Windows and macOS legs,
 because the failure modes of a dependency bump are usually platform
 specific.
 </li>
 <li>
 <strong>Cover the examples as separate entries.</strong> The example clients
 are part of the npm workspace, so they move with it. A second entry for
 each of the twelve examples would multiply the noise this policy exists to
 remove.
 </li>
 </ul>

 <h2 className="text-lg font-bold tracking-tight text-fd-foreground mt-10">The whole configuration</h2>
 <p>
 The final file is four entries, roughly fifty lines. The comment at the top
 records why the split exists, so the next person tempted to make Actions
 weekly reads the reasoning before changing it:
 </p>
 <pre className="bg-fd-muted p-4 rounded-lg text-[10px] font-mono overflow-x-auto">
{`updates:
  - package-ecosystem: "pip"             # weekly, grouped, limit 3
  - package-ecosystem: "npm"             # workspace lockfile
  - package-ecosystem: "npm"             # /docs, limit 2
  - package-ecosystem: "github-actions"  # daily, grouped by pattern`}
 </pre>
 <p>
 If you maintain a repository with more than one ecosystem, the useful
 question is not how quickly you can adopt updates, it is which failure you
 are protecting against. Supply chain failures want a delay. Runtime
 availability wants speed. Splitting the schedule by that answer, instead of
 by package manager, is the whole policy.
 </p>
 </section>
 </article>
 )
}
