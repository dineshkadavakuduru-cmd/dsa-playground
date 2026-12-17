# COURSE SPEC — DSA Playground → complete DSA course

Status: approved-by-brief (autonomous execution; user opted out of questions)
Date: 2026-12-04
Owner: autonomous build
Source of truth for: what we build, why, and how we know it is done.
Companion docs: `docs/AUDIT.md` (Phase 0), `docs/TASKS.md` (task list), `docs/adr/` (decisions).

## 1. Objective

A learner who knows nothing about data structures starts at Lesson 1 and finishes at advanced topics plus interview patterns, entirely on this site, learning by seeing and doing.

- User: a self-taught developer or CS student preparing for coursework/interviews.
- Success: the learner can, in one sitting, pick a lesson, watch the structure animate, predict the next step, read line-synced code in three languages, pass a quiz, and see progress persist on reload. Every existing lab route still works as free-play.
- Site success: landing shows a live 3D hero and a progress-aware "Continue"; the roadmap shows locked/in-progress/done; a lesson is fully usable at 375px; a11y and perf gates pass.

## 2. Non-goals and anti-goals

Non-goals: no accounts/backend; no payments; no social features; no user-authored content; no mobile native app.
Anti-goals (a failure even if it "works"): an animation that shows something algorithmically wrong; a lesson that pads with filler; acid-lime used for anything other than the active state; a broken `/stack`…`/graph` or `?scenario=` URL; a third animation library without an ADR.

## 3. Tech stack and commands

Unchanged stack: Next 15.5.24 (App Router), React 19.3.1, @react-three/fiber 9.8.2, drei 10.7.9, three 0.180.0, animejs 3.2.2, Tailwind 3.4.17, TS 5.7, Playwright 1.64.1.
New dependency (single, ADR-0006): `gsap` (ScrollTrigger) for the landing hero + roadmap 2D scroll motion. Content/schema uses `zod` (ADR-0003). No other runtime deps without an ADR.

```
Dev:      npm run dev
Build:    npm run build            # prebuild runs scripts/check-three-stack.mjs
Typecheck npm run typecheck
Lint:     npm run lint
Logic:    npm run test:logic       # server-free algorithm invariants
E2E:      npm run test:e2e         # browser (Playwright)
Snippets: npm run verify:snippets  # NEW: compile/run C++/Java/Python in /content
Audit:    node scripts/audit/capture.mjs   # real-Chromium route sweep + axe
```

## 4. Capability map

| Module id | Responsibility | Depends on |
|---|---|---|
| engine-registry | Split `structures.ts` into `app/_lib/visualizers/<id>.ts` behind a registry; routes behave identically; add `VisualizerId` | — |
| design-system | Extend `design/DESIGN.md` tokens (completed/locked/in-progress, AA `ash`); fix D1-D4 | — |
| content-schema | Typed Course>Module>Lesson>Section + zod validators; `/content` data | engine-registry |
| progress-store | Versioned zod-validated localStorage progress; graceful reset | content-schema |
| lesson-hooks | Optional `StepFrame.lesson` (predict, checkpoint, highlightLines) | engine-registry |
| lab-alias | `/lab` index + deep links; keep old routes | engine-registry |
| lesson-shell | `/course/[module]/[lesson]`, stage embed, playback, code tabs, quiz | content-schema, engine-registry, progress-store, lesson-hooks |
| roadmap | `/course` roadmap + progress ring; `/course/[module]` overview | content-schema, progress-store |
| landing | Live R3F hero + progress-aware Continue | design-system, engine-registry, progress-store |
| new-visualizers | array, linked-list, hash, sorting, recursion, DP, trie, union-find, big-o | engine-registry |
| search | Cmd/Ctrl+K lesson/pattern search | content-schema |
| verify-snippets | Compile/run every code snippet once | content-schema |
| curriculum | Modules 0-13 lesson content | content-schema, new-visualizers |

Build order: engine-registry → design-system, content-schema → progress-store, lesson-hooks → lab-alias → lesson-shell → roadmap, landing → new-visualizers → curriculum (M1 ships Modules 0-3) → search, verify-snippets.

## 5. Curriculum

Ordered modules. M1 ships 0-3 fully; M2 ships 4-6; M3 ships 7-8; M4 ships 9-10; M5 ships 11-13 + polish.

