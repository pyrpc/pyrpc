<div align="center">
  <img alt="pyRPC: type-safe RPC for Python and TypeScript" src="docs/public/branding/png/pyrpc-banner.jpeg" width="100%" />

  <p>
    <a href="https://pypi.org/project/pyrpc-core/">
      <img src="https://img.shields.io/pypi/v/pyrpc-core?style=flat&colorA=000000&colorB=000000" alt="PyPI version" />
    </a>
    <a href="https://github.com/pyrpc/pyrpc/stargazers">
      <img src="https://img.shields.io/github/stars/pyrpc/pyrpc?style=flat&colorA=000000&colorB=000000" alt="GitHub stars" />
    </a>
  </p>

  <p>
    <a href="https://pyrpc.com">Website</a>
    ·
    <a href="https://pyrpc.com/docs">Docs</a>
    ·
    <a href="https://pyrpc.com/changelog">Changelog</a>
    ·
    <a href="https://github.com/pyrpc/pyrpc/issues">Issues</a>
    ·
    <a href="https://x.com/pyrpc_dev">Community</a>
  </p>
</div>

## pyRPC

pyRPC is type-safe RPC between a Python backend and a TypeScript frontend. Write a function with a Python type, run `pyrpc dev`, and call it from TypeScript with full type safety. JSON-RPC 2.0 over HTTP, no schema files.

### Why pyRPC

Type safety between Python and TypeScript is still mostly manual. The usual choices are hand-written duplicate types, a schema file that must be maintained separately, or a generated client that drifts until CI catches it. pyRPC derives the runtime endpoint and the TypeScript types from the same Python function, so there is one definition and no schema step. The type the server validates is the type the client calls.

## Install

```bash
uv add pyrpc-core
```

Framework adapters are available as extras, the adapter is included in the same install:

```bash
uv add pyrpc-core[fastapi]   # FastAPI
uv add pyrpc-core[flask]     # Flask
uv add pyrpc-core[django]    # Django
uv add pyrpc-core[mcp]       # MCP (AI agent integration)
```

## Quick Start

### 1. Define your procedures

```python
from pyrpc_core import rpc, model

@model
class User:
    name: str
    age: int

@rpc.query
def add(a: int, b: int) -> int:
    return a + b

@rpc.query
def greet(user: User) -> str:
    return f"Hello, {user.name}!"
```

### 2. Start the dev server

```bash
pyrpc dev
```

First run: a short wizard asks for your backend framework and entry point, then your client project root and frontend framework (the wizard preselects what it detects), and writes `pyrpc.json`. Every run after: reads `pyrpc.json`, no questions asked. Launches your framework's native dev server (uvicorn for FastAPI/ASGI, `flask run` for Flask, `manage.py runserver` for Django), watches `.py` files, and regenerates TypeScript types automatically.

Non-interactive (CI): `pyrpc dev --yes --framework fastapi --module main --client ../frontend`.

### 3. Call from TypeScript

```ts
import type { Types } from "@pyrpc/types"
import { createClient, httpLink } from "@pyrpc/client"

const api = createClient<Types>({
  links: [httpLink({ url: "http://localhost:8000" })],
})
const result = await api.add(10, 5)
console.log(result)  // 15

const greeting = await api.greet({ name: "pyRPC", age: 1 })
console.log(greeting)  // "Hello, pyRPC!"
```

Framework adapters (TanStack Query): `@pyrpc/react`, `@pyrpc/next`, `@pyrpc/vue`, `@pyrpc/svelte`.

```bash
npm install @pyrpc/next @tanstack/react-query    # Next.js
npm install @pyrpc/react @tanstack/react-query   # React (Vite)
npm install @pyrpc/vue @tanstack/react-query     # Vue
npm install @pyrpc/svelte @tanstack/react-query  # Svelte
```

