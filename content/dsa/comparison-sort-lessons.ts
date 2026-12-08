import { courseLesson, highlight } from "./lesson";
import { sortExamples } from "./sort-examples";

const moduleId = "sorting-and-searching";
const sortArray = ["Sort an Array", "https://leetcode.com/problems/sort-an-array/description/", "medium", "compare the result with a reference sort"] as const;
const mergeArrays = ["Merge Sorted Array", "https://leetcode.com/problems/merge-sorted-array/description/", "easy", "maintain a sorted region"] as const;
const sortColors = ["Sort Colors", "https://leetcode.com/problems/sort-colors/description/", "medium", "maintain regions for bounded keys"] as const;
const assignCookies = ["Assign Cookies", "https://leetcode.com/problems/assign-cookies/description/", "easy", "sort before scanning the inputs"] as const;
const kthLargest = ["Kth Largest Element in an Array", "https://leetcode.com/problems/kth-largest-element-in-an-array/description/", "medium", "use a heap or partition to find a rank"] as const;
const topK = ["Top K Frequent Elements", "https://leetcode.com/problems/top-k-frequent-elements/description/", "medium", "select frequent keys using a heap or buckets"] as const;

const bubble = sortExamples("bubble");
const selection = sortExamples("selection");
const insertion = sortExamples("insertion");
const quick = sortExamples("quick");
const heap = sortExamples("heap");
const counting = sortExamples("counting");

export const bubbleLesson = courseLesson(moduleId, {
  id: "bubble-sort", index: 1, title: "Bubble sort", minutes: 7,
  hook: "Compare neighboring records to move the largest remaining key to the right on each pass.",
  concept: {
    title: "One pass extends the sorted suffix",
    body: "Compare neighbors left to right through the last unsorted slot. Swap only if the left key is greater. The maximum reaches the right end, so exclude that slot from the next pass. A pass with no swaps means every adjacent pair was already in order and the sort can stop.",
  },
  stage: { title: "Move the maximum one exchange at a time", visualizer: "sorting", scenario: { op: "bubble", input: "3,1,2,1" },
    predict: [{ frame: 0, prompt: "Which pair exchanges first in this left-to-right pass?", options: ["3 and the first 1", "1 and 2", "2 and the last 1", "No pair"], answer: 0, explain: "The first two keys are out of order." }],
  },
  code: {
    pseudocode: ["for end from n−1 down to 1: set changed = false", "    compare each a[j], a[j+1] for j < end", "        if left is larger: swap and set changed", "    if !changed: stop"],
    languages: bubble, highlight: [
      highlight(bubble, 1, [2], ["if (a[j] > a[j + 1])", "if (a[j] > a[j + 1])", "if a[j] > a[j + 1]"]),
      highlight(bubble, 2, [3], ["std::swap(a[j]", "swap(a, j, j + 1)", "a[j], a[j + 1] ="]),
    ],
  },
  complexity: [
    ["Already sorted, n ≥ 2", "Θ(n) time", "The first pass takes n−1 comparisons with no swaps."],
    ["Reverse order with distinct keys", "Θ(n²) time", "Pass lengths sum to n(n−1)/2, with a swap for each inverted pair."],
    ["Extra space", "Θ(1)", "Each exchange uses a temporary record."],
  ],
  pitfalls: ["Equality never triggers a swap, so this version is stable. Letters identify records; the sort compares keys.", "The trace counts two array writes per distinct-slot swap."],
  practice: [
    { kind: "predict-next-frame", id: "bubble-suffix", prompt: "After the first full pass over [2, 3, 1], what key is at the end?", options: ["1", "2", "3"], answer: 2, explain: "3 compares with and moves right of 1." },
    { kind: "order-steps", id: "bubble-order", prompt: "Order the actions of a pass with at least one swap.", steps: ["Shorten the unsorted range", "Set changed = false", "Compare neighboring keys"], answer: [1, 2, 0] },
    { kind: "fill-blank", id: "bubble-test", prompt: "Enter the operator that swaps a strictly larger left key.", code: "if a[j] ___ a[j+1]: swap()", answer: ">" },
  ],
  quiz: [
    ["Which key is fixed after a pass?", ["The minimum", "The maximum in that range", "The median", "The first input key"], 1, "Repeated adjacent swaps push the maximum right."],
    ["What makes it stable?", ["It swaps equal keys first", "It skips every duplicate", "Equal neighbors never exchange", "It uses a buffer"], 2, "Equal keys cannot pass each other."],
    ["When can the sort stop early?", ["A pass performs no swaps", "One pair compares equal", "A pass starts at zero", "The first swap occurs"], 0, "All adjacent pairs in the remaining range are already ordered."],
    ["How many array writes does one swap count?", ["0", "1", "2", "3"], 2, "Two array slots are updated."],
    ["How many first-pass comparisons for five elements?", ["3", "4", "5", "10"], 1, "Visit all four adjacent pairs."],
  ],
  problems: [[...sortArray], [...sortColors], [...assignCookies]],
  recap: ["Compare neighbors left to right.", "Freeze one rightmost position per pass.", "A no-swap pass ends the sort."],
});

