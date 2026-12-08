# ADR-0006 — Animation stack: R3F + GSAP/ScrollTrigger; anime.js confined

- Status: accepted
- Date: 2026-12-04

## Context
3D motion is already R3F frame interpolation. 2D motion currently uses anime.js (landing reveal only). The course adds scroll-driven motion (hero morph, roadmap) and richer micro-interactions. Three animation libraries would raise bundle cost and split the mental model.

## Decision
- 3D: React Three Fiber frame interpolation with per-frame camera presets (existing).
- 2D scroll/hero/roadmap: **GSAP + ScrollTrigger** (new dependency, justified here).
- anime.js: stays, limited to the existing UI reveals it already powers; new UI motion prefers CSS or GSAP.
- No third animation library (Framer Motion, Motion One, etc.) without a new superseding ADR.

## Alternatives considered
- **anime.js for scroll**: no first-class ScrollTrigger equivalent; would reimplement scroll math. Rejected.
- **CSS-only**: insufficient for scrubbed, pinned scroll narratives. Rejected.
- **Framer Motion**: primarily React declarative transitions; overlaps GSAP and adds weight. Rejected for now.

## Consequences
- One clear owner per motion domain; bundle grows by GSAP/ScrollTrigger only.
- Every animation must honor `prefers-reduced-motion` with a calm fallback and work with playback speed controls.
