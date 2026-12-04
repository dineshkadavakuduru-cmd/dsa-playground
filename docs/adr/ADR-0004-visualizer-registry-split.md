# ADR-0004 — Split structures.ts into per-visualizer modules behind a registry

- Status: accepted
- Date: 2026-12-04
- Supersedes: none

## Context
`app/_lib/structures.ts` is 1,923 lines and owns 6 visualizers, shared node/edge builders, and the public contract. Adding array, linked list, hash, sorting, recursion, DP, trie, union-find, and big-o visualizers into it is the main scaling risk (audit D6/T-debt-1).

## Decision
Extract each structure into `app/_lib/visualizers/<id>.ts` implementing a shared `Visualizer<Model>` interface. A `registry.ts` is the only place structures are registered. `app/_lib/structures.ts` becomes a thin facade re-exporting `STRUCTURES`, `OPERATIONS`, `createInitialModel`, `executeOperation`, `initialFrames` and the public types, so existing imports and the `[structure]` route keep working unchanged.

Process is regression-first (TDD): before the split, snapshot every structure's frames (titles, narrations, pseudocode, model after each op) into a test; after the split those assertions must pass unchanged. A non-empty diff is a failure.

## Alternatives considered
- **Leave as a monolith, append**: rejected — unbounded file growth, high merge/agent friction, one file changes for every reason (Divergent Change).
- **Extract only shared helpers, keep one op file**: rejected — still one file per concern-less aggregate.

## Consequences
- New structures are additive files; the registry is the single integration point.
- The facade keeps the blast radius of the refactor at zero for callers.
- Snapshot tests become the regression guard for all future engine work.