export const selectionLesson = courseLesson(moduleId, {
  id: "selection-sort", index: 2, title: "Selection sort", minutes: 7,
  hook: "Spend comparisons finding one minimum, then use at most one exchange to place it.",
  concept: {
    title: "The prefix is fixed; scan the whole suffix",
    body: "For each prefix boundary, start with that slot as the tentative minimum. Scan the remaining suffix, updating the minimum index only on a strictly smaller key. Exchange the minimum with the first suffix slot if they differ. The comparison count is independent of the input order.",
  },
  stage: { title: "Select the first smallest key in the suffix", visualizer: "sorting", scenario: { op: "selection", input: "3,1,2,1" },
    predict: [{ frame: 0, prompt: "Which original index first exchanges with index 0?", options: ["0", "1", "2", "3"], answer: 1, explain: "The first 1 becomes the minimum; the equal later 1 does not replace it." }],
  },
  code: {
    pseudocode: ["for start from 0 through n−2: minimum ← start", "scan j = start+1 through n−1; update minimum when a[j] < a[minimum]", "if minimum differs from start: exchange the two slots"],
    languages: selection, highlight: [
      highlight(selection, 1, [2], ["a[j] < a[minimum]", "a[j] < a[minimum]", "a[j] < a[minimum]"]),
      highlight(selection, 4, [3], ["if (minimum != start)", "if (minimum != start)", "a[start], a[minimum] ="]),
    ],
  },
  complexity: [
    ["Any key order, n ≥ 2", "Θ(n²) comparisons", "The scan lengths sum to n(n−1)/2, even on sorted input."],
    ["Writes and extra space", "O(n) writes, Θ(1) extra space", "There are at most n−1 exchanges."],
  ],
  pitfalls: ["Strict comparison chooses the first tied minimum, but a long exchange can still reverse other ties: [2a, 2b, 1] becomes [1, 2b, 2a].", "The implementation skips exchanges with the same slot."],
  practice: [
    { kind: "predict-next-frame", id: "selection-swap", prompt: "If a suffix already starts with its minimum, how many array writes does that pass make?", options: ["0", "1", "2"], answer: 0, explain: "The minimum needs no exchange." },
    { kind: "order-steps", id: "selection-order", prompt: "Order one pass whose minimum is away from the boundary.", steps: ["Exchange the minimum", "Set minimum to the boundary", "Scan the suffix"], answer: [1, 2, 0] },
    { kind: "fill-blank", id: "selection-test", prompt: "Enter the operator that updates the index on a strictly smaller key.", code: "if a[j] ___ a[minimum]: minimum = j", answer: "<" },
  ],
  quiz: [
    ["Which part grows after a pass?", ["Sorted prefix", "Sorted suffix", "A temporary list", "The input"], 0, "The selected key goes at the left boundary."],
    ["How many swaps can one pass do?", ["Unlimited", "At most one", "Exactly two", "Always zero"], 1, "Only the chosen minimum can trigger an exchange."],
    ["What happens to comparisons on sorted input?", ["None", "Only n−1", "Still n(n−1)/2", "A binary search runs"], 2, "The suffix is scanned regardless of order."],
    ["Can a nonadjacent exchange reverse equal records?", ["Yes", "Only if the keys are negative", "No", "Only for an empty array"], 0, "An exchanged record can leap over another record with the same key."],
    ["Which key replaces a tentative minimum?", ["Any equal key", "Only a strictly smaller key", "The first suffix key again", "The largest key"], 1, "Equal keys leave the earlier candidate selected."],
  ],
  problems: [[...sortArray], [...sortColors], [...assignCookies]],
  recap: ["Scan to find an index.", "Exchange at most once per pass.", "Long exchanges can reverse equal records."],
});

