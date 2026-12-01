# Migration annotations

Status: not adopted. pyRPC has no annotation catalog. This file records the
format to use if one is introduced; do not create an annotations directory for
a normal change.

When a catalog exists:

- use one YAML file per released module or package,
- use stable API IDs with no trailing facet, for example
  `pyrpc_core#RPCClient` or `@pyrpc/client#httpLink`,
- require `replacement` and `note` on every entry; `example` is optional,
- write `replacement: none` when there is no direct equivalent, and explain the
  supported migration path instead of naming a near-equivalent API,
- verify every replacement against source and tests before adding it,
- leave a new API with no previous counterpart out of the catalog.

Template, not a current file:

```yaml
<module-id>#<api-id>:
  replacement: <new-api-or-none>
  note: <what changed and how to migrate>
  example: <optional runnable snippet>
```

An annotation file is a claim about the shipped contract. If the replacement
cannot be demonstrated in the target tree, the entry is not ready.
