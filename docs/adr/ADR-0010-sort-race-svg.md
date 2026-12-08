# ADR-0010 — Sort race draws shared engine traces in SVG

- Status: accepted
- Date: 2026-12-08

## Context

Seven simultaneous lanes would require either seven WebGL canvases or a
separate multi-viewport WebGL renderer. Neither is needed for indexed bars.

## Decision

The race renders SVG bars and DOM counters from the same lazy-loaded
instrumented sorting engines used by the labs. Each lane advances one trace
frame per shared tick and holds its last frame after finishing. Frame counts
and timings are teaching aids: comparisons, swaps, and writes are the
algorithmic measurements. Play is opt-in, and reduced motion snaps bars to
each state. The race creates zero WebGL contexts and adds no dependency.

## Alternatives considered

- Separate algorithms in the race: rejected because counts and pivot or tie
  behavior could drift from the lessons.
- Render every lane in the existing 3D stage: rejected because concurrent
  WebGL contexts compete for mobile resources.
- Canvas 2D: viable, but SVG simplifies responsive layout and labeled states
  without a resize and redraw loop.
