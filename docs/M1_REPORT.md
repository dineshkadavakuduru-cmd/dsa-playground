# M1 — Foundations through stacks and queues

Release branch: [`feat/course-m1`](https://github.com/dineshkadavakuduru-cmd/dsa-playground/tree/feat/course-m1).
Release destination: [DSA Playground](https://dsa-playground-puce.vercel.app).

## What shipped on the branch

| Module | Routes | Lessons |
| --- | --- | ---: |
| 0 — Foundations | `/course/foundations`; Big-O at `/course/foundations/big-o-notation` | 4 |
| 1 — Arrays and strings | `/course/arrays-and-strings` | 4 |
| 2 — Linked lists | `/course/linked-lists` | 6 |
| 3 — Stacks and queues | `/course/stacks-and-queues` | 6 |

`/course` is the roadmap. `/lab` lists 13 free-play visualizers, including
`/big-o`, `/call-stack`, `/array`, `/linked-list`, `/circular-queue`, `/deque`,
and `/monotonic-stack`. The original six direct lab routes and `?scenario=`
links remain supported.

## Numbers vs. baseline

The local production build with all 20 lessons and 13 visualizers measured:

| First Load JS | [Phase 0](AUDIT.md#4-performance-baseline-production-build-local) | Pre-deferral M1 | M1 build |
| --- | ---: | ---: | ---: |
| Landing | 115 kB | 191 kB | 113 kB |
| Lesson route | — | 164 kB | 149 kB |
| Lab route | 132 kB | 136 kB | 128 kB |
| Shared runtime | 103 kB | — | 103 kB |

All configured bundle limits passed. See [performance budgets](PERF.md) for
roadmap and shared-runtime measurements. The server-free suite passed 116
logic tests. All 60 snippets compiled and ran. Dependency audit reported zero
findings after patching Next.js and the affected transitive dependencies.

## Decisions

- Keep Big-O at Module 0 index 1, immediately after the introduction.
- Resolve visualizer engines with per-visualizer dynamic imports. The
  roadmap gets compact module summaries and a lesson gets just its own
  content, outline, and neighboring links from the server.
- Share fixed-capacity slot arithmetic between circular queue and deque,
  while keeping them independently selectable in the lazy registry.
- Report algorithm complexity separately from the cost of retaining
  visualization frames. Preserve the original lab APIs and operation order.

## Independent review

The [content review log](CONTENT_REVIEW.md) lists every reviewed lesson and
its fixes, checked quiz keys, generator evidence, and LeetCode fetch results.

## Skills used

Test-driven development, incremental implementation, performance
optimization, CI/CD and automation, browser testing, frontend UI engineering,
Git workflow and versioning, and verification before completion.
