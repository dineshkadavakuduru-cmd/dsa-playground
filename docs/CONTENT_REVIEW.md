# Content review log

For future modules, apply the [authoring and fact-check checklist](CONTENT_GUIDE.md) to every lesson before recording findings here.

## Module 0 — Big-O notation (template)

A reviewer who did not write or edit the lesson checked its quiz, practice,
complexity claims, stage frames, and practice links against the actual generator
and LeetCode. The review included an independent recheck of the original
rounding note.

### Findings and fixes

| Finding | Fix |
| --- | --- |
| The stage plotted rounded `log₂(n + 1)` values, but the caption attributed rounding to whether `n` was a power of two. The stage pseudocode omitted the ceiling and its narration omitted the rounding. | The caption, pseudocode, and logarithmic frame narration now state the calculation explicitly. Added a regression assertion for the displayed values, plotted height, pseudocode, and narration. |
| Quiz q3 accepted `O(n²)` but also listed `O(n³)`, a valid looser upper bound. | Asked for the tightest listed bound. The key remains `O(n²)`. |
| Some explanations treated Big-O classes as exact operation counts. | Defined Big-O as an upper bound and separated the four representative curves from general bounds; made q2 and q5 precise and gave a concrete best/worst-case example. |

### Evidence

- For `n = 1…6` the actual logarithmic values are `1, 2, 2, 3, 3, 3`.
  The stage plots `max(1, ceil(log₂(n + 1)))`, equivalent to
  `floor(log₂(n)) + 1` at positive integer `n`. The ceiling only leaves
  `log₂(n + 1)` unchanged when **`n + 1`** is a power of two (such as
  `n = 3`). At `n = 4` the plotted value is `3`, even though `log₂(4) = 2`;
  at `n = 5` the plotted value is also `3`, scaled to height
  `-2 + (3 / 36) × 4` on the shared axis. Doubling `6` to `12` takes the
  plotted count from `3` to `4`.
- The constant, linear, and quadratic examples plot `1`, `n`, and `n²`,
  respectively. A single pass with constant work per item is linear; two
  full nested passes are quadratic. Repeatedly discarding half the remaining
  input takes logarithmically many steps.
- Quiz keys q1–q5, zero-based: `1, 2, 1, 2, 1`. Practice answers:
  `O(1)`, `[1, 3, 2, 0]`, and `n`. The checkpoint on the linear frame
  predicts the next frame's `36` operations at `n = 6`.
- The reviewer performed a GET for each exact URL below and verified its
  title, slug, and difficulty using LeetCode's problem metadata. All three
  exact URLs appeared in LeetCode's official problem sitemap.

| Canonical URL | Problem and difficulty | Page GET |
| --- | --- | --- |
| <https://leetcode.com/problems/contains-duplicate/> | #217 Contains Duplicate — Easy | 200 |
| <https://leetcode.com/problems/two-sum/> | #1 Two Sum — Easy | 403 bot challenge; `/description/` returned 200 and official GraphQL returned the matching metadata |
| <https://leetcode.com/problems/move-zeroes/> | #283 Move Zeroes — Easy | 200 |

## Module 0 — Remaining Foundations lessons

The same independent reviewer ran each stage generator, checked every quiz
and practice key, and performed a GET against each of the nine problem URLs
below. All exact URLs appeared in the official problem sitemap and matched
the official GraphQL problem title, slug, number, and difficulty.

| Lesson | Quiz keys (zero-based) | Findings and fixes |
| --- | --- | --- |
| What is a data structure? | `1, 2, 2, 1, 2` | The prediction showed the wrong starting stack and appeared after the answer. It now uses the actual `[12, 7, 19]` seed and appears before the push, with a note on how the drawing marks the logical top. Qualified resizing, pop/peek, and underflow, and scoped cheap linked insertion to a known location. |
| The memory model | `1, 2, 2, 1, 1` | The stage walked four cells for a supposed direct read. The new `index` operation computes the address then highlights only slot 3 (`4`), with matching highlights and a checkpoint on the computation. Distinguished Python reference slots and language-specific bounds behavior, and gave the ordering exercise a single dependency-driven order. |
| Recursion and the call stack | `1, 2, 1, 1, 2` | The code used `n <= 1` while the stage and quiz used `n == 0`. The code and exercises now match the stage, which calls `4 → 3 → 2 → 1 → 0` and returns `1, 1, 2, 6, 24`; peak depth is `n + 1`, with `n` non-base multiplications. Corrected the factorial equality, qualified the arithmetic cost model, and scoped repeated work to branching recursion and overflow to recursion that keeps adding frames. |