export const insertionLesson = courseLesson(moduleId, {
  id: "insertion-sort", index: 3, title: "Insertion sort", minutes: 8,
  hook: "Hold one record, slide larger neighbors right, and put the held record in the gap.",
  concept: {
    title: "Extend a sorted prefix without exchanging neighbors",
    body: "The first key forms a sorted prefix. Hold the next key and walk left, shifting strictly larger keys right. Stop at the left boundary or at a key no larger than the held one. Write the held key into the gap, even if it has not moved.",
  },
  stage: { title: "Reveal the held record and the moving gap", visualizer: "sorting", scenario: { op: "insertion", input: "3,1,2,1" },
    predict: [{ frame: 0, prompt: "Which key is held outside the array on the first iteration?", options: ["3", "The first 1", "2", "The last 1"], answer: 1, explain: "Index 0 is the initial prefix; the iteration starts at index 1." }],
  },
  code: {
    pseudocode: ["for i from 1 through n−1: hold a[i]; slot ← i", "    while slot > 0 and a[slot−1] > key", "        copy the larger predecessor right and decrement slot", "    write key at slot"],
    languages: insertion, highlight: [
      highlight(insertion, 1, [2], ["a[slot - 1] > key", "a[slot - 1] > key", "a[slot - 1] > key"]),
      highlight(insertion, 2, [3], ["a[slot] = a[slot", "a[slot] = a[slot", "a[slot] = a[slot"]),
      highlight(insertion, 3, [4], ["a[slot] = key", "a[slot] = key", "a[slot] = key"]),
    ],
  },
  complexity: [
    ["Few inversions", "Θ(n + I) time for n ≥ 2", "Each shift removes one inversion in the final ordering. There are at most n−1 extra stopping comparisons and one placement per iteration."],
    ["Reverse order, distinct keys", "Θ(n²) worst-case time", "Each new key shifts past the full prefix."],
    ["Extra space", "Θ(1)", "Hold one record and a slot index."],
  ],
  pitfalls: ["Do not shift on equality; keeping the held record after equal earlier records preserves stability.", "A dimmed source or held-key marker is a trace aid. Shifts and placements count as writes, not swaps."],
  practice: [
    { kind: "predict-next-frame", id: "insert-equal", prompt: "The previous key equals the held key. What does this variant do next?", options: ["Shift it anyway", "Place the held key at the current slot", "Drop the held key"], answer: 1, explain: "Only strictly larger keys shift." },
    { kind: "order-steps", id: "insertion-order", prompt: "Order one iteration with a shift.", steps: ["Write the held key", "Hold the next key", "Shift larger predecessors"], answer: [1, 2, 0] },
    { kind: "fill-blank", id: "insertion-test", prompt: "Enter the strict comparison operator for a predecessor larger than key.", code: "a[slot−1] ___ key", answer: ">" },
  ],
  quiz: [
    ["Which side of the held key is sorted before an iteration?", ["The prefix", "The suffix", "Both sides", "Neither"], 0, "The algorithm extends the prefix each time."],
    ["How many swaps does the displayed shift variant count?", ["One per shift", "One per placement", "Zero", "n−1"], 2, "It copies and assigns instead of swapping."],
    ["When is a shift needed?", ["Predecessor is strictly larger", "Predecessor is equal", "Predecessor is smaller", "The gap is at zero"], 0, "A larger predecessor belongs after the held key."],
    ["How many shifts on a sorted list?", ["0", "1", "n−1", "n²"], 0, "The loop stops at the first comparison."],
    ["Why keep the key in a temporary?", ["To avoid comparing it", "A shift can overwrite its slot", "To sort in descending order", "To handle only negative numbers"], 1, "The source slot can be overwritten before final placement."],
  ],
  problems: [[...sortArray], [...mergeArrays], [...assignCookies]],
  recap: ["Hold the next key.", "Shift larger predecessors.", "Place the key without crossing equal keys."],
});

