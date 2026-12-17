import { courseLesson, highlight } from "./lesson";

const moduleId = "heaps-and-priority-queues";

const extractLanguages = {
  cpp: `#include <cassert>
#include <utility>
#include <vector>

int extractMin(std::vector<int>& heap) {
  if (heap.empty()) return -1;
  int minimum = heap[0];
  int last = heap.back();
  heap.pop_back();
  int n = static_cast<int>(heap.size());
  if (n == 0) return minimum;
  heap[0] = last;
  int i = 0;
  while (true) {
    int left = 2 * i + 1;
    if (left >= n) break;
    int right = left + 1;
    int smaller = right < n && heap[right] < heap[left] ? right : left;
    if (heap[i] <= heap[smaller]) break;
    std::swap(heap[i], heap[smaller]);
    i = smaller;
  }
  return minimum;
}

int main() {
  std::vector<int> heap{1, 4, 3, 10, 8, 7};
  assert(extractMin(heap) == 1);
  assert((heap == std::vector<int>{3, 4, 7, 10, 8}));
  assert(extractMin(heap) == 3);
  assert((heap == std::vector<int>{4, 8, 7, 10}));
  std::vector<int> empty;
  assert(extractMin(empty) == -1 && empty.empty());
}`,
  java: `import java.util.Arrays;

public class Main {
  static int extractMin(int[] heap, int n) {
    if (n == 0) return -1;
    int minimum = heap[0];
    int last = heap[n - 1];
    n--;
    if (n == 0) return minimum;
    heap[0] = last;
    int i = 0;
    while (true) {
      int left = 2 * i + 1;
      if (left >= n) break;
      int right = left + 1;
      int smaller = right < n && heap[right] < heap[left] ? right : left;
      if (heap[i] <= heap[smaller]) break;
      int temp = heap[i];
      heap[i] = heap[smaller];
      heap[smaller] = temp;
      i = smaller;
    }
    return minimum;
  }

  public static void main(String[] args) {
    int[] heap = {1, 4, 3, 10, 8, 7};
    int n = heap.length;
    if (extractMin(heap, n) != 1) throw new AssertionError();
    n--;
    if (!Arrays.equals(Arrays.copyOf(heap, n), new int[]{3, 4, 7, 10, 8})) throw new AssertionError();
    if (extractMin(heap, n) != 3) throw new AssertionError();
    n--;
    if (!Arrays.equals(Arrays.copyOf(heap, n), new int[]{4, 8, 7, 10})) throw new AssertionError();
    if (extractMin(heap, 0) != -1) throw new AssertionError();
  }
}`,
  python: `def extract_min(heap):
    if not heap:
        return -1
    minimum = heap[0]
    last = heap.pop()
    n = len(heap)
    if n == 0:
        return minimum
    heap[0] = last
    i = 0
    while True:
        left = 2 * i + 1
        if left >= n:
            break
        right = left + 1
        smaller = right if right < n and heap[right] < heap[left] else left
        if heap[i] <= heap[smaller]:
            break
        heap[i], heap[smaller] = heap[smaller], heap[i]
        i = smaller
    return minimum


heap = [1, 4, 3, 10, 8, 7]
assert extract_min(heap) == 1 and heap == [3, 4, 7, 10, 8]
assert extract_min(heap) == 3 and heap == [4, 8, 7, 10]
assert extract_min([]) == -1`,
};