| # | Module | Lessons (titles) | New visualizer |
|---|---|---|---|
| 0 | Foundations | What DSA is · memory model · Big-O (growth curves) · recursion basics | big-o curve, call-stack |
| 1 | Arrays and strings | static/dynamic arrays · two pointers · sliding window · prefix sums | array + pointers/window |
| 2 | Linked lists | singly · doubly · circular · reversal · fast/slow · cycle detection | linked list |
| 3 | Stacks and queues | stack · queue · circular queue · deque · monotonic stack · applications | reuse stack/queue |
| 4 | Hashing | hash functions · chaining · open addressing · load factor and rehashing · sets/maps, frequency counts and two-sum | hash table |
| 5 | Recursion and backtracking | recursion trees and memoization · subsets · permutations · N-Queens · choose/explore/un-choose | recursion tree, backtracking board |
| 6 | Sorting and searching | bubble · selection · insertion · merge · quick · heap · counting · binary search and bounds · search on the answer | sorting bars, counting array, reused heap tree and array |
| 7 | Trees | binary tree · traversals · BST · AVL · Trie | reuse bst/avl; trie |
| 8 | Heaps and priority queues | min-heap · heap sort · top-K | reuse heap |
| 9 | Graphs | representations · BFS · DFS · topological sort · Dijkstra · Bellman-Ford · Prim · Kruskal · union-find · Floyd-Warshall | reuse graph; union-find |
| 10 | Greedy and divide & conquer | greedy choice · intervals · D&C templates | reuse array/big-o |
| 11 | Dynamic programming | memo vs tabulation · 1D · 2D · knapsack · LCS · grid DP | DP table |
| 12 | Advanced | segment tree · Fenwick · KMP · bit manipulation | (optional) segtree/fenwick |
| 13 | Capstone | interview pattern map · mock quiz · curated problem list | reuse |

### M2 stage limits

- Hashing draws five chaining buckets and at most six chained keys. Linear
  probing starts at five slots and can rebuild into ten. Map examples take
  up to eight input keys. These are teaching limits rather than library limits.
- Recursion-tree traces every choice for up to three distinct list items and
  reports exact counts for four through eight. Fibonacci traces support
  indices 0–6. The board traces every event through 4×4 and samples the first
  20 events and first solution for sizes 5×5–8×8 while counting every solution.
- Sorting labs accept up to 16 values; counting sort needs an integer range
  of at most 16 keys. The Sort race uses the same 2–8 keys (0–9) in all lanes.
  This keeps the seven lanes readable at 375px. The array's sorted search
  variants and search on the answer show at most eight values or piles.

### M3 stage limits

- Tree, BST, AVL, and traversal traces show up to 15 nodes; the
  traversal view plays the full trace for up to 15 nodes and labels the
  live stack/queue and output sequence for every frame. Larger sample inputs
  are reported without animation.
- Tries accept keys of 1–8 lowercase a–z letters, with a 32-node scene cap;
  input is rejected with a held frame beyond the cap. The a–z alphabet is a
  teaching simplification.
- AVL rotation demos show a small balanced tree of up to 11 nodes and
  animate all four rotation cases. Delete rotation cascades are counted
  exactly for up to 11 nodes.
- Heap dual view shows up to 15 array values (0-based indexing) and animates
  insert sift-up, extract sift-down, and bottom-up build-heap. Top-K and
  running-median examples accept at most 16 values and report counted
  operations; they do not re-teach heap sort from Module 6.
- Every cap, truncation, or sampling is stated in the lesson UI and
  narration, and new stage state is labeled in text.

## 6. Lesson schema (typed content, zod-validated)

Content is typed TS in `/content`, never hardcoded in components.

```ts
// app/_lib/content/schema.ts (zod-first; types inferred)
export const Course = z.object({ id, version, title, description, modules: z.array(Module) });
export const Module = z.object({ id, index, title, blurb, tags: z.array(z.string()).default([]), lessons: z.array(Lesson) });
export const Lesson = z.object({
  id, moduleId, index, title,
  minutes: z.number(),                 // target < 10
  hook: Prose,                         // why it exists + real-world use
  concept: z.array(Section),           // explainer + prose
  visualize: StageSection,             // embedded guided stage
  code: CodeSection,                   // pseudocode + cpp/java/python
  complexity: ComplexitySection,       // with justification
  pitfalls: z.array(z.string()),
  practice: z.array(PracticeExercise),
  quiz: z.array(QuizQuestion).length(5),
  problems: z.array(Problem),          // 3-5 links, tagged
  recap: z.array(z.string()),
  next: z.string().optional(),         // next lesson id
});
```

Section kinds (discriminated union): `prose`, `explainer` (animated SVG), `stage`, `code`, `complexity`, `pitfalls`, `practice`, `quiz`, `problems`, `recap`.
Practice kinds: `predict-next-frame`, `order-steps`, `fill-blank`.
Problem: `{ title, url, difficulty: 'easy'|'medium'|'hard', pattern: string }`.

## 7. StepFrame extension (backwards compatible)

All new fields optional; existing frames stay valid.

