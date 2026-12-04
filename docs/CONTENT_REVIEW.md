# Content review log

Independent fact-check of the Module 0 "Big-O notation" lesson
(`content/dsa/module-00-foundations.ts`, lesson id `big-o-notation`) against the
real `big-o` visualizer output (`app/_lib/visualizers/big-o.ts`) and the live
web. I did not author the checked content.

## Method

- Ran the generator directly:
  `npx tsx -e "import {createInitialModel,executeOperation} from './app/_lib/visualizers/all'; const m=createInitialModel('big-o'); const r=executeOperation('big-o',m,'compare',''); for(const f of r.frames) console.log(f.title, f.nodes.map(n=>n.detail).join(','));"`
- Read `app/_lib/visualizers/big-o.ts`, `shared.ts`, `all.ts`, `manifest.ts`,
  `app/_lib/content/schema.ts`, `app/_components/course/LessonStage.tsx`, and
  `docs/COURSE_SPEC.md` §6/§12.
- Fetched each LeetCode URL with the web fetch tool; for the one that returned a
  bot-block status, re-verified with the `/description/` URL and the public
  GraphQL endpoint.
- Cross-checked the visualizer against the independent reference implementation
  pinned in `tests/big-o-logic.spec.ts`.

## O(log n) ground truth (n = 1..6)

`big-o.ts:29` computes O(log n) as `Math.max(1, Math.ceil(Math.log2(n + 1)))`.
Generator output for n = 1..6 is **1, 2, 2, 3, 3, 3**. Every plotted value is the
**ceiling (rounded up)** integer; the true `log2(n)` is 0, 1, 1.585, 2, 2.322,
2.585, so the plotted value is rounded up for every n except the exact powers of
two (n=1 gives log2(2)=1 and n=3 gives log2(4)=2 under the n+1 formula).

## Findings

| Lesson | Item | Finding | Evidence | Fix applied |
|---|---|---|---|---|
| big-o-notation | O(log n) rounding honesty | The lesson text and the generated frame narration never disclosed that the plotted O(log n) count is a rounded-up integer, not the true log. | Generator compare frame `O(log n) / logarithmic` = `1,2,2,3,3,3`; source `big-o.ts:29`; narration is "O(log n) does only a little more work each time n doubles. Each sphere marks the work at one input size n." (no rounding note). | Appended one sentence to the `big-o-curve` caption: the chart plots whole-number operation counts, so its O(log n) value is rounded up at inputs that are not powers of two. |
| big-o-notation | Quiz q1 answer key | No mismatch. Correct option index 1 ("How work grows as the input size grows"). | Standard Big-O definition; stored `answer: 1`. Distractors all false. | none |
| big-o-notation | Quiz q2 answer key | No mismatch. Correct option index 2 ("O(log n)"). | Among O(n²), O(n), O(log n), O(2ⁿ) the slowest-growing is O(log n); stored `answer: 2`. | none |
| big-o-notation | Quiz q3 answer key | No mismatch. Correct option index 1 ("O(n²)"). | 3n² + 100n + 7 keeps 3n²; stored `answer: 1`. | none |
| big-o-notation | Quiz q4 answer key | No mismatch. Correct option index 2 ("O(n)"). | Only linear work doubles when n doubles; stored `answer: 2`. | none |
| big-o-notation | Quiz q5 answer key | No mismatch. Correct option index 1 ("The work does not grow with n"). | O(1) means work independent of n; stored `answer: 1`. The distractor "It uses constant memory" is not implied by O(1) time and is not correct in this context. | none |
| big-o-notation | complexity.lines O(1) | Correct. | "same for one element or a million"; standard. | none |
| big-o-notation | complexity.lines O(log n) | Correct and does not overstate. | "discards half of what remains"; standard binary-search-style reasoning. | none |
| big-o-notation | complexity.lines O(n) | Correct. | "double n and the work doubles"; standard linear growth. | none |
| big-o-notation | complexity.lines O(n²) | Correct. | "every ordered pair ... n × n"; standard quadratic growth. | none |
| big-o-notation | Stage complexity strings | Correct. | Frame complexities are `O(1)`, `O(log n)`, `O(n)`, `O(n^2)`, and the combined/initial string is `O(1) < O(log n) < O(n) < O(n^2)`. Matches generator and standard ordering. | none |
| big-o-notation | Problem: Contains Duplicate | Resolves; title and difficulty match. | Fetch HTTP 200, page title "Contains Duplicate - LeetCode", problem #217, badge "Easy". Stored title "Contains Duplicate", difficulty "easy". | none |
| big-o-notation | Problem: Two Sum | Resolves; title and difficulty match. Plain fetch was bot-blocked, verified two other ways. | Plain fetch returned HTTP 403; `/problems/two-sum/description/` returned HTTP 200 with title "Two Sum - LeetCode", problem #1, badge "Easy"; GraphQL `question(titleSlug:"two-sum")` returned `{questionId: "1", title: "Two Sum", difficulty: "Easy"}`. Stored title "Two Sum", difficulty "easy". | none |
| big-o-notation | Problem: Move Zeroes | Resolves; title and difficulty match. | Fetch HTTP 200, page title "Move Zeroes - LeetCode", problem #283, badge "Easy". Stored title "Move Zeroes", difficulty "easy". | none |
| big-o-notation | Practice predict-flat-curve | Correct. | Answer index 0 ("O(1)"); the O(1) curve stays flat. | none |
| big-o-notation | Practice order-growth-rates | Correct. | `answer: [1, 3, 2, 0]` maps steps to O(1), O(log n), O(n), O(n²) — slowest to fastest. | none |
| big-o-notation | Practice fill-drop-constants | Correct. | 3n + 20 = O(n); stored `answer: "n"`. | none |
| big-o-notation | Predict checkpoint (stage predict at frame 2) | Correct; predicts real output. | Compare frames are index 0=O(1), 1=O(log n), **2=O(n)**, **3=O(n²)**; frame 3 contains n=6 → 36 (`1,4,9,16,25,36`). `LessonStage.tsx:90` gates on 0-based `frameIndex`. Answer index 2 ("36"). | none |

## Verified correct

- O(log n) frame values (1,2,2,3,3,3), O(1) (all 1), O(n) (1..6), O(n²)
  (1,4,9,...,36) — all consistent with `tests/big-o-logic.spec.ts`.
- All 5 quiz answer keys and their distractors.
- All 4 `complexity.lines` entries and all stage complexity strings.
- All 3 LeetCode links resolve with matching title and difficulty.
- All 3 practice exercise answers.
- The stage predict checkpoint at frame 2 predicts the real frame-3 value (36).

## Result

One discrepancy found and fixed (O(log n) rounding honesty). All other checked
items were verified correct.
