"use client";

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Check, Copy, Eye, Pause, Play, X } from 'lucide-react';
import { cn } from '@/lib/cn';

/* Syntax tokens, theme aware like the rest of the site:
   light mode draws near-ink monochrome with a green accent,
   dark mode keeps the Vesper palette on the near-black surface. */
const CODE = 'text-neutral-700 dark:text-[#dcdcdc]';
const PUNCT = 'text-neutral-400 dark:text-[#7a7a7a]';
const KW = 'font-medium text-neutral-900 dark:text-[#e8e8e8]';
const FN = 'text-neutral-600 dark:text-[#c9c9c9]';
const STR = 'text-emerald-700 dark:text-[#97c983]';
const TYPE = 'italic text-neutral-500 dark:text-[#a3a3a3]';
const DIM = 'text-neutral-400 dark:text-[#6b6b6b]';

const CLOSE_CALL = '})';
const CLOSE_CALL_COMMA = '}),';

const AGENT_PROMPT = `Set up pyRPC in my project for end-to-end type safety between my Python backend and my TypeScript frontend (pyrpc-core on the server, @pyrpc/client on the client).

1. Install pyrpc-core. Use uv if the project already uses it, otherwise pip. If FastAPI, Flask, or Django is already configured, mount the RPC router into my existing app instead of creating a new one.

2. Create main.py. Define request and response models with @model and expose them as procedures with @rpc.query and @rpc.mutation.

3. Run pyrpc dev. It starts the dev server and regenerates the typed client on every save. First run walks through a short setup wizard; pass --yes to skip it.

4. Install @pyrpc/client plus the adapter for my frontend framework:
   - React: @pyrpc/react
   - Next.js: @pyrpc/next
   - Vue: @pyrpc/vue
   - Svelte: @pyrpc/svelte

5. Create lib/pyrpc.ts. Call createClient<Types>() with httpBatchLink({ url: "http://localhost:8000/rpc" }).

6. Replace hand-written fetch calls with typed api.<procedure> calls.`;

const MCP_COMMAND = 'npx @pyrpc/mcp mcp';