| Canonical URL | Problem and difficulty | Page GET |
| --- | --- | --- |
| <https://leetcode.com/problems/valid-parentheses/> | #20 Valid Parentheses — Easy | 403 bot challenge |
| <https://leetcode.com/problems/min-stack/> | #155 Min Stack — Medium | 200 |
| <https://leetcode.com/problems/evaluate-reverse-polish-notation/> | #150 Evaluate Reverse Polish Notation — Medium | 403 bot challenge |
| <https://leetcode.com/problems/remove-duplicates-from-sorted-array/> | #26 Remove Duplicates from Sorted Array — Easy | 403 bot challenge |
| <https://leetcode.com/problems/merge-sorted-array/> | #88 Merge Sorted Array — Easy | 403 bot challenge |
| <https://leetcode.com/problems/squares-of-a-sorted-array/> | #977 Squares of a Sorted Array — Easy | 403 bot challenge |
| <https://leetcode.com/problems/fibonacci-number/> | #509 Fibonacci Number — Easy | 403 bot challenge |
| <https://leetcode.com/problems/climbing-stairs/> | #70 Climbing Stairs — Easy | 403 bot challenge |
| <https://leetcode.com/problems/powx-n/> | #50 Pow(x, n) — Medium | 403 bot challenge; `/description/` returned 200 |

## Module 1 — Arrays and strings

An independent reviewer ran the four stages, checked all quiz, practice, and
checkpoint keys, and compiled and ran the four examples in all three
languages. The reviewer fetched the exact URL in each lesson; all 12 returned
HTTP 200 and matched title, slug, and difficulty. Plus One and Find Pivot
Index intermittently triggered a bot challenge on a repeat GET; the exact
URLs also returned 200 and official alternative paths confirmed their metadata.

| Lesson | Quiz keys (zero-based) | Findings and fixes |
| --- | --- | --- |
| Static and dynamic arrays | `2, 0, 1, 3, 2` | Aligned the frame-0 highlight to the old length rather than an invisible resize; made the fill-first practice order explicit and the tight amortized bound `Θ(1)`. |
| Two pointers | `1, 3, 0, 2, 3` | Initialized the pseudocode counter, clarified that the counting scan visits all distinct pairs and that meeting at the center ends comparisons, and removed an ambiguous space distractor. Made the C++ example compile on the repository's local compiler. |
| Sliding window | `0, 2, 3, 1, 2` | Replaced per-frame resumming with rolling updates; illustrated the sums `16, 15, 20, 12` and best-so-far totals `16, 16, 20, 20`. Tightened quiz wording and made the fill answer unambiguous. |
| Prefix sums | `2, 1, 0, 3, 2` | Added a query frame and matching code highlight for `[2, 5) = 27 − 7 = 20`, tied the exercise to that frame, and clarified that the quiz formulas must hold for every valid input. |

The stage rail now labels its figures as algorithm complexity: rendering and
retaining scene snapshots have separate costs.