export const quickLesson = courseLesson(moduleId, {
  id: "quicksort", index: 4, title: "Quicksort with Lomuto partition", minutes: 10,
  hook: "A pivot can split a range in two, or leave nearly all the work on one side.",
  concept: {
    title: "Partition by the last key, then sort both sides",
    body: "Use inclusive endpoints and choose a[hi] as pivot. For each position j before hi, move keys at most the pivot into the region before boundary, then advance boundary. Put the pivot at boundary. The right region contains keys strictly greater. An explicit stack holds subranges; push the right side first so the left side is processed first.",
  },
  stage: { title: "Watch the last-element pivot reach its final slot", visualizer: "sorting", scenario: { op: "quick", input: "3,1,2,1" },
    predict: [{ frame: 0, prompt: "Which initial index supplies the pivot?", options: ["0", "1", "2", "3"], answer: 3, explain: "Lomuto here chooses the last key of the inclusive range." }],
  },
  code: {
    pseudocode: ["seed the stack with [0, n−1]; pop while nonempty and skip lo ≥ hi", "pivot ← a[hi]; boundary ← lo", "scan j < hi; when a[j] ≤ pivot move it to boundary and advance", "exchange pivot with boundary unless already there", "push nontrivial right, then left ranges"],
    languages: quick, highlight: [
      highlight(quick, 1, [2], ["pivot = a[hi]", "pivot = a[hi]", "pivot, boundary ="]),
      highlight(quick, 2, [3], ["if (a[j] <= pivot)", "if (a[j] <= pivot)", "if a[j] <= pivot"]),
      highlight(quick, 6, [4], ["if (boundary != hi)", "if (boundary != hi)", "a[boundary], a[hi] ="]),
    ],
  },
  complexity: [
    ["Balanced partitions", "Θ(n log n) time", "A partition costs linear work in its range; balanced depth is logarithmic."],
    ["Random permutation of distinct keys", "Expected Θ(n log n) time", "For the last-key rule, random input gives an effectively uniform pivot rank in each subrange."],
    ["Worst case", "Θ(n²) time; O(n) explicit stack upper bound", "Repeated extreme pivots produce partition lengths n, n−1, …, 2. Stack space depends on pending subranges and is not necessarily linear on that particular example."],
  ],
  pitfalls: ["Sorted, reversed, and all-equal inputs can be bad with this fixed pivot. Try [2a, 2b, 1] in the lab: the exchange-based version returns [1, 2b, 2a]. Enter only the keys; the stage adds the record letters.", "Hoare’s partition uses inward scans and returns a split boundary, which need not be a final pivot position. Do not substitute its recursion bounds here."],
  practice: [
    { kind: "predict-next-frame", id: "quick-all-equal", prompt: "Where does the pivot finish if all keys in a Lomuto range are equal?", options: ["At lo", "At hi", "At the midpoint"], answer: 1, explain: "Every scanned key is at most pivot, advancing boundary up to hi." },
    { kind: "order-steps", id: "quick-order", prompt: "Order work for one nontrivial range.", steps: ["Put pivot at boundary", "Choose the last key", "Scan the other keys"], answer: [1, 2, 0] },
    { kind: "fill-blank", id: "lomuto-tie", prompt: "Use an ASCII comparison operator to keep equal keys on the left.", code: "a[j] ___ pivot", answer: "<=" },
  ],
  quiz: [
    ["What is excluded while scanning?", ["The first slot", "The pivot slot", "All duplicate keys", "The middle slot"], 1, "The last slot holds the pivot until placement."],
    ["What relationship holds strictly right of the placed pivot?", ["Keys are smaller", "Keys are equal", "Keys are larger", "Keys are already sorted"], 2, "Keys at most pivot go left."],
    ["What does a partition return conceptually here?", ["A final pivot position", "The minimum", "The memory address", "Always the midpoint"], 0, "That pivot can be excluded from both pending subranges."],
    ["What orders can cause quadratic work with last-key pivots?", ["Only random", "Only almost sorted", "Sorted and reversed distinct inputs", "Only empty"], 2, "The pivot has extreme rank repeatedly."],
    ["How do Hoare boundaries differ?", ["The split need not be a final pivot slot", "Hoare always needs a heap", "Hoare takes Θ(1) per partition", "Hoare never compares equal keys"], 0, "The inward scan partition defines a boundary rather than placing the pivot."],
  ],
  problems: [[...sortArray], [...kthLargest], [...sortColors]],
  recap: ["Track the ≤ pivot region.", "Place the pivot once and skip its slot.", "Pivot balance determines partition depth."],
});

