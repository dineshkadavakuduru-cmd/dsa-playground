# PERF — First Load JS budgets

Source of truth for budgets: `docs/COURSE_SPEC.md` §15 (Performance budgets).

Measured with `npm run build` (Next.js 15.5.24, Turbopack). The **First Load JS** column is Next's route size (route chunk + shared runtime).

| Route | First Load JS | Budget | Status |
| --- | ---: | ---: | --- |
| `/` (landing) | **113 kB** | ≤ 130 kB | **within budget** |
| `/course` (roadmap) | 141 kB | — | no explicit budget |
| `/course/[module]` | 137 kB | — | no explicit budget |
| `/course/[module]/[lesson]` | **161 kB** | ≤ 180 kB | within budget |
| `/[structure]` (lab playground, e.g. `/stack`) | 135 kB | — | no explicit budget |
| `/lab` (lab index) | 109 kB | — | no explicit budget |
| shared by all routes | 103 kB | — | Next + React runtime |

## Deferrals applied

- **GSAP + ScrollTrigger** — dynamically `import()`ed inside the effects that set up the landing hero morph and the roadmap path. No top-level import; reduced motion never loads them. `/` 191 → 146 kB, `/course` 186 → 142 kB.
- **anime.js** — the `.landing-reveal` entrance is a dynamic `import("animejs")` inside its effect. `.landing-reveal` is `opacity:1` in CSS, so the static first paint is unchanged (no FOUC) and reduced motion still skips the entrance. `/` 146 → 140 kB.
- **Progress-aware “Continue”** — extracted to `app/_components/ContinueLessonButton.tsx` and imported from `Landing.tsx` with `next/dynamic({ ssr: false })`. This is what removed `useProgress() → app/_lib/progress/store.ts → zod` from the landing first-load module graph: `/` 140 → 113 kB.

## What stays lazy on purpose

- **R3F canvases**: `HeroScene` (landing) and `StageCanvas` (lesson + lab) are `next/dynamic({ ssr: false })`, so three.js and the WebGL scenes are never in the first-load bundle.
- **GSAP + ScrollTrigger**: dynamically `import()`ed inside the hero/roadmap effects; no top-level import, no synchronous dependency, and reduced motion never loads them.
- **anime.js**: dynamically `import()`ed inside the landing reveal effect; the static page paints before it loads and reduced motion never loads it.
- **Progress store + zod**: `ContinueLessonButton` (its own dynamic chunk) owns `useProgress()`; the component is hidden until progress exists, so the landing shell renders without waiting on it.
- **Course content**: `import("../_lib/content")` is resolved on demand — inside `ContinueLessonButton` once progress exists, and for the Cmd/Ctrl+K search on first open. Content is not shipped with the base route bundles.