export const heapExtractMinLesson = courseLesson(moduleId, {
  id: "extract-min-and-sift-down", index: 0, title: "Extract-min and sift-down", minutes: 9,
  hook: "An emergency room always treats the most urgent patient next while new patients keep arriving. A binary min-heap keeps the smallest key at the root and repairs itself in O(log n) when that root leaves.",
  concept: {
    title: "Keep the minimum at the root as a partial order stored in an array",
    body: "A min-heap is a complete binary tree stored in a 0-based array: for i > 0 the parent is floor((i − 1) / 2), and index i has left child 2i + 1 and right child 2i + 2 (the root at index 0 has no parent). The heap property says every parent is ≤ both of its children; it does not sort the array. The seed [1, 4, 3, 10, 8, 7] is a valid min-heap even though 3 sits after 4. Peek reads index 0 in O(1). To extract the minimum, record heap[0], move the last array element into index 0, shrink the active length by one, and sift down: compare the moved value with the smaller of its children, swap if that child is smaller, and continue from the child's index until the value is ≤ both children or reaches a leaf. Sift-down follows one root-to-leaf path in a complete tree, at most floor(log₂ n) swaps, so extract-min takes Θ(log n) worst-case time and O(1) extra space.",
  },
  stage: {
    title: "Extract 1 from the min-heap [1, 4, 3, 10, 8, 7] and watch the array and tree sift down together",
    visualizer: "heap-dual",
    scenario: { op: "extract", input: "" },
    predict: [
      {
        frame: 1,
        prompt: "The last leaf 7 now sits at index 0 with children 4 at index 1 and 3 at index 2. Which swap does sift-down make next?",
        options: ["Swap 7 with 4 at index 1", "Swap 7 with 3 at index 2", "Swap 4 with 3 first", "No swap; 7 already fits at the root"],
        answer: 1,
        explain: "Sift-down compares the moved value with the smaller child, 3, and swaps with it so the root stays the minimum.",
      },
      {
        frame: 2,
        prompt: "After swapping, 7 is at index 2 in a 5-element heap. What happens next?",
        options: ["7 swaps with the node at index 5", "7 swaps with its left child", "Sift-down stops because index 2 has no children", "The whole heap is rebuilt from scratch"],
        answer: 2,
        explain: "In a 5-element 0-based heap, index 2's children would be 5 and 6, both out of range, so 7 is a leaf and the heap is settled.",
      },
    ],
  },
  code: {
    pseudocode: [
      "if heap is empty: return -1",
      "minimum <- heap[0]",
      "last <- heap[n - 1]; n <- n - 1",
      "if n == 0: return minimum",
      "heap[0] <- last; i <- 0",
      "while left = 2i + 1 < n:",
      "  smaller <- smaller of left and left + 1 (if it exists)",
      "  if heap[i] <= heap[smaller]: break",
      "  swap(heap[i], heap[smaller]); i <- smaller",
      "return minimum",
    ],
    languages: extractLanguages,
    highlight: [
      highlight(extractLanguages, 0, [2], ["int minimum = heap[0];", "int minimum = heap[0];", "minimum = heap[0]"]),
      highlight(extractLanguages, 1, [3, 4, 5], ["heap[0] = last;", "heap[0] = last;", "heap[0] = last"]),
      highlight(
        extractLanguages,
        2,
        [8, 9],
        ["std::swap(heap[i], heap[smaller]);", "int temp = heap[i];", "heap[i], heap[smaller] = heap[smaller], heap[i]"],
        [1, 3, 1],
      ),
      highlight(extractLanguages, 3, [6], ["if (left >= n) break;", "if (left >= n) break;", "if left >= n:"]),
    ],
  },
  complexity: [
    ["Peek the minimum", "Θ(1) time, Θ(1) space", "The minimum is stored at index 0; reading it does not depend on n, the number of heap elements."],
    ["Extract-min", "Θ(log n) worst-case time, O(1) extra space", "For a heap of n elements, sift-down walks one root-to-leaf path in a complete binary tree, whose height is floor(log₂ n). On the seed it performs 2 key comparisons (compare the children, then compare with the parent) and 1 swap before stopping at a leaf."],
    ["Build a heap bottom-up", "Θ(n) time, Θ(1) extra space for n elements", "The level-sum argument gives n/2·0 + n/4·1 + n/8·2 + … < 2n work: half the nodes are leaves and need no sift. That beats n separate O(log n) inserts, which cost O(n log n)."],
  ],
  pitfalls: [
    "Indexing is 0-based: parent(i) = floor((i − 1) / 2), left child 2i + 1, right child 2i + 2. A 1-based formula shifts every index by one.",
    "Shrink the active length before sifting down so the extracted minimum is no longer inside the heap range.",
    "Compare the moved value with the smaller child. Swapping with the larger child can leave a child smaller than its new parent.",
    "A heap is only partially ordered, not sorted: [1, 4, 3, 10, 8, 7] is valid even though 3 appears after 4.",
    "Heap sort from Module 6 uses the same 0-based array layout and sift-down on a max-heap, moving each extracted root into a detached sorted suffix; this stage shows only the live min-heap.",
    "The snippets return -1 for an empty heap as a sentinel, which is only safe when keys are nonnegative; production APIs usually return an optional or throw instead.",
    "The linked top-K problem keeps a size-k heap in O(n log k) time and O(k) space; the running-median problem keeps two heaps whose sizes differ by at most one, with every max-heap value ≤ every min-heap value, rebalancing after each insert.",
    "The stage accepts at most 15 values in the heap; the seed holds 6.",
  ],
  practice: [
    {
      kind: "predict-next-frame",
      id: "leaf-stops",
      prompt: "The min-heap [2, 5, 3, 9] extracts 2 and moves last element 9 to the root. After 9 swaps with the smaller child 3 at index 2, what happens next?",
      options: ["9 swaps with the node at index 5", "Sift-down stops because index 2 has no children", "9 swaps back to the root", "9 swaps with 5 at index 1"],
      answer: 1,
      explain: "The active heap now has 3 elements, so index 2's children (indices 5 and 6) do not exist. The heap settles as [3, 5, 9].",
    },
    {
      kind: "order-steps",
      id: "extract-steps",
      prompt: "Order the steps of extract-min on a nonempty heap.",
      steps: [
        "Sift the moved value down",
        "Record the root minimum",
        "Move the last element into index 0 and shrink the length",
        "Return the recorded minimum",
      ],
      answer: [1, 2, 0, 3],
    },
    {
      kind: "fill-blank",
      id: "left-child-factor",
      prompt: "Complete the left-child formula for a 0-based binary heap.",
      code: "left(i) = ___ * i + 1",
      answer: "2",
    },
  ],
  quiz: [
    ["Which array is a valid min-heap under 0-based indexing?", ["[1, 4, 3, 10, 8, 7]", "[1, 4, 3, 2, 8, 7]", "[3, 1, 2]", "[2, 3, 1]"], 0, "[1, 4, 3, 10, 8, 7] has 1 ≤ 4 and 3, 4 ≤ 10 and 8, and 3 ≤ 7. Each other array has a child smaller than its parent."],
    ["In a 0-based heap with 5 elements, which indices would be the children of index 2 if they existed?", ["3 and 4", "5 and 6", "4 and 5", "It has no child indices because index 2 is always a leaf"], 1, "Children are 2i + 1 = 5 and 2i + 2 = 6. Both are outside the valid range 0 through 4, so index 2 is a leaf in this 5-element heap."],
    ["What is the worst-case time to extract the minimum from a min-heap of n elements?", ["Θ(1)", "Θ(log n)", "Θ(n)", "Θ(n log n)"], 1, "Sift-down follows one path down a complete binary tree of height floor(log₂ n)."],
    ["Why does sift-down compare the moved value with the smaller child instead of always the left child?", ["The left child may not exist", "Swapping with the larger child could leave a child smaller than its new parent", "The right child is always smaller", "To sort the whole array"], 1, "The parent must be ≤ both children, so the smaller child must move up if either child is smaller than the parent."],
    ["In a 0-based min-heap, which statement is guaranteed?", ["The array is sorted in nondecreasing order", "Every parent is ≤ its children, so the minimum is at the root but the rest is only partially ordered", "Every level is sorted from left to right", "Right children are always ≤ left children"], 1, "The heap property constrains parent–child pairs only; [1, 4, 3, 10, 8, 7] has 4 before 3 with no violation."],
  ],
  problems: [
    ["Last Stone Weight", "https://leetcode.com/problems/last-stone-weight/description/", "easy", "simulate repeated extract of the largest"],
    ["Kth Largest Element in an Array", "https://leetcode.com/problems/kth-largest-element-in-an-array/description/", "medium", "keep a size-k min-heap: O(n log k) time, O(k) space"],
    ["Find Median from Data Stream", "https://leetcode.com/problems/find-median-from-data-stream/description/", "hard", "two heaps: sizes differ by at most one and every max-heap value ≤ every min-heap value, rebalanced after each insert"],
  ],
  recap: [
    "A 0-based min-heap stores parent(i) = floor((i − 1) / 2) with children 2i + 1 and 2i + 2; every parent is ≤ its children.",
    "Extract-min records the root, moves the last element to index 0, shrinks the length, and sifts down past the smaller child in O(log n).",
    "A heap is partially ordered, not sorted; bottom-up build-heap is Θ(n) by the level-sum argument.",
  ],
});