export const heapLesson = courseLesson(moduleId, {
  id: "heap-sort", index: 5, title: "Heap sort", minutes: 9,
  hook: "Use a max-heap to extract the largest remaining key and place it directly in the sorted suffix.",
  concept: {
    title: "Build a max-heap bottom-up and shrink it in place",
    body: "The heap is an array prefix with children 2r+1 and 2r+2. Begin at the last internal node, then sift roots in decreasing index order. Compare the left child against the root and the right child against the current largest candidate. Exchange with the largest if needed and continue there. After building, swap the root with the last heap slot, exclude that slot, and sift the replacement root.",
  },
  stage: { title: "Reuse the heap tree while a sorted suffix grows", visualizer: "sorting", scenario: { op: "heap", input: "3,1,2,1" },
    predict: [{ frame: 0, prompt: "With four keys, at which index does bottom-up sifting begin?", options: ["0", "1", "2", "3"], answer: 1, explain: "The last internal index is floor(4/2) − 1 = 1." }],
  },
  code: {
    pseudocode: ["sift internal roots from floor(n/2)−1 to 0", "sift: compare present children with largest candidate", "if a child is largest: swap with it and continue there", "for end from n−1 to 1: swap root and end; sift in [0, end)"],
    languages: heap, highlight: [
      highlight(heap, 1, [2], ["if (a[left] > a[largest])", "if (a[left] > a[largest])", "if a[left] > a[largest]"]),
      highlight(heap, 4, [4], ["std::swap(a[0], a[end])", "swap(a, 0, end)", "a[0], a[end] ="]),
      highlight(heap, 7, [3], ["std::swap(a[root]", "swap(a, root, largest)", "a[root], a[largest] ="]),
    ],
  },
  complexity: [
    ["Bottom-up heap build", "Θ(n) time for n ≥ 2", "Most roots are near leaves and sift only a short distance."],
    ["Whole sort", "O(n log n) time; Θ(n log n) worst case", "Each extraction sifts at most the remaining heap’s height."],
    ["Iterative auxiliary space", "Θ(1)", "Use the input slots for both heap and suffix, with only a few temporary indices."],
  ],
  pitfalls: ["Ascending in-place output uses a max-heap. The free-play heap lab shows min-heap operations with the same index layout. Sorted suffix records detach from the tree; their array slots are unchanged.", "Root-to-end exchanges can reverse equal records. A two-key input [1a, 1b] becomes [1b, 1a], even without a sift swap."],
  practice: [
    { kind: "predict-next-frame", id: "heap-extract", prompt: "Which slot receives the maximum of a heap of size 5?", options: ["0", "4", "5"], answer: 1, explain: "The last included slot has index 4." },
    { kind: "order-steps", id: "heap-order", prompt: "Order one extraction from a max-heap.", steps: ["Sift the replacement root", "Exchange root with last slot", "Shrink the heap"], answer: [1, 2, 0] },
    { kind: "fill-blank", id: "heap-child", prompt: "Fill in the integer offset for the left child.", code: "left = 2 * root + ___", answer: "1" },
  ],
  quiz: [
    ["Where is the maximum of a valid max-heap?", ["The root", "Always the last slot", "Always the left leaf", "No fixed place"], 0, "Every parent is at least as large as its children."],
    ["What is excluded after a root-to-end exchange?", ["The root", "All leaves", "The old last heap slot", "The old first two slots"], 2, "That slot is now part of the sorted suffix."],
    ["What is bottom-up heap build’s tight bound?", ["Θ(log n)", "Θ(n)", "Θ(n²)", "Θ(2ⁿ)"], 1, "The number of nodes falls geometrically with height."],
    ["What can reverse equal records?", ["The output buffer", "Choosing the smaller child", "A root-to-end exchange", "Checking the left child before the right"], 2, "A long exchange can leap over another equal key."],
    ["Which children are compared after shrink?", ["All array children", "Only children inside the heap prefix", "Only the right child", "Only nodes in the suffix"], 1, "Sorted suffix slots are no longer in the heap."],
  ],
  problems: [[...sortArray], [...kthLargest], [...topK]],
  recap: ["Build the max-heap bottom-up.", "Put the root at the end of its range.", "Shrink and sift again."],
});

