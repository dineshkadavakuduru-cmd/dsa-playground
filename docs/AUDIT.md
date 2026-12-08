# AUDIT — DSA Playground (Phase 0)

Date: 2026-12-04
Auditor: autonomous build (senior full-stack + instructional design + motion)
Method: read-only. Source read, app run locally, real Chromium sweep (Playwright) of every route at 375/768/1440, axe-core scan, production build, logic + e2e test runs.

> Note: the running model cannot view image files, so visual claims below are backed by DOM geometry, computed styles, axe results and source — not by eyeballing PNGs. All screenshots are saved under `docs/audit/screenshots/` for human review.

## 1. Current state (verified against the repo)

- Repo root for this work is `D:\DSA` (git remote `github.com/dineshkadavakuduru-cmd/dsa-playground`, HEAD `2fc9017`). The nested `D:\DSA\dsa-playground/` is a stray clone from an earlier turn and is untracked; removed.
- Stack actually installed (package.json, not the README): Next 15.5.24, **React 19.3.1**, **@react-three/fiber 9.8.2**, **drei 10.7.9**, **three 0.180.0**, animejs 3.2.2, Tailwind 3.4.17, TS 5.7, Playwright 1.64.1. The README "Tech stack" section still says React 18 / R3F 8 / drei 9 / three 0.173 — stale.
- One dynamic route `app/[structure]/page.tsx` serves `/stack /queue /bst /avl /heap /graph` via `generateStaticParams`. Landing at `/`. `reactStrictMode: true`.
- Engine: `app/_lib/structures.ts` (1,923 lines, monolithic). UI: `app/_components/Playground.tsx`, `StageCanvas.tsx`, `Landing.tsx`, `CanvasErrorBoundary.tsx`.
- Route handlers present: `app/opengraph-image.tsx` (edge), `app/sitemap.ts`, `app/icon.svg`.
- 6 structures, 22 operations, `StepFrame[]` contract as described.

## 2. What works (baseline)

- All 6 lab routes render, WebGL mounts, node labels render (`canvasCount=1`, labels 3–7 across stages).
- No horizontal overflow at any of the 3 widths (scrollWidth − clientWidth = 0 on all 7 routes × 3 widths).
- No `pageerror` and no `failedRequests` on any route.
- Engine correctness is well covered: **`npm run test:logic` → 38/38 pass**. Invariants hold (heap order, in-order BST, AVL |bf|≤1, Dijkstra vs reference, sorts).
- `npm run typecheck` → clean (0 errors). `npm run lint` → clean (0 errors) — but see gates, lint is not actually wired to pass reliably (see T-debt-3).
- Production build succeeds; `scripts/check-three-stack.mjs` prebuild guard passes.
- `npm run test:e2e` → 64 passed, 1 flaky, 1 skipped (detail in §5).

## 3. Confirmed defects (from the user's review + audit)

| # | Area | Finding | Evidence |
|---|------|---------|----------|
| D1 | Landing | Hero is text-only; no 3D. The only top-right element is a 160×160 decorative `<div>` (Landing.tsx:47-51) clipped by the section's `overflow-hidden`. Reads as an empty/broken card. | audit `canvasCount=0` on `/` at all 3 widths; source |
| D2 | Contrast | `--color-ash #62666d` on canvas `#08090a` = **3.45:1**, fails WCAG AA (4.5:1). Used for all muted metadata. | axe `color-contrast` serious: 14 nodes on `/`, 11 on stack/queue/bst/avl/graph, 17 on heap |
| D3 | A11y name | Frame-dot buttons: visible text `01`, `aria-label="Go to frame 1"` — accessible name does not contain the visible text. | axe `label-content-name-mismatch` serious, 1 node per lab route |
| D4 | 3D look | Rest nodes are a flat light grey `#d0d6e0` `meshStandardMaterial` (StageCanvas.tsx:179,184) under ambient+directional only; no environment/IBL, no variation, no shadows visible. Only the active node has personality. | source; matches the "flat grey blocks" report |
| D5 | Structure | No lessons, order, progress, practice, code tabs, or next-step. Only 6 structures; no arrays, linked lists, hashing, sorting, recursion, DP. | no `/course*`, no `content/`, no progress store |
| D6 | Architecture | `structures.ts` is a 1,923-line monolith; adding 8+ new visualizers into it is the main scaling risk. | file size, single registry object |
| D7 | Console | Every **dev** lab emits N React-19 warnings: *"Attempted to synchronously unmount a root while React was already rendering."* N equals the number of drei `<Html>` overlays (stack 3, bst 6, avl 7, heap 5, graph 13 = 6 vertices + 7 edge labels). Cause: drei `<Html>` calls `createRoot().unmount()` synchronously; under `reactStrictMode` dev double-mount this warns. **Confirmed dev-only:** production build (`next start`) → 0 console errors on all 7 routes. Keep as a mobile-perf/pattern item (T-debt-4), not a user-facing bug. | dev vs prod audit JSON |
| D8 | Motion | R3F position lerp + camera preset only. No eased enter/exit, pointer travel, swap arcs, rotation choreography, or compare pulse. | source (`useFrame` lerp in StageNode/StageRig) |

