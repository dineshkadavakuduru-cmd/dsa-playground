# PERF — First Load JS budgets

Source of truth for budgets: `docs/perf-budgets.json` (machine-readable, enforced by `npm run check:budgets`).
Prose rationale: `docs/COURSE_SPEC.md` §15 (Performance budgets).

Measured with `npm run build` (Next.js 15.5.29). The **First Load JS** column is Next's route size (route chunk + shared runtime). `npm run check:budgets` runs the build, parses its route table, and fails if a budget is exceeded or a budgeted route is missing. On pull requests and pushes to `main`, GitHub Actions runs typecheck, lint, and logic tests before the budget check.

| Route | First Load JS | Budget | Status |
| --- | ---: | ---: | --- |
| `/` (landing) | **113 kB** | ≤ 130 kB | **within budget** |
| `/course` (roadmap) | 138 kB | ≤ 150 kB | within budget |
| `/course/[module]` | 137 kB | ≤ 150 kB | within budget |
| `/course/[module]/[lesson]` | **151 kB** | ≤ 180 kB | within budget |
| `/[structure]` (lab playground, e.g. `/stack`) | 130 kB | ≤ 150 kB | within budget |
| `/lab` (lab index) | 109 kB | ≤ 120 kB | within budget |
| `/hash-table`, `/recursion-tree`, `/backtracking-board`, `/sorting`, `/counting-array` | 130 kB each | ≤ 150 kB each | within budget |
| `/sort-race` | 110 kB | ≤ 120 kB | within budget |
| shared by all routes | 103 kB | ≤ 120 kB | within budget |

M2 budgets: `/hash-table`, `/recursion-tree`, `/backtracking-board`, `/sorting`,
and `/counting-array` each inherit the measured `/[structure]` first-load
bundle with an explicit 150 kB ceiling. The checker also requires each lab
path in the prerender manifest. `/sort-race` has a 120 kB ceiling; the seven
traces only load on preparation.

## Deferrals applied

The first lazy-registry build measured 152 kB for lessons. With the four Foundations lesson drafts and the array and call-stack engines present, it measured 156 kB, 8 kB below the 164 kB eager baseline.

Adding Module 1 exposed a separate eager dependency: the roadmap and lesson
client shells pulled in the full curriculum. Passing module summaries and
lesson navigation from the server brought `/course` from 153 to 137 kB and
the lesson route from 162 to 146 kB, with all eight lessons present.
The first production build with all 20 lessons and 13 visualizers measured
148 kB for lessons. With the accessible concept diagrams and patched Next.js,
the final result is 149 kB, 15 kB below the eager baseline.

- **Per-visualizer chunks** — `registry.ts` maps each `StructureKind` to its own `import("./<kind>")` chunk behind `loadVisualizer`, and `structures.ts` exposes only the pure `manifest.ts` catalog (`STRUCTURES`, `OPERATIONS`, `VISUALIZER_IDS`) to routes. A route that imports `app/_lib/structures` therefore no longer bundles all seven visualizers: `/[structure]` 136 → 125 kB and the lesson route 164 → 152 kB. The engines live in `all.ts`, which is test-only and never imported under `app/`.
- **GSAP + ScrollTrigger** — dynamically `import()`ed inside the effects that set up the landing hero morph and the roadmap path. No top-level import; reduced motion never loads them. `/` 191 → 146 kB, `/course` 186 → 142 kB.
- **anime.js** — the `.landing-reveal` entrance is a dynamic `import("animejs")` inside its effect. `.landing-reveal` is `opacity:1` in CSS, so the static first paint is unchanged (no FOUC) and reduced motion still skips the entrance. `/` 146 → 140 kB.
- **Progress-aware “Continue”** — extracted to `app/_components/ContinueLessonButton.tsx` and imported from `Landing.tsx` with `next/dynamic({ ssr: false })`. This is what removed `useProgress() → app/_lib/progress/store.ts → zod` from the landing first-load module graph: `/` 140 → 113 kB.

## What stays lazy on purpose

- **R3F canvases**: `HeroScene` (landing) and `StageCanvas` (lesson + lab) are `next/dynamic({ ssr: false })`, so three.js and the WebGL scenes are never in the first-load bundle.
- **GSAP + ScrollTrigger**: dynamically `import()`ed inside the hero/roadmap effects; no top-level import, no synchronous dependency, and reduced motion never loads them.
- **anime.js**: dynamically `import()`ed inside the landing reveal effect; the static page paints before it loads and reduced motion never loads it.
- **Progress store + zod**: `ContinueLessonButton` (its own dynamic chunk) owns `useProgress()`; the component is hidden until progress exists, so the landing shell renders without waiting on it.
- **Course content**: `import("../_lib/content")` is resolved on demand — inside `ContinueLessonButton` once progress exists, and for the Cmd/Ctrl+K search on first open. Content is not shipped with the base route bundles.
