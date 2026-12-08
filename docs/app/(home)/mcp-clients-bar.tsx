"use client";

/* Icons are committed under public/ so the marquee does not hit third-party
   CDNs on every page load. The list renders them behind a monochrome filter,
   so the source fill colour is irrelevant. */
const MCP_CLIENTS = [
  { name: "Claude", icon: "/logos/mcp-clients/anthropic.svg" },
  { name: "Cursor", icon: "/logos/mcp-clients/cursor.svg" },
  { name: "VS Code", icon: "/logos/mcp-clients/vscode.svg" },
  { name: "Windsurf", icon: "/logos/mcp-clients/windsurf.svg" },
  { name: "Cline", icon: "/logos/mcp-clients/cline.svg" },
  { name: "Zed", icon: "/logos/mcp-clients/zed.svg" },
  { name: "Codex", icon: "/logos/mcp-clients/openai.svg" },
  { name: "Grok", icon: "/logos/mcp-clients/x.svg" },
  { name: "Antigravity", icon: "/logos/mcp-clients/gemini.svg" },
  { name: "OpenCode", icon: "/logos/mcp-clients/opencode.svg" },
];

const LogosList = ({ ariaHidden = false }: { ariaHidden?: boolean }) => (
  <ul aria-hidden={ariaHidden || undefined} className="m-0 flex shrink-0 items-center gap-8 p-0 px-4">
    {MCP_CLIENTS.map((client) => (
      <li key={client.name} className="m-0 flex list-none items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={client.icon}
          alt={client.name}
          className="h-5 w-auto object-contain brightness-0 opacity-40 dark:invert dark:opacity-50 lg:h-[18px] md:h-4"
        />
        <span className="font-sans text-sm font-semibold text-neutral-500 dark:text-neutral-400">
          {client.name}
        </span>
      </li>
    ))}
  </ul>
);

export default function McpClientsBar() {
  return (
    <div className="w-full overflow-hidden">
      <div className="mx-auto flex max-w-[1200px] items-center gap-11 px-6 pt-12 pb-4 md:px-10 md:pt-16 md:pb-6 lg:gap-[14px]">
        <p className="w-[146px] shrink-0 text-[15px] font-medium leading-snug tracking-extra-tight text-neutral-500 dark:text-neutral-400 lg:w-32">
          Connect MCP clients to pyRPC:
        </p>
        <div className="relative mx-auto w-full min-w-0 overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] lg:max-w-none lg:px-8 md:px-5">
          <div className="flex w-max animate-[scroll-logos_45s_linear_infinite] hover:[animation-play-state:paused]">
            <LogosList />
            {/* Second pass exists only to loop the scroll; keep it out of the
                accessibility tree so clients are announced once. */}
            <LogosList ariaHidden />
          </div>
        </div>
      </div>
      <style>{`
        @keyframes scroll-logos {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