## 4. Performance baseline (production build, local)

Route table from `next build`:

| Route | Page size | First Load JS |
|---|---|---|
| `/` | 2.23 kB | 115 kB |
| `/[structure]` (SSG ×6) | 18.7 kB | 132 kB |
| shared by all | — | 103 kB |

- `.next/static/chunks` total JS: **1,822 KB across 23 files**. Largest: 379 KB, 333 KB, 219 KB (framework), 174 KB, 174 KB, 166 KB (these are the lazily-loaded three/R3F bundles). CSS: 21.6 KB.
- three/R3F is correctly **not** in the 132 kB first-load path (stage is dynamically imported) — a good pattern to keep.
- Local dev LCP: `/` 284 ms; labs 372–728 ms. Dev is unminified and not representative.
- Production build served locally (`next start`, localhost): LCP 144–220 ms, 0 console errors on all routes; the same 2 axe violations remain (D2, D3).
- **Gap:** no Lighthouse/real-device number yet. Capture `--baseline` against the live URL before M1 and enforce the documented budgets (landing LCP < 2.5s throttled 4G, no CLS, per-route JS budget).

## 5. Test-suite baseline

- `test:logic` 38/38. `test:e2e` 64 passed, **1 flaky**, **1 skipped**.
- Flaky: `playback.spec.ts:118` "320px … keyboard focus" — after RUN, `play-pause` was `disabled` when the test tabbed to it. Root cause: the recent `disabled={frames.length < 2}` guard (Playground.tsx:338) makes the button unfocusable until the run's frames commit; the test races that commit. Either the guard or the test's timing must change.
- Skipped: `stages.spec.ts:129` skips when the canvas baseline sample is 0 ("WebGL/DOM overlay unavailable in this environment"). WebGL does render on this machine, so the detector is too strict / environment-sensitive.

## 6. Tech-debt list

- **T-debt-1** `structures.ts` monolith (D6) — split into `app/_lib/visualizers/<name>.ts` behind a registry before adding structures.
- **T-debt-2** README "Tech stack" and version claims are wrong (React 18/R3F 8). Also no course documentation.
- **T-debt-3** The `test:e2e` script runs the pure-logic specs too (default config testDir grabs all of `tests/`); they are duplicated by `test:logic`. Separate e2e from logic; make `test:logic` the fast gate and `test:e2e` browser-only.
- **T-debt-4** Drei `<Html>` overlays for every label (D7) are both the console-noise source and a per-frame DOM layout cost on mobile. Evaluate canvas/`Text` (troika) or sprite labels to remove DOM overlays and cut the warning.
- **T-debt-5** Dead/anti-slop token `lavender #8b5cf6` in tailwind.config.ts is unused and is a purple — violates the anti-slop rules. Remove.
- **T-debt-6** No `/lab` alias; old routes are the only entry to free-play.
- **T-debt-7** No content pipeline, no zod schemas, no progress persistence, no lesson hooks on `StepFrame`.
- **T-debt-8** No `scripts/verify-snippets` (multi-language code compilation gate) and no CI workflow file.

## 7. Screenshot index

`docs/audit/screenshots/` — `local-{home|stack|queue|bst|avl|heap|graph}-{mobile|tablet|desktop}.png` (21 files). Raw data: `docs/audit/audit-data-local.json`. Harness: `scripts/audit/capture.mjs` (`AUDIT_BASE`/`AUDIT_LABEL` env).

## 8. Phase 0 verdict

The engine and routes are in good shape (correctness tests green, no runtime errors, no overflow, budgets for first-load JS are modest). The product gaps are structural (course, content, progress) and cosmetic-systemic (hero, contrast, 3D materials, motion). One real dev-console bug (D7) and two a11y violations (D2, D3) must be fixed, but they are bounded. Proceed to Phase 1 planning.