| Problem | Difficulty | Verified slug |
| --- | --- | --- |
| #1929 Concatenation of Array | Easy | `concatenation-of-array` |
| #66 Plus One | Easy | `plus-one` |
| #27 Remove Element | Easy | `remove-element` |
| #125 Valid Palindrome | Easy | `valid-palindrome` |
| #344 Reverse String | Easy | `reverse-string` |
| #167 Two Sum II - Input Array Is Sorted | Medium | `two-sum-ii-input-array-is-sorted` |
| #643 Maximum Average Subarray I | Easy | `maximum-average-subarray-i` |
| #209 Minimum Size Subarray Sum | Medium | `minimum-size-subarray-sum` |
| #3 Longest Substring Without Repeating Characters | Medium | `longest-substring-without-repeating-characters` |
| #1480 Running Sum of 1d Array | Easy | `running-sum-of-1d-array` |
| #303 Range Sum Query - Immutable | Easy | `range-sum-query-immutable` |
| #724 Find Pivot Index | Easy | `find-pivot-index` |

## Module 2 — Linked lists

An independent reviewer exercised all six registered scenarios, checked 30
quiz answers, 18 practice answers, six checkpoints and nine complexity
entries, and ran the three snippets per lesson. No answer key changed.

| Lesson | Quiz keys (zero-based) | Findings and fixes |
| --- | --- | --- |
| Singly linked lists | `1, 2, 0, 3, 1` | The narration gave away the successor before the question. It now directs learners to the arrow and reveals the new cursor position on the next frame. |
| Doubly linked lists | `2, 3, 1, 0, 2` | The first reverse-traversal narration no longer names the answer. All four forward arrows have inverse `prev` arrows. |
| Circular linked lists | `1, 3, 2, 0, 3` | The checkpoint no longer gives away the closing link in narration. The completion frame marks the returned head without highlighting a further hop. |
| Reverse a linked list | `2, 0, 3, 1, 2` | Replaced the generic traversal label with the iterative reversal cost. The first step preserves the suffix before clearing the old head's link; the original tail becomes the new head. |
| Fast and slow pointers | `2, 1, 3, 0, 2` | The opening no longer tells learners to compare pointer identities. The stage finds the odd-length middle; the snippets demonstrate the second middle of an even-length list. |
| Detect a linked-list cycle | `2, 0, 3, 1, 2` | The meeting frame now shows the identity test and return. For the displayed list the cycle enters at node `2` and the walkers meet at node `3`. |

All 15 distinct lesson URLs (18 occurrences) were fetched. The author's exact
page GETs returned 200; the reviewer's GETs hit Cloudflare challenges, so the
reviewer matched the title, slug and difficulty using HTTP-200 responses from
LeetCode's official problem metadata endpoint. No URLs or metadata needed
replacing.

| Verified slug | Difficulty |
| --- | --- |
| `design-linked-list` | Medium |
| `middle-of-the-linked-list` | Easy |
| `merge-two-sorted-lists` | Easy |
| `lru-cache` | Medium |
| `flatten-a-multilevel-doubly-linked-list` | Medium |
| `design-browser-history` | Medium |
| `rotate-list` | Medium |
| `design-circular-queue` | Medium |
| `linked-list-cycle` | Easy |
| `reverse-linked-list` | Easy |
| `reverse-linked-list-ii` | Medium |
| `palindrome-linked-list` | Easy |
| `remove-nth-node-from-end-of-list` | Medium |
| `linked-list-cycle-ii` | Medium |
| `find-the-duplicate-number` | Medium |

## Module 3 — Stacks and queues

The independent reviewer checked all 30 quiz answers, 18 practice answers,
six generated checkpoints, algorithms, code highlights, and all 18 runnable
snippets. The answer keys were correct; two deque questions needed explicit
preconditions.

