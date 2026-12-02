# MCP directory listings

Publishing is one command per registry once you are signed in. This file holds
the ready-to-paste entries and the one-time setup each one needs.

`server.json` in the repository root is the official MCP registry manifest for
`https://mcp.pyrpc.com/mcp`.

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
[punkpeye/awesome-remote-mcp-servers](https://github.com/punkpeye/awesome-remote-mcp-servers),
which is the list for "a hosted server you just connect to over a URL".
`punkpeye/awesome-mcp-servers` is scoped to servers with a public GitHub
repository that the reader installs and runs, so the hosted docs server belongs in
the remote list instead.

Entry for the `Documentation` category, alphabetical within it:

```markdown
- [pyRPC Docs](https://pyrpc.com/docs) `https://mcp.pyrpc.com/mcp`
  [[image: pyRPC Docs MCP connector]](https://glama.ai/mcp/connectors/com.pyrpc/pyrpc-docs)
  🔓 - Search and read the pyRPC documentation: typed RPC for Python and TypeScript.
```

PR title: `Add pyRPC Docs remote MCP server`

PR body needs these two facts, because the merge is gated on them:

- the Glama connector badge URL, after listing the server at
  https://glama.ai/mcp/connectors
- a star on punkpeye/awesome-remote-mcp-servers from the account that opens
  the PR

The CI job calls the endpoint with an MCP initialize request, so
`https://mcp.pyrpc.com/mcp` must accept it without a login. It does: the docs
server is read-only and unauthenticated.

## awesome-mcp-servers (local `pyrpc mcp`)

The installable local server can be listed in the same list the request named.
Its entry goes in `Developer Tools`, alphabetical:

```markdown
- [pyrpc/pyrpc](https://github.com/pyrpc/pyrpc) [[image: pyrpc/pyrpc MCP server]](https://glama.ai/mcp/servers/pyrpc/pyrpc) 🐍 🏠 - Introspection, call checking and client codegen for pyRPC backends over stdio.
```

PR title: `Add pyRPC local MCP server`

That list requires a Glama score badge in the entry and a backlink to the Glama
server listing from the project README, and the bot redirects any entry whose link
is not a `github.com` URL. Both are one-time setup: list the server at
https://glama.ai/mcp/servers, then add the badge to `README.md`.