See [docs](https://pyrpc.com/docs/client/adapters/react) and `examples/fastapi-nextjs`.

### 4. Or from Python

```python
from pyrpc_core import RPCClient

with RPCClient("http://localhost:8000") as client:
    result = client.add(10, 5)
    print(f"Result: {result}")
    greeting = client.greet({"name": "pyRPC", "age": 1})
    print(greeting)
```

---

## How types flow

```
Python @rpc decorator
  → pyrpc dev watches .py files
  → regenerates <client>/__pyrpc.ts
  → tsconfig paths: "@pyrpc/types" → "./__pyrpc.ts"
  → import type { Types } from "@pyrpc/types"  ✓
```

`pyrpc dev` configures the `@pyrpc/types` resolution automatically on every dev and watch run: it injects the tsconfig paths entry via `jsonc-edit` (preserving comments and trailing commas) and adds a bundler alias for Vite, SvelteKit, and Next.js Turbopack, which don't honor tsconfig `paths` for imports inside `node_modules`. `pyrpc.json` (written on first `pyrpc dev` run) stores your backend framework and entry point plus one or more client project roots. No further config needed.

---

## Catch contract drift in CI

`pyrpc check` fails when a committed `__pyrpc.ts` no longer matches the Python procedures, and prints the call sites the change breaks:

```text
✗ web/__pyrpc.ts is out of date
  removed: get_user
  added: fetch_user

  2 call sites break against the new types
    web/page.tsx:3:25
      export const user = api.get_user(1)
      TS2339 Property 'get_user' does not exist on type 'Types'.
```

Run it as one CI step, or use the bundled action to post the report as a sticky pull request comment:

```yaml
- uses: actions/checkout@v7
- uses: pyrpc/pyrpc/.github/actions/pyrpc-check@v0
```

---

## MCP server

<a href="https://glama.ai/mcp/servers/pyrpc/pyrpc"><img src="https://glama.ai/mcp/servers/pyrpc/pyrpc/badges/score.svg" alt="pyRPC MCP server on Glama" /></a>

`pyrpc mcp` runs a local MCP server over stdio so a coding agent works from your actual project instead of guessing. It exposes three tools:

- `introspect_project` - procedures, models, routers and backend config
- `check_call` - validate arguments for a procedure against the live schema before running it
- `run_codegen` - regenerate the typed TypeScript client, dry run by default

```bash
uv add "pyrpc-core[mcp]"
pyrpc mcp
```

Your client launches it from the project root. Point Claude Code, Cursor, VS Code, Codex or any other stdio client at `pyrpc mcp`. The [Glama listing](https://glama.ai/mcp/servers/pyrpc/pyrpc) shows the tools and the quality score, and [MCP Inspector](https://glama.ai/mcp/inspector) lets you try them without installing anything.

This server is about your application. For pyRPC's own documentation, use the [remote documentation server](https://pyrpc.com/docs/ai-resources/mcp).

---

## Documentation

- [Docs site](https://pyrpc.com/docs) - guides, API reference, mental model
- [CI contract gate](https://pyrpc.com/docs/reference/ci) - fail the build when types drift
- [examples/](./examples/) - complete server and client implementations
- [PYRPC.md](./PYRPC.md) - architecture, invariants, and contributor policy
- [Changelog](https://pyrpc.com/changelog) - per-release changes

## Contributing

pyRPC is a free and open source project licensed under the [MIT License](./LICENSE). You are free to do whatever you want with it.

Read [CONTRIBUTING.md](./CONTRIBUTING.md) for repository setup, testing, documentation, and code style. You can help continue its development by:

- [Contributing to the source code](./CONTRIBUTING.md)
- [Setting up the repository and running tests](./CONTRIBUTING.md#testing)
- [Suggesting new features and reporting issues](https://github.com/pyrpc/pyrpc/issues)
- [Reading the AI policy](./CONTRIBUTING.md#ai-policy) before submitting AI-assisted work

## Security

If you discover a security vulnerability within pyRPC, please report it via [GitHub Security Advisories](https://github.com/pyrpc/pyrpc/security/advisories/new).

All reports will be promptly addressed, and you'll be credited accordingly.