| Lesson | Quiz keys (zero-based) | Findings and fixes |
| --- | --- | --- |
| Stacks | `2, 0, 3, 1, 2` | Qualified the reused engine and lab's dynamic-array push as amortized, and described the active end without implying a geometric direction. |
| Queues | `2, 1, 0, 3, 2` | The first frame now selects `4`; the second shows `8` at the front and identifies the compaction as display only. Scoped constant-time dequeue to a linked queue and split the Java/Python peek and remove lines so each highlights the right frame. |
| Circular queue | `0, 2, 1, 3, 2` | Fixed a C++ highlight that landed on the slot-array declaration. Distinguished the candidate insertion slot from the back marker, and identified the snippet's dequeue as a follow-up. Enqueue of `8` wraps to slot `0`; head stays `2` and size becomes `4`. |
| Deque | `2, 0, 3, 1, 2` | Split locating the new front from writing and updating head. Quiz q4 now assumes free capacity and q5 assumes at least two items. Push-front of `4` wraps head from `0` to `4`. |
| Monotonic stack | `1, 0, 3, 2, 1` | Included the displayed pop, wait assignment and push in code highlights, clarified the stack recheck and non-increasing temperature invariant, and corrected the stock-span practice tag. Equal temperatures stay pending; the final waits are `[1, 3, 2, 1, 0]`. |
| Stack and queue applications | `1, 2, 0, 3, 2` | Highlighted the undo pop on the removal frame, marked inverse application and recording redo as outside the stage, and explained what redo reapplies and transfers. |

All **15 distinct stored URLs** returned HTTP 200 to the reviewer, sometimes
after a bot challenge. Official GraphQL confirmed the problem ID, slug, title
and difficulty for every URL. No links needed replacing.

| Problem | Difficulty | Verified slug |
| --- | --- | --- |
| #20 Valid Parentheses | Easy | `valid-parentheses` |
| #155 Min Stack | Medium | `min-stack` |
| #225 Implement Stack using Queues | Easy | `implement-stack-using-queues` |
| #933 Number of Recent Calls | Easy | `number-of-recent-calls` |
| #232 Implement Queue using Stacks | Easy | `implement-queue-using-stacks` |
| #2073 Time Needed to Buy Tickets | Easy | `time-needed-to-buy-tickets` |
| #622 Design Circular Queue | Medium | `design-circular-queue` |
| #641 Design Circular Deque | Medium | `design-circular-deque` |
| #239 Sliding Window Maximum | Hard | `sliding-window-maximum` |
| #862 Shortest Subarray with Sum at Least K | Hard | `shortest-subarray-with-sum-at-least-k` |
| #739 Daily Temperatures | Medium | `daily-temperatures` |
| #496 Next Greater Element I | Easy | `next-greater-element-i` |
| #901 Online Stock Span | Medium | `online-stock-span` |
| #394 Decode String | Medium | `decode-string` |
| #71 Simplify Path | Medium | `simplify-path` |

## M2 Checkpoint A — Hashing, recursion and backtracking, sorting and searching

Independent reviewers checked the three authored lessons against the actual
traces, code in all three languages, assessment keys, and official LeetCode
metadata. All nine snippets passed. Quiz keys below are zero-based.

| Lesson | Quiz keys | Findings and corrections |
| --- | --- | --- |
| Separate chaining | `1, 2, 2, 3, 0` | Language highlights omitted initialization, advancing the cursor, and completion. They now cover those statements. The fixed five-bucket example explicitly separates its growing load from the amortized cost of geometric growth. Scan/move counters now show only during rehash. The visible snippet fixture uses another bucket so it does not disclose the checkpoint's home. |
| Subsets | `2, 1, 1, 2, 0` | Registered the module for normal course navigation. Changed visible code self-checks to use `[3, 7]` so they do not print the exact prediction answer. Made the fill-in Python-specific, labeled the working path and retained calls, and distinguished amortized appends, empty input, full enumeration, and count-only display. |
| Merge sort | `1, 2, 0, 3, 2` | The comparison frame and highlighted condition disclosed the left-on-equality answer. The comparison is now neutral and the condition highlights on the reveal. Original record letters stay visible in the input and buffer. The fill-in now uniquely asks for `<=`; the lesson defines counters and excludes rendering costs, and drain frames copy the remaining front without claiming a comparison. |

Independent reference checks: chaining appended `11` after `1 → 6` with one
bucket probe, two comparisons, one collision and one write; on ten input
fixtures the counts matched. Subsets visited include before exclude, produced
`[2,5]`, `[2]`, `[5]`, `[]`, and agreed with an independent bit-mask
reference through eight inputs. Merge chose record `2b` before `2c` at the
tie, finished with five comparisons, zero swaps and sixteen writes, and
matched an independent instrumented reference over 3,292 inputs.