```ts
type StepFrame = {
  /* existing required fields unchanged */
  lesson?: {
    predict?: { prompt: string; options: string[]; answer: number; explain: string };
    checkpoint?: { id: string; label: string };
    highlightLines?: { pseudocode?: number[]; code?: Partial<Record<'cpp'|'java'|'python', number[]>> };
  };
};
```

Rules: add via a helper `withLesson(frame, lesson)` in `lesson-hooks`, never by mutating frame generators' contracts. Unit test asserts a frame with no `lesson` is byte-identical to before the change.

## 8. Visualizer contract and registry

```ts
// app/_lib/visualizers/types.ts
interface Visualizer<M> {
  id: VisualizerId;
  label, short, description, complexityFor(model): string;
  initialModel(seed?): M;
  ops: OperationDefinition[];
  run(model: M, op: string, input: string): OperationResult;  // StepFrame[] + next model
  initialFrames(model: M): StepFrame[];
}
```

`app/_lib/structures.ts` becomes a thin facade re-exporting from the registry so every current import keeps working:
`STRUCTURES`, `OPERATIONS`, `createInitialModel`, `executeOperation`, `initialFrames`, and the types (`StepFrame`, `StructureKind`, …).

Registry `app/_lib/visualizers/registry.ts` maps `StructureKind` → Visualizer and is the only place new structures are added.

## 9. Content pipeline and storage

- Course content modules: `/content/<course>/index.ts` importing per-module files. Validated at build/test time and at request time in a server component; a failed parse throws in dev and is logged + returns 404 in prod.
- Progress store (`app/_lib/progress/store.ts`):
  - key `dsa-course-progress`; `version: 1`; zod-validated on load.
  - on corruption: copy raw value to `dsa-course-progress.backup`, reset to empty, never throw.
  - shape: `{ version, completedLessons: Record<id,{completedAt,score}>, quizScores: Record<id,number>, lastPosition: {lessonId, sectionId?} | null, streak: {count, lastActiveDate} }`.
  - API: `load()`, `markComplete(id, score)`, `setPosition(...)`, `reset()`, plus a `useProgress()` hook that is SSR-safe (returns empty until mounted) and cross-tab via `storage` event.
- No backend, no accounts.

## 10. Routes

| Route | Purpose |
|---|---|
| `/` | Landing: live R3F hero (stack→tree→graph), "Start course", progress-aware "Continue" |
| `/course` | Roadmap: modules as nodes (locked/in-progress/done) + overall progress ring |
| `/course/[module]` | Module overview: lesson list, module progress |
| `/course/[module]/[lesson]` | Lesson |
| `/lab` | Lab index (all visualizers) |
| `/<structure>` | Existing free-play lab routes, unchanged; plus new visualizer routes |
| `?scenario=` | Preserved on all lab routes; lesson stages may deep-link scenarios too |

## 11. UX flows

- First visit `/`: hero animates; "Start course" → `/course`; "Continue" hidden until progress exists.
- Roadmap → module → lesson. Lesson sections top-to-bottom in the fixed order (Hook → Concept → Visualize → Code → Complexity → Pitfalls → Practice → Quiz → Problems → Recap/Next).
- Lesson: left = lesson nav + progress; center = content + 3D stage; right = narration/pseudocode/code tabs. At ≤768px it stacks with the stage first and sticky playback controls; nav becomes a drawer.
- Keyboard: Space play/pause, ←/→ step, `[`/`]` prev/next lesson, Cmd/Ctrl+K search, Esc close.
- Completion: finishing quiz + recap marks the lesson complete (restrained confirmation, no confetti); roadmap updates.

## 12. Animation spec

- 3D stays R3F frame interpolation with per-frame camera presets. Add eased node enter/exit, pointer travel along edges, swap arcs in sorting, AVL rotation choreography, pulse on compared nodes.
- 2D/scroll: keep anime.js where it already exists; use GSAP + ScrollTrigger ONLY for the landing hero and roadmap. No third library without an ADR (ADR-0006).
- Animated SVG explainers for concepts (pointer movement, Big-O curves drawing in, memory layout).
- Micro-interactions: button press, checkpoint success/fail, progress-ring fill, lesson-complete moment.
- `prefers-reduced-motion`: every animation has a calm fallback; playback speed works everywhere.
- Performance: one live WebGL canvas at a time; dynamic-import all canvases; DPR clamped to 1.5; dispose geometries/materials on unmount; 60fps target on mid-range phone.

## 13. Design tokens to add (design/DESIGN.md is authoritative)

