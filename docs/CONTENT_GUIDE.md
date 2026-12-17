# Lesson authoring and fact-check checklist

Use this checklist when drafting a lesson and before handing it off. For every future module, the independent fact-check subagent should apply it lesson by lesson against the rendered stage, frame generator, snippets, quiz, and practice links. Record each finding, fix, and verification evidence in [CONTENT_REVIEW.md](CONTENT_REVIEW.md).

- [ ] **Stage and code agree.** Trace the same input through the stage and each code sample. Check the operation, update order, intermediate values, output, pseudocode, and active line highlights.
- [ ] **Predictions precede answers.** Put each checkpoint on a frame before its answer is visible. The current frame, narration, labels, and highlights must not give it away. Keep frame narration to at most two sentences.
- [ ] **Complexity claims name their scope.** Say what is bounded (which operation or algorithm, time or space, and what `n` measures) and whether the bound is worst-case, average-case, or amortized. State assumptions and distinguish a tight bound from a looser Big-O upper bound.
- [ ] **Quiz prompts state their preconditions.** Specify constraints that affect the answer, such as sorted input, indexing convention, or a known node reference. Solve each question under those conditions and verify that only the keyed answer is correct.
- [ ] **Base cases match.** Compare the stage and pseudocode with all language tabs at empty, zero, and singleton inputs where applicable. Compile and run the snippets.
- [ ] **Label display choices.** Explain which movements, compaction, labels, and rounding are for presentation and which represent actual operations. Never count presentation work as part of the algorithm or imply that it performs a different algorithm.
- [ ] **Verify practice links.** Fetch the exact LeetCode problem URL and verify the title, slug, and difficulty. Record any blocked fetch and the official evidence used to verify the metadata.

## M2: hashing, backtracking, sorting, and search

- [ ] **Trace the exact algorithm variant.** Use the same probing sequence, partition scheme, merge tie rule, recursion order, and base cases in the stage and all language tabs. Compare the emitted counts against an independent reference on the same input.
- [ ] **Define each counter.** Say whether a probe counts a bucket, a slot, or a key comparison; distinguish comparisons, swaps, and writes. A copied merge value is a write, not a swap. Measure several input sizes and distributions to illustrate bounds; examples do not prove asymptotic complexity.
- [ ] **Distinguish hashing guarantees.** Name the distribution and load assumptions behind expected constant-time operations, show the linear worst case, and account for rehashing separately. A tombstone does not end a lookup. Label teaching hash functions and table layouts without attributing them to library implementations.
- [ ] **Check stability with record identity.** Show duplicate keys with distinct original positions. Verify that sorted output preserves every input item. Name quicksort's partition and pivot choice, merge's extra storage, heap sort's instability, and counting sort's key-range and storage constraints.
- [ ] **State the search invariant.** Name the interval convention, midpoint formula, absent-key result, and duplicate behavior. Test bounds against a linear scan. For search on the answer, identify the monotone predicate and what happens when no answer exists.
- [ ] **Separate backtracking work from output.** Identify the choice, recursive call, undo, and prune. Check subset, permutation, and N-Queens counts independently of stage caps. Distinguish repeated calls from memo hits and explain any omitted branches or depth limits.

## M3: trees, tries, balanced trees, and heaps

- [ ] **Define tree vocabulary once.** State what height, depth, balanced, and skewed mean in the lesson that uses them (empty height, leaf height, root depth). Distinguish a balanced shape from an AVL balance factor and never claim a plain BST is balanced.
- [ ] **Match traversal mechanism to code.** Preorder, inorder, and postorder use a stack (recursive call stack or explicit stack); level order uses a FIFO queue. Show the live stack/queue contents and output sequence, and verify every visited node order against a reference traversal. For every traversal state time O(n) and auxiliary space O(h) (O(log n) only when balanced, O(n) when skewed); level order uses O(w) queue space where w is the maximum level width.
- [ ] **Scope BST operations honestly.** Searches, inserts, and deletes take O(h), not O(log n) unless the tree is balanced. State the duplicate policy and test the BST invariant after every operation against a sorted-set reference, including root deletes, two-child in-order successor replacement, and sorted inserts that form a chain.
- [ ] **Name the AVL convention and rotation cases.** Use balance factor = height(left) − height(right) wherever it is shown or narrated. Verify |balance factor| ≤ 1 after every operation, verify the height stays within the stated bound for n nodes, and exercise LL, RR, LR, and RL. Insert needs at most one rebalancing rotation case; delete may cascade O(log n) rotations up the path. Show which subtrees are re-parented in each rotation.
- [ ] **State trie costs and simplifications.** Each operation is O(L) in the key length L, independent of how many keys are stored, as long as child lookup is O(1) or proportional to alphabet size. State the alphabet (e.g. a–z) as a teaching simplification; worst-case space is bounded by total stored characters × alphabet size (or use a sparse child map and say so). Handle word deletion correctly or state it as out of scope. Mark end-of-word nodes with a visible label, and check prefix/autocomplete results against a reference list.
- [ ] **Define heap indexing and invariants.** State 0-based indexing and the exact parent/child formulas, and keep them identical in code, frames, and tests. A heap is partially ordered, not sorted: peek is O(1), insert and extract are O(log n), and build-heap bottom-up is O(n) by a level-sum argument (not O(n log n)). Test the heap property after every operation against a sorted-list reference.
- [ ] **Agree on heap history with M2.** Heap sort was taught in Module 6 with the detached sorted suffix; link to it instead of re-teaching it, and keep that presentation consistent if it appears. For top-K use a size-K heap and state its O(n log k) time and O(k) space. For two-heaps running median state both invariants (sizes differ by at most one, every max-heap value ≤ every min-heap value) and rebalance after each insert.
- [ ] **Do not assert library internals.** Label teaching implementations as simplifications. Do not claim a standard library container's internal layout or complexity (for example Java TreeMap or PriorityQueue) unless it is verified against the library documentation.
- [ ] **Stage caps are explicit.** Any truncation, sampling, or maximum trace size is labeled in the lesson UI and narration, and all counters in tests are counted against an independent reference rather than a "winner" animation.

## Before and after: five findings from M1

| Lesson | Before | After |
| --- | --- | --- |
| The memory model | The stage walked four cells while teaching constant-time array indexing. | It computes the address and reads only slot `3`. |
| Big-O notation | The text tied logarithm rounding to whether `n` was a power of two; pseudocode omitted rounding. | Caption, pseudocode, and narration agree on `ceil(log₂(n + 1))`; for `n = 4` the plot shows `3`. |
| Recursion and the call stack | Factorial snippets stopped at `n <= 1`, while the stage stopped at `n == 0`. | Snippets, stage, practice, and stack-depth explanation all use the zero base case. |
| Sliding window | The stage recomputed each sum while the code used a rolling update. | The stage subtracts the outgoing value, adds the incoming value, and tracks the best sum. |
| Queues | Narration described shifting every remaining item alongside an `O(1)` dequeue claim. | It labels compaction as a display choice and scopes constant-time dequeue to the linked implementation. |