The responsive axe sweep found low-contrast snippet line numbers at all three
widths and a fill-in prompt that required horizontal scrolling on mobile.
Line numbers now use the full text color and fill-in code wraps.

### Sort race follow-up

An independent reference matched comparison, swap, and write totals for all
28 algorithm/preset pairs. The caption review confirmed selection versus
merge (28 versus 17 comparisons), insertion's one shift on nearly sorted
input, Lomuto quicksort's 28 comparisons on the reversed eight-key input,
and counting sort's two buckets and zero recorded key-order comparisons on
the two-key alphabet. The counting caption now says “records” because setup
is outside the displayed metric.

### Module 4 — Hashing completion

The independent reviewer checked five traces, 25 quiz answers, 15 practice
answers and six prediction gates. All keys were correct. Independent models
matched 336 linear operations, eight rebuilds, 63 map inputs and ten chaining
inputs. The displayed examples end at the reference counts below.

| Lesson | Final counter evidence | Review corrections |
| --- | --- | --- |
| Hash functions; separate chaining | Each: 1 probe, 2 comparisons, 1 collision, 1 write | Removed the misleading self-check highlight. Identified the separate snippet fixtures. |
| Linear probing | 4 probes, 2 comparisons, 2 collisions, 1 write | Pseudocode stops on a never-used slot and writes only when a destination exists. Practice names the wrap and never-used-slot preconditions. |
| Load factor and rehashing | 5 scans, 4 probes, 1 comparison, 1 collision, 3 writes/moves | Highlighted reads, probes, writes and return. The separate snippet fixture now exercises a collision and a tombstone; the valid old-capacity precondition is stated. |
| Sets, maps, and counting patterns | 7 logical lookups, 6 writes; pair `(0,2)` | Initialized the map in pseudocode, highlighted each update and lookup, and stated worst-case space. |

The exact LeetCode URLs verified #705 Design HashSet (Easy), #706 Design
HashMap (Easy; initial 403, later 200 and official root corroboration), #1 Two
Sum (Easy), and #347 Top K Frequent Elements (Medium). The exact
`/problems/contains-duplicate/description/` and official problem root returned
403; official GraphQL verified #217 Contains Duplicate (Easy).

| Exact page fetched | GET evidence | Official metadata |
| --- | --- | --- |
| <https://leetcode.com/problems/design-hashset/description/> | 403 bot challenge | GraphQL 200: #705 Design HashSet, Easy |
| <https://leetcode.com/problems/design-hashmap/description/> | 403 bot challenge | GraphQL 200: #706 Design HashMap, Easy |
| <https://leetcode.com/problems/two-sum/description/> | 403 bot challenge | GraphQL 200: #1 Two Sum, Easy |
| <https://leetcode.com/problems/subsets/description/> | 403; slashless official request reached exact URL with 200 | Official solutions page and official catalogue: #78 Subsets, Medium |
| <https://leetcode.com/problems/subsets-ii/description/> | 403 on curl; 200 on a second client | Exact page and official catalogue: #90 Subsets II, Medium |
| <https://leetcode.com/problems/permutations/description/> | 403 bot challenge | Official problem root and official catalogue 200: #46 Permutations, Medium |
| <https://leetcode.com/problems/merge-sorted-array/description/> | 403 bot challenge | GraphQL 200: #88 Merge Sorted Array, Easy |
| <https://leetcode.com/problems/merge-two-sorted-lists/description/> | 403 bot challenge | GraphQL 200: #21 Merge Two Sorted Lists, Easy |
| <https://leetcode.com/problems/sort-an-array/description/> | 403 bot challenge | GraphQL 200: #912 Sort an Array, Medium |

### Module 5 — Recursion and backtracking completion

Independent review checked five lesson traces, 25 quiz keys, 15 practice
keys and five prediction gates. It checked both Fibonacci variants for
0–6, list counts through eight items, and the board against a pairwise
attack reference for all eight supported sizes.

