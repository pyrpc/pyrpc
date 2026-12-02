# MCP directory listings

`server.json` in the repository root is the official MCP registry manifest for
`https://mcp.pyrpc.com/mcp`. The connector is live and healthy on Glama at
`https://glama.ai/mcp/connectors/com.pyrpc.mcp/py-rpc-docs`, so both directory
entries can use the real listing URL.

## Official MCP registry

One-time DNS proof for the `com.pyrpc` namespace, then one command per release.
The private key stays out of the repository.

```bash
openssl genpkey -algorithm Ed25519 -out key.pem
PUBLIC_KEY="$(openssl pkey -in key.pem -pubout -outform DER | tail -c 32 | base64)"
echo "pyrpc.com. IN TXT \"v=MCPv1; k=ed25519; p=${PUBLIC_KEY}\""
```

Add that TXT record at the apex (`@`) on pyrpc.com, then publish:

```bash
mcp-publisher login dns --domain pyrpc.com --private-key "$(openssl pkey -in key.pem -noout -text | grep -A3 'priv:' | tail -n +2 | tr -d ' :\n')"
mcp-publisher publish
```

Bump `version` in `server.json` with the release. Registry versions are
immutable once published, so a republish needs a new version.

## awesome-remote-mcp-servers

Remote-only servers go to
[punkpeye/awesome-remote-mcp-servers](https://github.com/punkpeye/awesome-remote-mcp-servers).
That list accepts servers whose endpoint answers an unauthenticated MCP
`initialize` handshake, which `https://mcp.pyrpc.com/mcp` does, and requires the
Glama connector badge plus a star from the account that opens the PR.

Entry for the `Developer Tools` category, alphabetical, three lines:

```markdown
- [pyRPC Docs](https://pyrpc.com/docs) `https://mcp.pyrpc.com/mcp`
  [![pyRPC Docs MCP connector](https://glama.ai/mcp/connectors/com.pyrpc.mcp/py-rpc-docs/badges/score.svg)](https://glama.ai/mcp/connectors/com.pyrpc.mcp/py-rpc-docs)
  🔓 - Search and read the pyRPC documentation with two read-only tools.
```

PR title: `Add pyRPC Docs remote MCP server`

That list only merges a PR when the author's website links back to the Glama
connector listing, and a README or the Glama page itself does not count. The
linking page is `https://www.pyrpc.com/docs/ai-resources/mcp`, which now carries
the link. Put that exact URL in the PR description.

## awesome-mcp-servers (local `pyrpc mcp`)

The installable local server belongs in `Developer Tools` of
[punkpeye/awesome-mcp-servers](https://github.com/punkpeye/awesome-mcp-servers),
alphabetical, with the language and scope markers:

```markdown
- [pyrpc/pyrpc](https://github.com/pyrpc/pyrpc) [![pyrpc/pyrpc MCP server](https://glama.ai/mcp/servers/pyrpc/pyrpc/badges/score.svg)](https://glama.ai/mcp/servers/pyrpc/pyrpc) 🐍 🏠 🍎 🪟 🐧 - Introspection, call checking and client codegen for pyRPC backends over stdio.
```

PR title: `Add pyRPC local MCP server`

That list requires a Glama score badge in the entry and a backlink to the Glama
server listing from the project README, and it rejects any entry whose primary
link is not a `github.com` URL.

The server is listed at https://glama.ai/mcp/servers/pyrpc/pyrpc, and the
`MCP server` section of `README.md` is the backlink.

## Glama

Two listings, one per surface:

- Connector (remote docs server):
  https://glama.ai/mcp/connectors/com.pyrpc.mcp/py-rpc-docs
- Server (local `pyrpc mcp`): https://glama.ai/mcp/servers/pyrpc/pyrpc

Glama builds the repo it indexes. Keep the repository root buildable from a
clean checkout and the stdio server startable with `pyrpc mcp`, since that is
what the safety and quality checks run.

`Dockerfile` and `.dockerignore` at the repository root are that build. The
image installs the workspace with `uv sync --frozen --no-dev --package
pyrpc-core --extra mcp`, runs as the non-root `app` user, and starts
`pyrpc mcp` on stdio, so Glama's harness can call `initialize` and `tools/list`
with nothing mounted. Build and check it locally with:

```bash
docker build -t pyrpc-mcp .
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"check","version":"0"}}}' \
  '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  | docker run --rm -i pyrpc-mcp
```

Three tools come back: `introspect_project`, `check_call`, `run_codegen`. In
the Glama admin Dockerfile page, point the build at this file and run the build
test before pressing **Deploy**.

`pyrpc` is an organization, so claiming the server listing needs a `glama.json`
at the repository root with `maintainers` set to the GitHub account that should
ow it. The badge and the directory entry work without the claim.
