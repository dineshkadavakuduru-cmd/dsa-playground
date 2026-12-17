# Changelog

## M3 Checkpoint A — Trees, and Heaps and priority queues

### Added

- Four lazy-loaded visualizers: tree traversals with live call-stack and queue panels, a trie with prefix and end-of-word highlighting, AVL rotation choreography with re-parenting arcs, and a synced heap array/tree view.
- Modules 7 and 8 are now available on the roadmap with one complete lesson each: "Tree traversals" and "Extract-min and sift-down". Modules 9–13 remain listed as coming soon.
- Continue resumes the saved section within the last lesson, and a proposal for softer module locks is documented for review.

### Fixed

- The four new 3D stages fit their camera to node geometry and labels so deep trees, tries, and heaps are not clipped in mobile or desktop lesson stages.
- Active heap array-cell index labels meet WCAG AA contrast.

## M2 — Hashing, recursion and backtracking, sorting and searching

### Added

- Modules 4–6 bring the course to 39 guided lessons. The 19 new lessons include 57 runnable C++, Java, and Python examples.
- Five labs: hash table, recursion tree, backtracking board, sorting, and counting array. The array lab adds binary search, lower and upper bounds, and search on the answer.
- A seven-lane Sort race with four input presets and live counters. Each tick is one counted key comparison or array write; the ranking describes the selected input only.

### Fixed

- Lesson pages no longer float their sticky section sidebar over the stage in the single-column tablet range (768–1023px), where it covered the frame strip and intercepted clicks.

### Changed

- The roadmap lists modules 7–13 as coming soon and retains the existing browser progress format.
- Code line numbers have stronger contrast, and fill-in examples wrap on small screens.
- The browser suite runs with zero retries and verifies renderer readiness, replay, and responsive accessibility.

## M1 — Foundations through stacks and queues

### Fixed

- Preserve lab inputs entered while a visualizer loads; guided stages activate playback shortcuts only after their authored frames are ready.
- Keep pinned mobile playback controls clear of narration and prediction prompts. Search exposes its keyboard shortcut once the listener is attached.
- Made horizontally scrolling code panels keyboard-focusable and kept arrow keys inside the focused listing.
- Corrected the Big-O stage's logarithmic rounding explanation and clarified that the quiz asks for a tight upper bound.
- **WCAG AA text contrast.** Muted metadata `--color-ash` was 3.45:1 on the canvas; it is now `#7c828b` (≥ 4.5:1 on every dark surface). axe `color-contrast` violations drop to zero on `/`, every lab route, `/course`, and a lesson.
- **Frame-dot accessible names.** Playback frame buttons showed a zero-padded number ("01") but announced "Go to frame 1", so the accessible name did not contain the visible text. The name now includes it, on both the lab stage and the lesson stage; axe `label-content-name-mismatch` drops to zero.
- **Cross-stage legend leak (BST).** The "bf N — balance factor" legend entry is now rendered only on the AVL stage. It previously appeared on the BST stage too, even though BST frames never emit a balance factor.
- **Rapid-click data loss.** Five RUN clicks dispatched in a single task previously collapsed to one operation: each handler read a stale `model` from its render closure, so later clicks overwrote earlier ones. The live model now lives in a ref updated synchronously, so every click commits. Verified by ablation — pre-fix code produced 6 heap cells for 5 inserts; post-fix produces 10.
- **Mobile navigation.** The structure nav was `hidden md:flex`, so at 375px there was no way to switch structures. It now wraps to its own scrollable row and remains reachable.

### Changed

- **Visualizers are lazy-loaded per route.** Lesson and roadmap shells receive data from the server without eagerly importing the full curriculum. GitHub Actions enforces the [documented JavaScript budgets](docs/PERF.md).
- GitHub Actions runs typecheck, lint, and logic tests before the bundle check, including the new 150 kB module overview limit.
- **Playwright never reuses an existing dev server**, so an unrelated app on the same port can no longer cause false passes; the port is read from `PORT`.
- **Landing first-load JS 191 kB → 113 kB.** anime.js, GSAP + ScrollTrigger, the R3F hero, and the progress store (`zod`) are now deferred out of the initial bundle (dynamic import / `next/dynamic`). Budgets and per-route numbers are recorded in `docs/PERF.md`.
- **Engine split for the course build.** `app/_lib/structures.ts` was a 1,923-line monolith; it is now a thin re-export facade over one module per visualizer (`app/_lib/visualizers/<id>.ts`) behind `app/_lib/visualizers/registry.ts`. Behavior is unchanged: `tests/engine-snapshot.spec.ts` freezes every operation's frames and the post-op model, and the snapshot is byte-identical before and after the split. This is the foundation for adding the course's new visualizers.
- **React 19 / @react-three/fiber v9 upgrade (removes the React-internals bridge).** Upgraded `react`/`react-dom` 18.2 → 19.3.1, `@react-three/fiber` 8.17.11 → 9.8.2, `@react-three/drei` 9.122 → 10.7.9, `three` 0.173 → 0.180. Since fiber v9 drops `react-reconciler` and targets React 19 natively, the hand-written `app/_lib/react-polyfill.ts` bridge (which mutated `__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED`, `ReactCurrentActQueue`, `ReactDebugCurrentFrame`, etc.) was deleted along with its imports.
- **Exact version pins** for the rendering stack: `react`, `react-dom`, `@react-three/fiber`, `@react-three/drei`, `three`, `@types/react`, `@types/react-dom`, and `@playwright/test`.
- **Build-time guard** `scripts/check-three-stack.mjs` runs on `prebuild` and fails loudly if React is not 19.x, fiber is not 9.x, or `react-reconciler` reappears without the bridge (i.e. if the conditions requiring the polyfill ever return).
- Removed the obsolete `@types/drei.d.ts` augmentation; drei v10 ships correct types.