export const countingLesson = courseLesson(moduleId, {
  id: "counting-sort", index: 6, title: "Stable counting sort", minutes: 9,
  hook: "When integer keys span a small range, counts can locate records without comparing their order pairwise.",
  concept: {
    title: "Use cumulative counts as exclusive positions",
    body: "Subtract the minimum key to get a zero-based bucket. Tally frequencies, then replace each bucket by the number of inputs at or below its key. Scan the input from right to left: decrement that key’s count and use the result as its next output index. Right-to-left placement preserves original order among equal keys.",
  },
  stage: { title: "Offsets handle a negative minimum", visualizer: "counting-array", scenario: { op: "counting", input: "3,-1,2,-1" },
    predict: [{ frame: 0, prompt: "Which bucket offset represents key 2 when the minimum is −1?", options: ["0", "1", "2", "3"], answer: 3, explain: "2 − (−1) = 3." }],
  },
  code: {
    pseudocode: ["if the input is empty: return it", "compute min and max; allocate max−min+1 buckets and n output slots", "for each key: increment count[key−min]", "accumulate counts from left to right", "scan keys right to left: decrement count[key−min], then write at that index", "return or adopt the output array"],
    languages: counting, highlight: [
      highlight(counting, 2, [3], ["++count[key - low]", "++count[key - low]", "count[key - low] += 1"]),
      highlight(counting, 6, [4], ["count[b] += count[b", "count[b] += count[b", "count[b] += count[b"]),
      highlight(counting, 10, [5], ["output[--count", "output[--count", "count[key - low] -= 1"], [1, 1, 2]),
    ],
  },
  complexity: [
    ["n records with k = max−min+1", "Θ(n + k) time and extra space", "Find the range, tally n keys, accumulate k counts and place n records into a separate output."],
    ["Empty input", "Θ(1)", "Return immediately before requesting a minimum."],
  ],
  pitfalls: ["A sparse wide range can make k much larger than n. The teaching lab and snippets cap k at 16.", "The display counters exclude range discovery and initialization. Writes count tally, prefix, decrement, and output assignments; comparison counts refer to the ordering phase.", "Bar letters and the output labels represent record identity. The runnable examples use plain integer keys; place whole records at the same indices when carrying payloads."],
  practice: [
    { kind: "predict-next-frame", id: "counting-slot", prompt: "A key’s cumulative count is 4. Where does its rightmost copy go first?", options: ["2", "3", "4"], answer: 1, explain: "Decrement the exclusive count before writing." },
    { kind: "order-steps", id: "counting-order", prompt: "Order stable counting sort after discovering the key range.", steps: ["Place right to left", "Tally frequencies", "Accumulate counts"], answer: [1, 2, 0] },
    { kind: "fill-blank", id: "counting-offset", prompt: "Use min_key to convert a key to its bucket offset.", code: "offset = key - ___", answer: "min_key" },
  ],
  quiz: [
    ["What determines the number of buckets?", ["The input length", "The key range", "The number of adjacent comparisons", "The number of swaps"], 1, "Every integer between min and max has a bucket."],
    ["What does a cumulative count represent before placement?", ["Keys at or below that key", "Only strictly smaller keys", "Only strictly larger keys", "The next input index"], 0, "It is the exclusive end of that key’s output region."],
    ["Why scan from the right for this placement rule?", ["To change the sort order", "To use fewer buckets", "To keep equal records stable", "To discover the minimum"], 2, "Later equal records take later slots."],
    ["Which input is poorly suited to this array of buckets?", ["[1, 2, 3]", "[−2, −1, 0]", "[4, 4, 4]", "[0, 1000000]"], 3, "The large gap would dominate storage."],
    ["Does zero ordering comparisons mean zero work?", ["Yes", "No; tally, prefix counts and placement do work", "Only on reverse order", "Only for negative keys"], 1, "Assignments and bucket storage still matter."],
  ],
  problems: [[...sortColors], [...topK], [...sortArray]],
  recap: ["Offset by the minimum key.", "Accumulate frequencies.", "Place from right to left to preserve ties."],
});