| Lesson | Evidence | Findings and corrections |
| --- | --- | --- |
| Subsets | Four outputs for two input values, including the empty subset | The undo quiz now names the current call’s entry path. |
| Recursion trees and memoization | F(4) = 3, naive 9 calls; memoized 7 calls and 2 hits | The gate asks about a repeated non-base argument under a neutral heading. Cache-and-return highlights cover both actions. |
| Permutations | Two orders, with the input order first | Narration now marks before appending. Highlights include mark, recurse, pop and release; the fill-in avoids case-insensitive grading of a Python keyword. |
| N-Queens | 4 → 2, 5 → 10, 6 → 4, 8 → 92 solutions; 60 checks and 44 prunes for size four | Added the base-case return and expanded constraint, undo and solution highlights. The answer names the candidate column identifier used in the snippets. |
| Choose, explore, un-choose | Two orders, and the restore event frees the last chosen position | Replaced the answer-cue heading and asked for the exact restored state. Scoped the output quiz to permutation recording. |

The reviewer reached all eight official descriptions. A separate CLI returned
403 on the five new exact `/description/` URLs; official GraphQL confirmed
#509 Fibonacci Number (Easy), #70 Climbing Stairs (Easy), #47 Permutations II
(Medium), #51 N-Queens (Hard), and #52 N-Queens II (Hard).

### Module 6 — Sorting and searching completion

Independent review checked all nine lesson traces, 45 quiz keys, 27 practice
keys and nine prediction gates. It derived operation totals separately from
the engine. Module 6 uses the same sort variants as the seven-lane race.

| Lesson | Reference totals | Review corrections |
| --- | --- | --- |
| Bubble sort | 6 comparisons, 4 swaps, 8 writes | Placed the no-swap stop inside the outer pass in pseudocode. |
| Selection sort | 6 comparisons, 2 swaps, 4 writes | Record letters now make the separate instability example observable. |
| Insertion sort | 6 comparisons, 0 swaps, 7 writes | Added the outer iteration to pseudocode. |
| Merge sort | 5 comparisons, 0 swaps, 16 writes | Clarified the invariant for the first k buffer writes. |
| Lomuto quicksort | 4 comparisons, 2 swaps, 4 writes | Added the initial range to the pseudocode and supplied an equal-record reversal example. |
| Heap sort | 6 comparisons, 4 swaps, 8 writes | Reused the heap tree layout and detached the sorted suffix. Added an equal-record reversal example. |
| Stable counting sort | 0 ordering comparisons, 0 swaps, 16 writes | Corrected the prefix/placement highlight boundary, completed pseudocode, and visibly tagged output records. |
| Binary search and bounds | 4 exact-search comparisons, first 2 at index 1 | Added a neutral setup frame before the prediction. Highlighted the correct boundary updates and equality confirmation. |
| Binary search on the answer | 3 feasibility tests, 12 pile reads; minimum speed 6 | Added the array operation, no-answer handling, and highlights for both infeasible tests. |

The exact `/description/` URLs for the nine additional problems returned
HTTP 403. Official GraphQL verified their titles, slugs, and difficulties:

| Problem | Difficulty | Slug |
| --- | --- | --- |
| #75 Sort Colors | Medium | `sort-colors` |
| #455 Assign Cookies | Easy | `assign-cookies` |
| #215 Kth Largest Element in an Array | Medium | `kth-largest-element-in-an-array` |
| #704 Binary Search | Easy | `binary-search` |
| #35 Search Insert Position | Easy | `search-insert-position` |
| #34 Find First and Last Position of Element in Sorted Array | Medium | `find-first-and-last-position-of-element-in-sorted-array` |
| #875 Koko Eating Bananas | Medium | `koko-eating-bananas` |
| #1011 Capacity To Ship Packages Within D Days | Medium | `capacity-to-ship-packages-within-d-days` |
| #410 Split Array Largest Sum | Hard | `split-array-largest-sum` |

## M3 Checkpoint A — Trees, and Heaps and priority queues