- `--color-ash` 3.45:1 → **`#7c828b`** (5.15:1 on `#08090a`, AA for normal text). Keeps the muted tier; do not change `fog`/`mist`.
- Progress states (not actions, so not acid): `completed = --color-pulse #27a644`, `in-progress = --color-signal #02b8cc`, `locked = --color-smoke #383b3f`.
- Acid-lime remains ACTIVE-state only.
- Remove unused `lavender #8b5cf6` (anti-slop).
- D4 materials: add an environment/IBL (drei `<Environment preset>` or a cheap gradient) + rim/key light so rest nodes read as dimensional, not flat; keep palette token-bound.

## 14. Accessibility

- WCAG AA contrast for all text (fix D2).
- Visible focus everywhere (already present via `:focus-visible`).
- Every lesson section has an implicit heading and landmark; narration region is `aria-live="polite"`.
- Canvas has a text alternative: the narration + array/edge overlay is exposed (visually-hidden summary per frame).
- Frame-dot buttons: accessible name must contain visible text (fix D3).
- Keyboard-only lesson completion works; reduced-motion honored.
- axe-core: 0 serious/critical violations on `/`, `/course`, a lesson, and every lab route.

## 15. Performance budgets (documented and enforced)

- Landing LCP < 2.5s on throttled 4G; CLS < 0.1.
- First-load JS: `/` ≤ 130 kB; lesson route ≤ 180 kB gzip (three stays lazily loaded).
- One WebGL context alive at a time; no CLS from canvas mount.
- Per-route JS budget recorded in `docs/PERF.md`; regressions flagged by `scripts/audit`.

## 16. Testing strategy and gates

- Unit/logic (server-free, `test:logic`): every frame generator against invariants + reference impls (heap property, BST in-order sorted, AVL |bf|≤1, Dijkstra vs brute force, sorts sorted, DP vs brute force). Existing 38 must stay green.
- Regression-first for the engine split: snapshot each structure's frames (titles, narrations, pseudocode, model) before the split; the same assertions must pass after, proving identical behavior.
- Content: zod parse of every lesson; uniqueness of ids; every `stage.visualizer` resolves in the registry; quiz length = 5; problems 3-5.
- Snippets: `verify:snippets` compiles/runs each cpp/java/python snippet once.
- E2E (`test:e2e`): complete a lesson end-to-end; progress persists after reload; keyboard-only flow; reduced-motion; 375px viewport; lab routes + `?scenario=` still work.
- `npm run lint`, `npm run typecheck` green. `npm audit` clean; no secrets; localStorage input validated.
- Git: feature branch per milestone, conventional commits, one commit per task; update `CHANGELOG.md`; link tests in the message.

## 17. Boundaries

- Always: run `test:logic` + `typecheck` before commits; keep existing routes working; validate untrusted persisted input.
- Ask first (unavailable in goal mode → decide + ADR): adding a dependency; changing CI; schema changes that would break `?scenario=`.
- Never: break `/stack`…`/graph` or `?scenario=`; commit secrets; delete failing tests to get green; use purple/gradients/emoji per anti-slop.

## 18. Acceptance criteria per milestone

- **M1 (this milestone):** Phases 0-3 done; registry split with identical behavior (snapshot tests); content + progress + course routes live; Modules 0-3 fully playable; D1-D4 fixed; **no axe serious/critical on `/`, `/course`, a lesson, and every lab route**; all gates green; deployed and verified live.
- **M2:** Modules 4-6 + their visualizers; gates green; deployed.
- **M3:** Modules 7-8; deployed.
- **M4:** Modules 9-10; deployed.
- **M5:** Modules 11-13 + OG-per-module, SEO, README rewrite, final perf/a11y pass; deployed.

## 19. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Engine split changes frame output subtly | High | Snapshot tests captured BEFORE the split; diff must be empty |
| drei `<Html>` labels hurt mobile perf / dev noise | Med | Evaluate troika/`Text` sprite labels in M1 design pass (T-debt-4) |
| GSAP + anime.js coexist confusingly | Med | Clear ownership per ADR-0006: GSAP=scroll/hero/roadmap, anime.js=existing UI only |
| Content volume balloons scope | High | Cap every lesson < 10 min; ship modules per milestone, not all at once |
| WebGL test flakiness (shared SwiftShader) | Med | Keep single-worker Playwright; logic tests carry correctness |

## 20. Open questions (auto-decided; recorded as ADRs)

1. Content format: TS modules vs MDX → **TS modules + zod** (ADR-0003).
2. Progress storage: localStorage only, no backend → **ADR-0005**.
3. Engine split shape → **registry of visualizer modules** (ADR-0004).
4. Course route shape → **/course/[module]/[lesson]** keeping lab at old routes + /lab (ADR-0002/0007).
5. Animation library policy → **R3F + GSAP/ScrollTrigger; no third lib** (ADR-0006).
