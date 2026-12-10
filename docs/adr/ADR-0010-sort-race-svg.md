# ADR-0010 — Sort race draws shared engine traces in SVG

- Status: accepted
- Date: 2026-12-08

## Context

Seven simultaneous lanes would require either seven WebGL canvases or a
separate multi-viewport WebGL renderer. Neither is needed for indexed bars.

## Decision

The race renders SVG bars and DOM counters from the same lazy-loaded
instrumented sorting engines used by the labs. Each unfinished lane performs
one counted key-order comparison or array write per shared tick. This splits
swaps into two writes and omits presentation-only frames and setup work.
The final ranking uses comparisons plus writes on the current input; tied
lanes share rank, and no runtime inference is made. The input is capped at
eight single-digit keys so each lane's labels fit at 375px.
Play is opt-in, and reduced motion snaps bars to
each state. The race creates zero WebGL contexts and adds no dependency.

## Alternatives considered

- Separate algorithms in the race: rejected because counts and pivot or tie
  behavior could drift from the lessons.
- Render every lane in the existing 3D stage: rejected because concurrent
  WebGL contexts compete for mobile resources.
- Canvas 2D: viable, but SVG simplifies responsive layout and labeled states
  without a resize and redraw loop.
