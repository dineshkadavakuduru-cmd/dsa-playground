# TASKS — DSA course build

Companion to `docs/COURSE_SPEC.md`. Each task has an acceptance check and a verify step. One commit per task, conventional message. Checkpoints run the full gate set.

Definition of done for any task: acceptance met, `npm run typecheck` + `npm run lint` + `npm run test:logic` green, no regression to existing `/stack…/graph` behavior or `?scenario=`.

## M1 — Phases 2-3 + Modules 0-3

### Phase 2a — Engine registry split (regression-first)

| # | Task | Acceptance | Verify | Deps | Size |
|---|---|---|---|---|---|
| T1 | Frame snapshot baseline | A test captures, per structure, every op's `StepFrame[]` (title, narration, pseudocode, complexity, node/edge ids) and the model after each op into `tests/__snapshots__/engine-frames.json` | `npm run test:logic` passes; snapshot file committed | — | S |
| T2 | Extract `visualizers/types.ts` + `visualizers/shared.ts` | `Visualizer<M>` interface + shared node/edge builders exist; `structures.ts` still exports everything | typecheck; T1 snapshot identical | T1 | M |
| T3 | Extract `stack.ts` + `queue.ts` | Registry maps stack/queue; facade updated; behavior identical | T1 + existing stack/queue tests green | T2 | M |
| T4 | Extract `bst.ts` + `avl.ts` | Registry maps bst/avl; identical | T1 + avl/bst tests green | T3 | M |
| T5 | Extract `heap.ts` | Registry maps heap; identical | T1 + heap tests green | T4 | M |
| T6 | Extract `graph.ts`; registry is source of truth | `STRUCTURES`/`OPERATIONS` built from registry; `/stack…/graph` render unchanged | T1 + all logic tests + e2e lab specs green | T5 | M |
| T7 | Content schema (`app/_lib/content/schema.ts`, zod) | Course/Module/Lesson/Section types + validators; all section kinds | `npm run test:logic` parse test of a fixture module passes | T2 | M |
| T8 | Content registry + validation test | `/content/index.ts` loads modules; test enforces unique ids, quiz=5, problems 3-5, `stage.visualizer` resolves | logic test fails on a deliberately-broken fixture, passes on real | T7 | S |
| T9 | Progress store | `load/save/reset`; corruption → backup + reset, never throws | unit tests: valid load, corrupt JSON, bad version, missing key | T7 | M |
| T10 | `useProgress()` hook | SSR-safe (empty until mount); cross-tab `storage` sync | e2e: mark complete, reload, value persists | T9 | S |
| T11 | `StepFrame.lesson` hooks | `withLesson()` helper; frames without `lesson` are unchanged | T1 snapshot byte-identical + new hook test | T2 | S |
| T12 | `/lab` index | Lists all visualizers; links to `/<id>` | e2e: `/lab` lists 6+ and links resolve 200 | T6 | S |
| T13 | `/course` roadmap | Modules render as nodes from content; progress ring; locked/in-progress/done | e2e: `/course` shows modules; axe clean | T8,T10 | M |
| T14 | `/course/[module]` overview | Lesson list + module progress + start | e2e: navigate roadmap → module | T13 | S |
| T15 | Lesson route + layout shell | `/course/[module]/[lesson]` renders sections in order; left nav/center/right rail | e2e: a lesson renders all sections; axe clean | T14,T11 | M |
| T16 | Lesson stage embed | Stage+playback embedded; `?scenario` deep-link; predict checkpoint pauses | e2e: run stage in a lesson; predict gates progress | T15 | M |
| T17 | Code tabs + line sync | cpp/java/python tabs; `highlightLines` syncs to active frame | e2e: switching tab + stepping updates active line | T16 | M |
| T18 | Quiz + completion | 5 MCQs w/ explanations; pass marks lesson complete; progress written | e2e: complete quiz → roadmap shows done | T17 | M |
| T19 | Practice exercises | predict-next-frame, order-steps, fill-blank components | e2e: one of each grades correctly | T16 | M |

### Phase 3 — Design pass