Checkpoint A adds four lazy-loaded visualizers (`tree-traversal`, `trie`,
`avl-rotations`, `heap-dual`) and one complete lesson per module. Independent
fact-check checked both lessons against the rendered frames, all three code
lanes, pseudocode, highlight indices, prediction gates, quiz keys, practice
answers, and problem pages. All six new snippets compile and run.

| Lesson | Quiz keys | Findings and corrections |
| --- | --- | --- |
| Tree traversals | `1, 3, 1, 3, 2` | The frame-12 right-recursion highlight was shown while the prediction gate was open, so it now sits on frame 13. Completion narration was trimmed to two sentences. The concept now defines empty-tree height, balanced, and skewed trees, and the narration uses stack depth instead of node depth for root entry. Level-order pseudocode gained null guards matching all three code tabs. The queue-space claim is stated as O(w) over parts of two consecutive levels, and the call-stack panel wording matches the left-to-right cell order. The inorder-successor practice prompt no longer prints the sorted sequence. |
| Extract-min and sift-down | `0, 1, 1, 1, 1` | Empty-heap return is aligned to `-1` across stage caption, pseudocode, and snippets, with a pitfall noting it assumes nonnegative keys. The Java swap highlight covers all three lines. Complexity rows now state the heap size `n` and tight worst-case Θ(log n) extraction, with build-heap Θ(n) explained by the level sum. Quiz Q2 and practice `leaf-stops` option wording state their preconditions unambiguously. Linked top-K and running-median problems carry their costs and heap invariants. Module 6 heap-sort wording is limited to the shared 0-based array layout and max-heap sift-down. |

Reference checks: recursive and queue references agreed with all four
traversal orders on the fixed nine-node fixture; the call stack peaked at four
frames and the level-order queue at three. The heap seed extract produced
`[3, 4, 7, 10, 8]` with two comparisons and one swap, and matched a reference
over 200 random heaps of sizes one to twenty with zero failures. Quiz and
practice keys were re-solved independently. Exact LeetCode pages fetched (two
after one transient 403 retry):

| Problem | Difficulty | Slug |
| --- | --- | --- |
| #94 Binary Tree Inorder Traversal | Easy | `binary-tree-inorder-traversal` |
| #144 Binary Tree Preorder Traversal | Easy | `binary-tree-preorder-traversal` |
| #102 Binary Tree Level Order Traversal | Medium | `binary-tree-level-order-traversal` |
| #98 Validate Binary Search Tree | Medium | `validate-binary-search-tree` |
| #1046 Last Stone Weight | Easy | `last-stone-weight` |
| #215 Kth Largest Element in an Array | Medium | `kth-largest-element-in-an-array` |
| #295 Find Median from Data Stream | Hard | `find-median-from-data-stream` |

Responsive axe and visual checks found two defects, both fixed: the active
array-cell index used `text-ash` on `bg-accent/10` (contrast 3.78:1, failing
AA), now `text-accent`; and the three-dimensional stages rendered taller or
wider than the fixed stage frame for deep trees, tries, and heaps, clipping
node meshes and the axis label. The four M3 stages now fit the camera to
node geometry plus fixed-label margins, and the heap array axis label stays on
one line below the leaves. Final evidence: `npm run typecheck` clean,
`npm run lint` clean (only a gitignored local script warning), `test:logic`
196 passed, `verify:snippets` 123 compiled and ran, production build and
budgets pass (new lab routes 132 kB against the 150 kB cap; lessons 154 kB
against 180 kB; shared 104 kB against 120 kB), targeted axe and visual
assertions 48 passed across 375, 768, 1000, 1023, 1024, and 1440px, legacy
`/heap` axe 6 passed, and module/browser e2e 91 passed after correcting the
Continue-section test to seed the real `big-o-quiz` and `big-o-complexity`
section ids.

The soft-lock proposal is recorded in [PROPOSAL_soft_locks.md](PROPOSAL_soft_locks.md)
and is not implemented; M3 retains hard module locks pending product approval.
