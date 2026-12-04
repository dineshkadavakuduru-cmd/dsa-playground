# ADR-0008 — Added runtime dependencies: zod, gsap

- Status: accepted
- Date: 2026-12-04

## Context
The course needs (a) runtime validation of typed content and of untrusted persisted progress, and (b) scroll-driven 2D motion for the landing hero and roadmap. The brief forbids adding dependencies without an ADR line explaining why.

## Decision
Add exactly two runtime dependencies:
- **`zod`** (4.6.7) — the schema engine for `docs/COURSE_SPEC.md` §6 (Course>Module>Lesson>Section) and the progress store. Rationale and alternatives: **ADR-0003** (typed TS content), **ADR-0005** (validated localStorage).
- **`gsap`** (3.15.1) — ScrollTrigger for the landing hero and roadmap only. Rationale and scope: **ADR-0006** (animation stack).

No other runtime dependency is added for M1. Test-only tooling (axe-core, Playwright) is unaffected.

## Consequences
- Bundle gains zod (~isomorphic, tree-shakeable per-schema) and gsap core + ScrollTrigger (lazy-loaded with the landing/roadmap chunks).
- Both are widely used, actively maintained, and have no native install scripts (the `unrs-resolver` install-script warning comes from a transitive dev dependency, not from these).
- Reversing either decision requires superseding ADR-0003/0005/0006.