| # | Task | Acceptance | Verify | Deps | Size |
|---|---|---|---|---|---|
| T20 | DESIGN.md tokens + AA | `ash` → `#7c828b`; add completed/in-progress/locked; remove lavender | axe `color-contrast` 0 serious on all routes; typecheck | — | S |
| T21 | Fix D3 aria-label | Frame-dot accessible name contains visible text | axe `label-content-name-mismatch` 0 | T20 | XS |
| T22 | 3D materials/lighting (D4) | Rest nodes dimensional (env/IBL + rim/key); tokens honored | visual check on real device; no perf regression in audit | T20 | M |
| T23 | Landing live hero (D1) | R3F hero (stack→tree→graph) on scroll; Start + progress-aware Continue | e2e: hero canvas present; Continue only with progress; axe clean | T22,T13 | L |
| T24 | Roadmap visual | Animated skill path; progress ring fill | e2e + axe clean | T13 | M |
| T25 | Lesson responsive 375px | Stage first, sticky playback, nav drawer, no overflow | e2e at 375: scrollWidth==375, controls usable | T15 | M |
| T26 | Cmd/Ctrl+K search | Search lessons/patterns; keyboard navigable | e2e: open, type, select, navigate | T8 | M |
| T27 | Keyboard shortcuts | Space play/pause, ←/→ step, `[`/`]` prev/next lesson | e2e keyboard-only lesson | T15 | S |
| T28 | axe sweep green | 0 serious/critical on `/`, `/course`, a lesson, every lab route, 3 widths | `node scripts/audit/capture.mjs` assertions | T20-T27 | M |

### Content — Modules 0-3

| # | Task | Acceptance | Verify | Deps | Size |
|---|---|---|---|---|---|
| T29 | Big-O + call-stack visualizers | `big-o`, `call-stack` in registry; frames + lab routes | logic invariants; e2e route 200 | T6 | L |
| T30 | Module 0 Foundations content | 4 lessons, full anatomy, quiz+problems | content test; e2e play each | T29,T18 | L |
| T31 | Array visualizer + Module 1 | `array` visualizer (pointers/window); 4 lessons | logic + e2e | T30 | L |
| T32 | Linked-list visualizer + Module 2 | singly/doubly/circular; reversal, cycle; 6 lessons | logic + e2e | T31 | L |
| T33 | Module 3 Stacks/queues content | 6 lessons reusing stack/queue/circular/deque | content test + e2e | T32 | L |
| T34 | `verify:snippets` | Compiles/runs every cpp/java/python snippet; CI-ready | `npm run verify:snippets` exits 0 | T30 | M |
| T35 | Perf doc + final M1 pass | `docs/PERF.md` budgets; audit under budget; README/CHANGELOG | audit report; all gates green; deploy + live verify | T28,T34 | M |

### Checkpoints

- **C1 (after T1-T6):** engine split complete, snapshot identical, all logic + e2e lab tests green. Review before content work.
- **C2 (after T7-T19):** course shell, content pipeline, progress, lesson flow work end-to-end for the seed lesson.
- **C3 (after T20-T28):** design pass done; axe 0 serious/critical at 3 widths.
- **C4 (after T29-T35 = M1 done):** Modules 0-3 fully playable; all gates green; deployed; live URL verified with the audit harness; CHANGELOG updated.

## M2 — Modules 4-6 (outline)
Hash visualizer + M4; recursion-tree visualizer + M5; sorting-bars visualizer + M6 (incl. binary-search variants); content tests + e2e per module; axe + perf re-run; deploy.

## M3 — Modules 7-8 (outline)
Trie visualizer; reuse BST/AVL/heap; M7 and M8 content; deploy.

## M4 — Modules 9-10 (outline)
Union-find visualizer; topological sort, Bellman-Ford, Prim, Kruskal, Floyd-Warshall frames; greedy + D&C content; deploy.

## M5 — Modules 11-13 + polish (outline)
DP-table visualizer + M11; segment-tree/Fenwick + KMP + bit-manipulation + M12; capstone pattern map + mock quiz + curated problems + M13; OG image per module, SEO metadata, README rewrite, final perf + a11y pass; deploy.

## Risks tracked
- Engine split drift → C1 snapshot gate.
- Content scope balloon → per-milestone module caps; lessons < 10 min.
- drei `<Html>` perf (T-debt-4) → evaluate in T22.
- WebGL test flakiness → single-worker Playwright; correctness in logic tests.
