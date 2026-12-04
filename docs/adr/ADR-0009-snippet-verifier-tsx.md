# ADR-0009 — Dev-only `tsx` for the snippet verifier

- Status: accepted
- Date: 2026-12-04

## Context
The `verify:snippets` gate (`docs/COURSE_SPEC.md` §16) must walk the typed course content and compile/run every C++/Java/Python snippet once. The content lives in TypeScript modules that import through the `@/` tsconfig path alias and extensionless imports, which plain Node ESM (`--experimental-strip-types`) does not resolve. The verifier needs a TS-capable runner that honours `tsconfig.json` paths.

## Decision
Add **`tsx`** as a **devDependency only** and run the verifier as `tsx scripts/verify-snippets.ts`. No runtime/shipped bundle impact; it is not imported by app code.

## Alternatives considered
- **Custom Node ESM loader** to rewrite `@/` and resolve `.ts`: more code to own and maintain than a standard dev tool. Rejected.
- **Express the verifier as a Playwright test** (Playwright already resolves the alias for the existing content tests): works, but conflates a build gate with the browser suite and makes it harder to run standalone in CI. Rejected.
- **Duplicate snippet text into a JSON sidecar**: two sources of truth. Rejected.

## Consequences
- The gate runs locally and in CI with `npm run verify:snippets`; it requires `g++`, `javac`/`java`, and `python` on the runner (a Linux CI image has all three).
- If the toolchain is missing, the script reports which language could not run rather than failing silently.
