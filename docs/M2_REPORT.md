# M2 — Hashing, recursion and backtracking, sorting and searching

Release branch: [`feat/course-m2`](https://github.com/dineshkadavakuduru-cmd/dsa-playground/tree/feat/course-m2) (merged in [#2](https://github.com/dineshkadavakuduru-cmd/dsa-playground/pull/2)).
Tablet layout hotfix: [#3](https://github.com/dineshkadavakuduru-cmd/dsa-playground/pull/3).
Release destination: [DSA Playground](https://dsa-playground-puce.vercel.app).

## What shipped

| Module | Routes | Lessons |
| --- | --- | ---: |
| 4 — Hashing | `/course/hashing` | 5 |
| 5 — Recursion and backtracking | `/course/recursion-and-backtracking` | 5 |
| 6 — Sorting and searching | `/course/sorting-and-searching` | 9 |

The course now has 39 lessons across 7 modules. Five new labs — `/hash-table`,
`/recursion-tree`, `/backtracking-board`, `/sorting`, and `/counting-array` —
join the 13 existing visualizers, and `/array` gained binary search, lower and
upper bounds, and binary search on the answer.

`/sort-race` is a new seven-lane comparison: bubble, selection, insertion,
merge, Lomuto quicksort, heap, and stable counting sort over four input
presets. Each tick is one counted key comparison or array write; the ranking
describes the selected input only.

The roadmap lists modules 7–13 as coming soon. Browser progress saved in M1
continues to load unchanged: the storage schema is still version 1, so no
migration step or reset was needed.

## Numbers vs. M1

| | M1 | M2 |
| --- | ---: | ---: |
| Course modules | 4 | 7 |
| Guided lessons | 20 | 39 |
| Visualizers | 13 | 18 |
| Compiled snippets | 60 | 117 |
| Logic tests | 116 | 165 |
| Release browser tests (0 retries, 0 skips) | — | 481 |

First Load JS:

| Route | M1 | M2 |
| --- | ---: | ---: |
| Landing | 113 kB | 113 kB |
| Roadmap | — | 138 kB |
| Module | — | 137 kB |
| Lesson | 149 kB | 151 kB |
| Lab | 128 kB | 130 kB |
| Lab index | — | 109 kB |
| New labs (each) | — | 130 kB |
| Sort race | — | 110 kB |
| Shared runtime | 103 kB | 103 kB |

All configured budgets passed. The server-free suite passed 165 logic tests and
all 117 snippets compiled and ran. The release browser run passed 481 tests
with zero retries and zero skips.

## Live verification

The production alias was checked with a Playwright harness at 375px and 1440px:

- 29 routes × 2 widths: HTTP 200, renderer ready, zero horizontal overflow at
  375px, zero serious or critical axe violations, zero console, page, or
  network errors.
- Tablet layout at 768, 1000, and 1023px: the lesson sidebar stays in flow and
  frame buttons receive clicks; at 1024px the sidebar is sticky and clear of
  the stage.
- Interactions: the prediction gate holds the step button until answered, then
  playback advances and returns; a lab run produces one history entry; the Sort
  race "Nearly sorted" preset yields `1, 2, 3, 5, 4, 6, 7, 8`.
- Shared `?scenario=` links restore the committed model and history for
  `/stack` and all five new labs.
- Progress migration: M1-saved localStorage (four completed lessons, a 0.8 quiz
  score, and a partial position) produced Foundations `complete`, Arrays
  `in-progress`, Modules 2–6 `locked`, and Continue →
  `/course/arrays-and-strings/static-and-dynamic-arrays`. Completed lessons,
  quiz scores, and the last lesson id survived a lesson visit. Opening the
  lesson drops `lastPosition.sectionId`, which is pre-existing M1 behavior.

## Decisions

- Keep the M1 progress schema and storage key. M1 payloads load as-is; there is
  no migration path to test because none is needed.
- Share the sort variants between Module 6 and the Sort race, but keep the race
  counters as the only metric and label ticks as comparisons or writes.
- Cap teaching tables where a full structure would be unreadable: rehashing
  uses a capped table, counting sort caps the key range at 16, and array search
  caps inputs at eight values or piles.
- Detach the sorted suffix in the heap-sort tree view rather than re-laying out
  the whole tree each frame.
- Ship a CSS-only tablet fix for the lesson sidebar rather than restructuring
  the lesson grid.

## Independent review

[Content review log](CONTENT_REVIEW.md) records Module 4–6 reviews: 19 lessons,
95 quiz keys, 57 practice keys, 20 prediction gates, and 25 problem links, all
checked against separate reference models and official LeetCode metadata. The
responsive axe sweep found low-contrast code line numbers and a fill-in prompt
that scrolled horizontally on mobile; both are fixed.

## Known limitations

- Recursion-tree frames are exact only through 8 items and full trees through 3.
- N-Queens shows every event up to 4×4 and samples larger boards, though totals
  remain exact.
- Counting sort teaches a key range of at most 16.
- Array search handles at most 8 values or piles.
- Heap sort detaches the sorted suffix, so the tree is not a full heap after
  each extraction.
- The Sort race is capped at 8 single-digit keys; pacing is not a speed
  measurement.

## Skills used

Test-driven development, incremental implementation, performance optimization,
CI/CD and automation, browser testing, frontend UI engineering, Git workflow and
versioning, accessibility engineering, and verification before completion.
