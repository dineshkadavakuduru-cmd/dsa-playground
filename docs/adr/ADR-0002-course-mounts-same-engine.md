# ADR-0002 — The course mounts the same engine; lab routes stay

- Status: accepted
- Date: 2026-12-04

## Context
The existing 6 structures are served by `app/[structure]/page.tsx` + `structures.ts` and are already correctness-tested. The course needs to embed the same visualizations without forking behavior or duplicating the stage.

## Decision
The course imports the same engine (registry + `StepFrame[]` + `StageCanvas`). Lab routes (`/stack`…`/graph`, including `?scenario=`) are preserved as free-play. `/lab` becomes an index alias. No second visualization implementation is created.

## Alternatives considered
- **Separate course visualizer**: rejected — two sources of truth for the algorithms, drift risk, double maintenance.
- **Rewrite engine for the course**: rejected — throws away tested, correct behavior.

## Consequences
- One correctness surface (logic tests) covers both lab and course.
- Lesson stages are thin wrappers that pick a visualizer + scenario and add `StepFrame.lesson` hooks.
- Any engine change must keep both surfaces green.