function BeforeCode() {
  return (
    <>
      <div>
        <span className={KW}>const</span> <span className={CODE}>res</span> <span className={PUNCT}>=</span>{' '}
        <span className={KW}>await</span> <span className={FN}>fetch</span>
        <span className={PUNCT}>(</span><span className={STR}>&quot;/rpc&quot;</span><span className={PUNCT}>, {'{'}</span>
      </div>
      <div className="pl-4">
        <span className={CODE}>method</span><span className={PUNCT}>:</span> <span className={STR}>&quot;POST&quot;</span><span className={PUNCT}>,</span>
      </div>
      <div className="pl-4">
        <span className={CODE}>body</span><span className={PUNCT}>:</span> <span className={FN}>JSON.stringify</span>
        <span className={PUNCT}>({'{ '}</span><span className={CODE}>id</span><span className={PUNCT}>:</span> <span className={TYPE}>1</span>
        {' '}<span className={PUNCT}>{CLOSE_CALL_COMMA}</span>
      </div>
      <div><span className={PUNCT}>{CLOSE_CALL}</span></div>
      <div>&nbsp;</div>
      <div>
        <span className={KW}>const</span> <span className={CODE}>data</span> <span className={PUNCT}>=</span>{' '}
        <span className={KW}>await</span> <span className={CODE}>res</span>
        <span className={PUNCT}>.</span><span className={FN}>json</span><span className={PUNCT}>()</span>
      </div>
      <div>
        <span className={KW}>const</span> <span className={CODE}>user</span> <span className={PUNCT}>=</span>{' '}
        <span className={CODE}>data</span> <span className={KW}>as</span>{' '}
        <span className="rounded-sm bg-red-500/10 px-1 text-red-600 dark:text-red-400">any</span>
      </div>
      <div>
        <span className={CODE}>user</span><span className={PUNCT}>.</span><span className={CODE}>name</span>{' '}
        <span className={DIM}>{'// any'}</span>
      </div>
    </>
  );
}

function AfterCode() {
  return (
    <>
      <div>
        <span className={KW}>const</span> <span className={CODE}>user</span> <span className={PUNCT}>=</span>{' '}
        <span className={KW}>await</span> <span className={CODE}>api</span><span className={PUNCT}>.</span>
        <span className={FN}>get_user</span><span className={PUNCT}>(</span><span className={TYPE}>1</span><span className={PUNCT}>)</span>
      </div>
      <div>&nbsp;</div>
      <div>
        <span className={DIM}>{'// user: User'}</span>
      </div>
      <div>
        <span className={CODE}>user</span><span className={PUNCT}>.</span><span className={CODE}>name</span>{' '}
        <span className="text-emerald-700 dark:text-[#97c983]">{'// string'}</span>
      </div>
    </>
  );
}

function CodePane({ lineCount, children }: { lineCount: number; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 text-[12.5px] leading-[22px]">
      <div
        aria-hidden
        className="select-none border-r border-foreground/[0.06] px-3 py-4 text-right font-mono text-[11px] text-neutral-300 dark:text-[#3f3f3f]"
      >
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      <pre className="min-w-0 flex-1 overflow-x-auto px-3 py-4 font-mono">{children}</pre>
    </div>
  );
}

function AgentCopyButton({ text, withText }: { text: string; withText?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      aria-label="Copy"
      className={cn(
        "shrink-0 cursor-pointer transition-colors",
        withText
          ? "flex items-center gap-1.5 text-[11px] text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-300"
          : "p-1 text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-300"
      )}
    >
      {copied ? <Check className={cn("h-3 w-3", !withText && "text-[#5a8a4a] dark:text-[#97c983]")} /> : <Copy className="h-3 w-3" />}
      {withText && <span>{copied ? "Copied" : "Copy prompt"}</span>}
    </button>
  );
}

function PromptModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  // Portal to body so the dialog escapes <main>'s stacking context and
  // layers above the fixed site header like every other overlay.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full agent prompt"
      className="fixed inset-0 z-[300] flex items-center justify-center p-4 sm:p-6"
    >
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/50 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-2xl rounded-md border border-foreground/[0.08] bg-neutral-50 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.15)] dark:border-white/[0.06] dark:bg-[#0a0a0a] dark:shadow-[0_24px_80px_-24px_rgba(0,0,0,0.5)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 py-3 pl-5 pr-3 dark:border-white/[0.08]">
          <h3 className="text-sm font-medium tracking-tight text-neutral-900 dark:text-white">
            Agent prompt
          </h3>
          <button
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer p-1.5 text-neutral-400 transition-colors hover:text-neutral-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body, thin scrollbar */}
        <div className="thin-scrollbar max-h-[60vh] overflow-y-auto px-5 py-4">
          <pre className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-neutral-700 dark:text-white/70">
            {AGENT_PROMPT}
          </pre>
        </div>

        {/* Footer, copy below the line */}
        <div className="flex items-center justify-end border-t border-neutral-200 px-5 py-3 dark:border-white/[0.08]">
          <button
            onClick={() => {
              navigator.clipboard.writeText(AGENT_PROMPT);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium tracking-tight text-neutral-700 transition-colors hover:bg-neutral-100 active:scale-[0.98] dark:border-white/[0.14] dark:text-white/80 dark:hover:bg-white/[0.06]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#5a8a4a] dark:text-[#97c983]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy prompt
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

const AGENT_TABS = [
  { label: 'CLI', command: 'uv add pyrpc-core' },
  { label: 'Prompt', command: undefined, content: AGENT_PROMPT },
  { label: 'MCP', command: MCP_COMMAND },
];

export default function HeroSection() {
  const [agentTab, setAgentTab] = useState(0);
  const [promptOpen, setPromptOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const sync = () => setPlaying(!video.paused);
    sync();
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    return () => {
      video.removeEventListener('play', sync);
      video.removeEventListener('pause', sync);
    };
  }, []);

  const activeAgent = AGENT_TABS[agentTab];

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
    } else {
      video.pause();
    }
  };

  return (
    <section className="w-full px-6 pb-14 pt-28 md:pt-32">
      <div className="mx-auto w-full max-w-[1200px]">
        {/* Editorial copy, actions, agent entry point */}
        <div className="min-w-0 max-w-[590px]">
          <h1 className="text-balance text-4xl font-semibold tracking-tight leading-[1.12] text-neutral-900 dark:text-white">
            The type-safe bridge between Python and TypeScript.
          </h1>
          <p className="mt-5 max-w-[46ch] text-sm leading-relaxed text-neutral-600 dark:text-white/60">
            Define your API once in Python. Consume it in TypeScript with end-to-end type safety. No schema
            drift. No hand-written clients.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/docs/get-started/installation"
              className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-md bg-neutral-900 px-6 py-2 text-sm font-medium tracking-tight text-white transition-all hover:bg-neutral-700 active:scale-[0.98] dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              Get Started
            </Link>
            <Link
              href="/demo"
              className="group relative inline-flex cursor-pointer items-center justify-center px-6 py-2.5 font-mono text-[11px] tracking-wide text-neutral-600 transition-colors hover:text-neutral-900 active:scale-[0.98] dark:text-white/60 dark:hover:text-white"
            >
              <span aria-hidden className="absolute left-0 top-0 h-2 w-2 border-l border-t border-neutral-300 transition-colors group-hover:border-neutral-400 dark:border-white/20 dark:group-hover:border-white/40" />
              <span aria-hidden className="absolute right-0 top-0 h-2 w-2 border-r border-t border-neutral-300 transition-colors group-hover:border-neutral-400 dark:border-white/20 dark:group-hover:border-white/40" />
              <span aria-hidden className="absolute bottom-0 left-0 h-2 w-2 border-b border-l border-neutral-300 transition-colors group-hover:border-neutral-400 dark:border-white/20 dark:group-hover:border-white/40" />
              <span aria-hidden className="absolute bottom-0 right-0 h-2 w-2 border-b border-r border-neutral-300 transition-colors group-hover:border-neutral-400 dark:border-white/20 dark:group-hover:border-white/40" />
              See it in action
            </Link>
          </div>

          {/* CLI / Prompt / MCP, the same tabbed code block as the docs */}
          <div className="mt-10 border border-foreground/[0.1]">
            <div className="flex items-center border-b border-foreground/[0.1]">
              {AGENT_TABS.map((t, i) => (
                <button
                  key={t.label}
                  onClick={() => setAgentTab(i)}
                  className={cn(
                    'relative cursor-pointer px-3.5 py-2 font-mono text-[11px] transition-colors duration-150',
                    agentTab === i
                      ? 'text-neutral-800 dark:text-neutral-200'
                      : 'text-neutral-400 hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-400',
                  )}
                >
                  {t.label}
                  {agentTab === i && (
                    <div className="absolute bottom-0 left-3.5 right-3.5 h-[1.5px] bg-neutral-600 dark:bg-neutral-400" />
                  )}
                </button>
              ))}
            </div>
            {activeAgent.content ? (
              <div className="px-4 py-3">
                <p className="truncate text-[12.5px] leading-relaxed text-neutral-700 dark:text-neutral-200">
                  {activeAgent.content.split('\n\n')[0]}
                </p>
                <div className="mt-2 flex items-center justify-between border-t border-foreground/[0.04] pt-2">
                  <button
                    onClick={() => setPromptOpen(true)}
                    className="flex cursor-pointer items-center gap-1.5 text-[11px] text-neutral-400 transition-colors hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-300"
                  >
                    <Eye className="h-3 w-3" />
                    View full prompt
                  </button>
                  <AgentCopyButton text={activeAgent.content} withText />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 px-4 py-3">
                <code className="truncate font-mono text-[12.5px]">
                  <span className="text-[#5a8a4a] dark:text-[#97c983]">{activeAgent.command!.split(' ')[0]}</span>{' '}
                  <span className="text-neutral-700 dark:text-neutral-300">
                    {activeAgent.command!.split(' ').slice(1).join(' ')}
                  </span>
                </code>
                <AgentCopyButton text={activeAgent.command!} />
              </div>
            )}
          </div>

          <PromptModal open={promptOpen} onClose={() => setPromptOpen(false)} />
        </div>
      </div>

      {/* Compare the untyped fetch path with the generated typed client. */}
      <section aria-label="Before and after pyRPC" className="mx-auto mt-14 w-full max-w-[1200px]">
        <div className="mb-3 border-b border-foreground/[0.1] pb-2 font-mono text-[10px] uppercase tracking-wider text-foreground/55">
          Before / after
        </div>
        <div className="grid min-w-0 grid-cols-1 border border-foreground/[0.1] sm:grid-cols-2">
          <div className="min-w-0 border-b border-foreground/[0.1] bg-background sm:border-b-0 sm:border-r">
            <div className="border-b border-foreground/[0.08] px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-foreground/60">
              Without pyRPC
            </div>
            <CodePane lineCount={8}>
              <BeforeCode />
            </CodePane>
          </div>
          <div className="min-w-0 bg-foreground/[0.025]">
            <div className="border-b border-foreground/[0.08] px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-foreground/60">
              With pyRPC
            </div>
            <CodePane lineCount={4}>
              <AfterCode />
            </CodePane>
          </div>
        </div>
      </section>

      {/* The product, moving, at full width */}
      <figure className="mx-auto mt-14 w-full max-w-[1200px]">
        <div className="flex items-center justify-between border border-foreground/[0.1] border-b-0 px-4 py-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Rename a procedure
          </span>
          <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            <button
              type="button"
              onClick={togglePlayback}
              className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-neutral-900 dark:hover:text-white"
              aria-label={playing ? 'Pause the demo' : 'Play the demo'}
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {playing ? 'Pause' : 'Play'}
            </button>
          </div>
        </div>
        <video
          ref={videoRef}
          className="block w-full border border-foreground/[0.1] bg-neutral-50 dark:bg-[#050505]"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="Renaming a Python procedure from get_user to fetch_user in the pyRPC playground, after which the TypeScript call site reports TS2339."
        >
          <source src="/demo/pyrpc_demo_rename.mp4" type="video/mp4" />
        </video>
      </figure>
    </section>
  );
}
