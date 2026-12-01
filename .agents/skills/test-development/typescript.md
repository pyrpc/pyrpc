# TypeScript tests

- Packages use Vitest 3. Run `npm run test --workspace=@pyrpc/<name>`, or
  `cd packages/<name> && npx vitest run <file>`.
- Tests beside source are included by the package's `vitest.config.ts`.
  `packages/mcp/test/` is separate from its `src`.
- Use the configured environment. React uses jsdom; client, next, vue, and
  svelte use node. Do not switch a package's environment for one test.
- Mock `fetch` with `vi.fn` and return the shape the client expects. Prefer
  `vi.stubGlobal` plus `vi.unstubAllGlobals` when a mock would leak into another
  file.
- Assert the request body and the result, not only that fetch was called.
- Compile-time expectations: a `@ts-expect-error` in `src/*.test.ts` is checked
  by that package's `tsc --noEmit` because its tsconfig includes `src`. An
  unused directive fails typecheck. Use it for rejection only, and confirm the
  pre-fix type did not error before adding it.
- pyRPC has no Tstyche or other type-test runner. Do not add one for a single
  case without a maintainer decision, since it adds a dependency and a check.
- Displayed types and editor quick info are not verified by `tsc`. Do not claim
  them from a passing compile; pyRPC has no displayed-type assertion harness.
- Run `npm run typecheck --workspaces --if-present` after changing a public
  type. Vitest transpiles without typechecking.

The branch is complete when the assertion proves the intended runtime behavior
or compile-time contract, and the targeted test or typecheck passes.