### Added

- **Modules 0–3:** 20 independently fact-checked lessons on foundations, arrays and strings, linked lists, and stacks and queues, with interactive checkpoints, quizzes, and 60 runnable code examples.
- [Lesson authoring and fact-check checklist](docs/CONTENT_GUIDE.md), with five before-and-after examples from M1 reviews.
- **Seven course visualizers in the free-play lab:** Big-O, array, call stack, linked list, circular queue, deque, and monotonic stack.
- **Accessible concept diagrams.** SVG explainers honor reduced motion, and lessons provide a text alternative for the active 3D frame.
- **Programmatic visual assertions.** `tests/visual-assertions.spec.ts` checks every lesson at 375/768/1440 for horizontal overflow, a non-blank canvas (pixel-variance), sticky-control overlap, ≥44px mobile tap targets, and clipped overlay text.
- **Snippet verification gate.** `npm run verify:snippets` compiles and runs every C++/Java/Python snippet in the course content once (dev-only `tsx`, ADR-0009).
- **Live landing hero (D1).** The landing's decorative card is replaced by a React Three Fiber scene that morphs a stack into a tree and then a graph on scroll (GSAP + ScrollTrigger), with a "Start course" CTA and a progress-aware "Continue". Reduced-motion renders a static frame.
- **Roadmap motion and 3D lighting (D4).** `/course` gains a scroll-driven skill-path spine; the 3D stage gains an offline `Environment`/`Lightformer` IBL plus rim/key light so resting nodes read dimensionally (acid still means active).
- **Cmd/Ctrl+K search** over lessons, modules, tags, and problem patterns, and **global keyboard transport** (Space play/pause, ←/→ step, `[`/`]` previous/next lesson).
- **Course experience (M1 shell).** `/course` roadmap (locked / in-progress / done with an overall progress ring), module overview, and `/course/[module]/[lesson]` lessons: fixed-anatomy sections, an embedded guided R3F stage with predict checkpoints, line-synced C++/Java/Python code tabs, a 5-question quiz that records completion, and practice exercises (predict-next-frame / order-steps / fill-blank). Covered by `tests/course-lesson.spec.ts` (full lesson flow + persisted progress).
- **Course content pipeline.** Typed `Course > Module > Lesson > Section` content under `/content`, validated by zod (`app/_lib/content/schema.ts`) with a loader (`app/_lib/content`) and a seed Foundations lesson. `GET /lab` lists every visualizer (ADR-0003, ADR-0007).
- **Progress store.** Versioned, zod-validated `localStorage` progress with quarantine-and-reset on corruption, plus an SSR-safe `useProgress()` hook (`app/_lib/progress`, ADR-0005).
- **Lesson hooks.** Optional `StepFrame.lesson` (predict, checkpoint, highlightLines) layered via `withLesson()`, leaving engine frames unchanged.
- **Runtime dependencies** `zod` and `gsap`, documented in ADR-0008.
- **WebGL resilience in `StageCanvas`:** a one-shot WebGL capability probe with a "WEBGL UNAVAILABLE / STAGE OFFLINE" fallback, a `webglcontextlost` handler → "WEBGL CONTEXT LOST / STAGE OFFLINE", a "CALIBRATING STAGE" loader until the first frame is ready, device pixel ratio capped at `[1, 2]`, and explicit geometry/material disposal on stage unmount.
- **Tests (56 total):**
  - `tests/edge-cases-logic.spec.ts` — empty, single-element, duplicate-value, `±MAX_INPUT_VALUE`, and max-size (200 stack pushes, 200-node heap, 100-node AVL, 60-vertex graph) matrices for all six structures.
  - `tests/stage-isolation.spec.ts` — frame-layer guarantee that AVL balance-factor detail, heap array/index detail, and graph weights/distances never bleed onto other stages.
  - `tests/stages.spec.ts` — browser checks for legend leakage per stage, 375px layout (no horizontal overflow + nav reachable), the no-WebGL fallback, rapid-click integrity, sequential playback, and reset-mid-animation ghost-node check.
- npm script `test:logic` for the server-free algorithm suite.

### Test infrastructure

- `playwright.config.ts` now runs single-worker and retries once locally, fixing intermittent `page` setup timeouts caused by headless Chromium sharing one SwiftShader GL context pool across parallel WebGL pages.
- The server-free logic suite includes frame generators, registry and course validation, and progress tests.

### Security

- Patched Next.js to 15.5.29 and refreshed the affected transitive dependencies.
