import type { Module } from "@/app/_lib/content/schema";
import { courseLesson } from "./lesson";
import { bubbleLesson, countingLesson, heapLesson, insertionLesson, quickLesson, selectionLesson } from "./comparison-sort-lessons";
import { answerSearchLesson, binaryLesson } from "./search-lessons";

const moduleId = "sorting-and-searching";

export const module06Sorting: Module = {
  id: moduleId,
  index: 6,
  title: "Sorting and searching",
  blurb: "Compare sorting strategies, track ties, and use a sorted or monotone range to halve a search.",
  tags: ["sorting", "binary-search", "stability"],
  lessons: [
    courseLesson(moduleId, {
      id: "merge-sort", index: 0, title: "Merge sort", minutes: 9,
      hook: "Two signup lists are already sorted by time. Merge them into one list, preserving the original order whenever timestamps tie.",
      concept: {
        title: "Merge two sorted runs by comparing their fronts",
        body: "Treat a range as [lo, hi): lo is included and hi is excluded. A range of length zero or one is already sorted. Split longer ranges at mid, sort both halves, then fill a buffer by taking the smaller available front. If the keys tie, take the left front, which came earlier in the input. Once one run is exhausted, drain the other, then copy the merged range back. After k buffer writes, the buffer prefix holds the k smallest records from the two runs in stable order.",
      },
      stage: {
        title: "Merge two runs with equal front keys",
        visualizer: "sorting",
        scenario: { op: "merge", input: "4, 2, 2, 3" },
        predict: [{
          frame: 14,
          prompt: "The two sorted halves are [2, 4] and [2, 3]. Which 2 should be copied into the first buffer slot?",
          options: ["The 2 from the left half", "The 2 from the right half", "Either 2; ties cannot affect stability"],
          answer: 0,
          explain: "The left half holds the earlier occurrence. Taking it on a tie preserves the original order of the two 2s.",
        }],
      },
      code: {
        pseudocode: [
          "if hi - lo < 2: return",
          "mid <- lo + floor((hi - lo) / 2)",
          "sort(lo, mid); sort(mid, hi)",
          "left <- lo; right <- mid",
          "for k in [lo, hi):",
          "  if right == hi or (left < mid and a[left].key <= a[right].key):",
          "    buffer[k] <- a[left]; left <- left + 1",
          "  else: buffer[k] <- a[right]; right <- right + 1",
          "for k in [lo, hi): a[k] <- buffer[k]",
        ],
        languages: {
          cpp: `#include <cassert>
#include <utility>
#include <vector>

using Item = std::pair<int, char>;  // key, original identity

void sort(std::vector<Item>& a, std::vector<Item>& buffer, int lo, int hi) {
  if (hi - lo < 2) return;
  int mid = lo + (hi - lo) / 2;
  sort(a, buffer, lo, mid);
  sort(a, buffer, mid, hi);
  int left = lo, right = mid;
  for (int k = lo; k < hi; ++k) {
    if (right == hi || (left < mid && a[left].first <= a[right].first))
      buffer[k] = a[left++];
    else
      buffer[k] = a[right++];
  }
  for (int k = lo; k < hi; ++k) a[k] = buffer[k];
}

int main() {
  std::vector<Item> a{{4, 'a'}, {2, 'b'}, {2, 'c'}, {3, 'd'}};
  std::vector<Item> buffer(a.size());
  sort(a, buffer, 0, static_cast<int>(a.size()));
  const std::vector<Item> expected{{2, 'b'}, {2, 'c'}, {3, 'd'}, {4, 'a'}};
  assert(a == expected);
}`,
          java: `import java.util.Arrays;

public class Main {
  static void sort(int[][] a, int[][] buffer, int lo, int hi) {
    if (hi - lo < 2) return;
    int mid = lo + (hi - lo) / 2;
    sort(a, buffer, lo, mid);
    sort(a, buffer, mid, hi);
    int left = lo, right = mid;
    for (int k = lo; k < hi; k++) {
      if (right == hi || (left < mid && a[left][0] <= a[right][0]))
        buffer[k] = a[left++];
      else
        buffer[k] = a[right++];
    }
    for (int k = lo; k < hi; k++) a[k] = buffer[k];
  }

  public static void main(String[] args) {
    int[][] a = {{4, 'a'}, {2, 'b'}, {2, 'c'}, {3, 'd'}};
    sort(a, new int[a.length][], 0, a.length);
    int[][] expected = {{2, 'b'}, {2, 'c'}, {3, 'd'}, {4, 'a'}};
    if (!Arrays.deepEquals(a, expected)) throw new AssertionError();
  }
}`,
          python: `def sort(a, buffer, lo, hi):
    if hi - lo < 2:
        return
    mid = lo + (hi - lo) // 2
    sort(a, buffer, lo, mid)
    sort(a, buffer, mid, hi)
    left, right = lo, mid
    for k in range(lo, hi):
        if right == hi or (left < mid and a[left][0] <= a[right][0]):
            buffer[k] = a[left]
            left += 1
        else:
            buffer[k] = a[right]
            right += 1
    for k in range(lo, hi):
        a[k] = buffer[k]


a = [(4, "a"), (2, "b"), (2, "c"), (3, "d")]
sort(a, [None] * len(a), 0, len(a))
assert a == [(2, "b"), (2, "c"), (3, "d"), (4, "a")]`,
        },
        highlight: [
          { frame: 1, pseudocode: [2, 3], cpp: [9, 10, 11], java: [6, 7, 8], python: [4, 5, 6] },
          { frame: 15, pseudocode: [6, 7], cpp: [14, 15], java: [11, 12], python: [9, 10, 11] },
          { frame: 22, pseudocode: [9], cpp: [19], java: [16], python: [15, 16] },
        ],
      },
      complexity: [
        ["Merge two runs", "Θ(n) time", "Each item moves to the buffer once and back once. Front comparisons stop as soon as either run is exhausted."],
        ["Sort n items (n ≥ 2)", "Θ(n log n) time on every input order", "Balanced splits produce logarithmically many levels, with linear work per full level. This counts the algorithm, excluding rendering and frame snapshots."],
        ["Auxiliary storage", "Θ(n) space", "A single n-slot buffer is reused, with O(log n) additional recursion frames."],
      ],
      pitfalls: [
        "Taking the right front on equal keys reverses tied items across the split. Compare the keys and choose left on equality.",
        "Check that a run still contains an item before reading its front. When it is exhausted, copy the rest of the other run.",
        "Finish reading both source runs before copying the buffer back, so writes cannot overwrite an unread item.",
        "The letters are original record identities, not keys. B0, B1, and so on label buffer slots. A dimmed copy marks a stale source slot for display; it does not represent another input record.",
        "The counters record one comparison while both fronts exist and one write per assignment to the buffer or input. A swap exchanges two positions; merge sort uses none.",
      ],
      practice: [
        { kind: "predict-next-frame", id: "drain", prompt: "The left run is empty and the right run holds [4, 7]. Which key fills the next buffer slot?", options: ["4", "7", "Neither; the merge is finished"], answer: 0, explain: "The remaining run is already sorted. Copy its front first, then keep draining it." },
        { kind: "order-steps", id: "merge-run", prompt: "Order the steps for sorting a nontrivial range.", steps: ["Copy the merged buffer back", "Recursively sort both halves", "Merge the two sorted runs into the buffer"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "left-first", prompt: "Both runs are nonempty. Choose the left front exactly when its key is smaller than or equal to the right key.", code: "takeLeft <- left.key ___ right.key", answer: "<=" },
      ],
      quiz: [
        ["Which ranges need no recursion?", ["Length three or less", "Length zero or one", "Any even length", "Only empty ranges"], 1, "An empty range or singleton has no out-of-order pair."],
        ["When both runs are nonempty, why is it enough to compare their fronts?", ["The longest run always starts lower", "The fronts are always equal", "Each front is its run's smallest remaining item", "The final item in each run has already moved"], 2, "Sorted input puts each run's smallest remaining key at its front."],
        ["Which rule preserves stability across a split?", ["Take left on equal keys", "Take right on equal keys", "Choose the longer run on a tie", "Compare identity instead of key"], 0, "Items in the left half appeared earlier in the input."],
        ["What stops front comparisons during a merge?", ["Both runs contain equal keys", "The buffer is at its midpoint", "The two fronts have unequal keys", "At least one run is exhausted"], 3, "At that point the other run can drain in its existing order."],
        ["What space does this recursive implementation use beyond the input?", ["Θ(1)", "Θ(n log n)", "Θ(n)", "Θ(log n) total"], 2, "The reusable n-slot buffer dominates the logarithmic recursion stack."],
      ],
      problems: [
        ["Merge Sorted Array", "https://leetcode.com/problems/merge-sorted-array/description/", "easy", "merge two indexed runs"],
        ["Merge Two Sorted Lists", "https://leetcode.com/problems/merge-two-sorted-lists/description/", "easy", "advance one sorted front at a time"],
        ["Sort an Array", "https://leetcode.com/problems/sort-an-array/description/", "medium", "recursive sorting with a reusable buffer"],
      ],
      recap: [
        "Sort half-open subranges, then merge their smallest remaining items.",
        "Take from the left run on a tie to preserve original order.",
        "The reusable buffer makes the merge straightforward at the cost of linear extra space.",
      ],
    }),
    bubbleLesson, selectionLesson, insertionLesson, quickLesson, heapLesson, countingLesson, binaryLesson, answerSearchLesson,
  ],
};
