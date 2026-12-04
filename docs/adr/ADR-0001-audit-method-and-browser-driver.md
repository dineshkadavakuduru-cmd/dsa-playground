# ADR-0001 — Audit method and browser driver on Windows

- Status: accepted
- Date: 2026-12-04
- Phase: 0 (Audit)

## Context

The gstack `browse` / `qa` / `benchmark` skills drive a real browser through one of two drivers: `aside` (macOS 15+ app) or gstack's own headless Chromium at `$B` (a Unix binary under `~/.claude/skills/gstack/browse/dist/`). This machine is Windows (`win32`), so `aside` is unavailable and `$B` has no Windows build. The skills forbid substituting unit tests or `curl` for the browser step.

Separately, the running agent model does not accept image input, so screenshots cannot be visually inspected by the agent even though they are produced.

## Decision

1. Drive the browser for audit/QA/benchmark with **Playwright's bundled Chromium** (`@playwright/test`, already a devDependency) via `scripts/audit/capture.mjs`. This is a real browser (navigation, layout, WebGL, console, `performance.getEntries`, axe-core), satisfying the skills' "real browser" requirement.
2. Substitute the closest installed skill for the driver step and state the substitution in each phase report: **gstack `browse`/`qa`/`benchmark` workflows are followed, but the driver is Playwright Chromium instead of `aside`/`$B`.**
3. Because the agent cannot view images, make **evidence machine-readable**: DOM geometry (scrollWidth vs clientWidth), computed styles, axe-core results, navigation/resource timings, canvas/label counts. Screenshots are still written to `docs/audit/screenshots/` for the human.
4. Lean on the repo's own Playwright suites as the gate, and chrome-devtools/axe for a11y rather than adding a new dependency.

## Consequences

- Browser evidence is reproducible in CI (Playwright), not tied to a personal browser session.
- WebGL is rendered through SwiftShader in headless mode; GPU-specific material differences are out of scope of automated checks and must be confirmed on real devices.
- axe-core is already present transitively; if it is ever removed, add it explicitly (no ADR needed, it is a test-only tool).
