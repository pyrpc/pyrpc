---
name: jsdocs
description: Author or review JSDoc on pyRPC's public TypeScript package API, or fix documentation diagnostics. Use when documenting exported declarations in packages/*/src.
---

# Public API JSDoc

pyRPC's generated TypeScript declarations are the user-facing API documentation
for npm consumers. Write practical documentation that matches implemented and
tested behavior. Do not copy style requirements from another library unless
pyRPC adopts and verifies the corresponding tooling.

## Inspect before editing

For the declaration in question, inspect its implementation, nearby JSDoc,
tests, package exports, and real call sites. Confirm the declaration is part of
the public package surface. Exclude internal declarations, implementation
helpers, and declarations not reachable through the package exports.

## Write useful documentation

- Describe the public concept and observable behavior, not implementation
  mechanics.
- Start function and method descriptions with a present-tense action such as
  "Creates", "Returns", or "Converts". Use a concise noun phrase for types,
  options, and values.
- Explain non-obvious defaults, input shapes, errors, and framework behavior
  only when verified by code and tests.
- Use `@param` and `@returns` when they add clarity beyond the signature.
- Add a concise example when a real consumer would benefit from seeing setup
  and use together. Examples must match current exports and compile in the
  package's TypeScript environment.
- Add `@deprecated` only when there is a supported replacement; name it.
- Use `@see` only for a verified, closely related public API.
- Preserve existing documentation and useful examples; avoid mechanical
  rewrites.

Do not add Effect's `@category`, `@stability`, or `@since` rules as universal
requirements. pyRPC currently has no JSDoc policy checker or versioned public
API annotations. Add such policy only as a separately agreed project change.

## Verify

Run the affected package typecheck and tests when documentation examples or
behavior claims depend on them. For any TypeScript package changes, the repo's
narrow checks are:

```bash
npm run typecheck --workspaces --if-present
npm run test --workspace=@pyrpc/client
```

Use the package-specific test command when its package defines one. Do not
claim example validation from typechecking alone; report which checks were
actually run.

The task is complete when public declarations explain the behavior that
consumers need, examples and tags are valid, and applicable checks pass or are
reported as not run.
