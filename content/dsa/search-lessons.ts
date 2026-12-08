import { courseLesson, highlight } from "./lesson";

const moduleId = "sorting-and-searching";
const binary = ["Binary Search", "https://leetcode.com/problems/binary-search/description/", "easy", "halve a sorted candidate interval"] as const;
const position = ["Search Insert Position", "https://leetcode.com/problems/search-insert-position/description/", "easy", "find the first index not below the key"] as const;
const range = ["Find First and Last Position of Element in Sorted Array", "https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/description/", "medium", "find both edges of a duplicate-key interval"] as const;
const koko = ["Koko Eating Bananas", "https://leetcode.com/problems/koko-eating-bananas/description/", "medium", "find the first feasible speed"] as const;
const ship = ["Capacity To Ship Packages Within D Days", "https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/description/", "medium", "turn a capacity into a feasibility test"] as const;
const split = ["Split Array Largest Sum", "https://leetcode.com/problems/split-array-largest-sum/description/", "hard", "binary search a monotone limit"] as const;

const searchLanguages = {
  cpp: `#include <cassert>
#include <vector>
int bound(const std::vector<int>& a, int key, bool upper) {
  int lo = 0, hi = static_cast<int>(a.size());
  while (lo < hi) {
    int mid = lo + (hi - lo) / 2;
    if (upper ? a[mid] <= key : a[mid] < key) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
int search(const std::vector<int>& a, int key) {
  int i = bound(a, key, false);
  return i < static_cast<int>(a.size()) && a[i] == key ? i : -1;
}
int main() {
  std::vector<int> a{1, 1, 3, 3, 3, 7};
  assert(bound(a, 3, false) == 2 && bound(a, 3, true) == 5);
  assert(search(a, 3) == 2 && search(a, 4) == -1 && search({}, 1) == -1);
}`,
  java: `public class Main {
  static int bound(int[] a, int key, boolean upper) {
    int lo = 0, hi = a.length;
    while (lo < hi) {
      int mid = lo + (hi - lo) / 2;
      if (upper ? a[mid] <= key : a[mid] < key) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  static int search(int[] a, int key) {
    int i = bound(a, key, false);
    return i < a.length && a[i] == key ? i : -1;
  }
  public static void main(String[] args) {
    int[] a = {1, 1, 3, 3, 3, 7};
    if (bound(a, 3, false) != 2 || bound(a, 3, true) != 5 ||
        search(a, 3) != 2 || search(a, 4) != -1 || search(new int[]{}, 1) != -1) throw new AssertionError();
  }
}`,
  python: `def bound(a, key, upper):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        go_right = a[mid] <= key if upper else a[mid] < key
        if go_right:
            lo = mid + 1
        else:
            hi = mid
    return lo

def search(a, key):
    i = bound(a, key, False)
    return i if i < len(a) and a[i] == key else -1

a = [1, 1, 3, 3, 3, 7]
assert bound(a, 3, False) == 2 and bound(a, 3, True) == 5
assert search(a, 3) == 2 and search(a, 4) == -1 and search([], 1) == -1`,
};

export const binaryLesson = courseLesson(moduleId, {
  id: "binary-search-and-bounds", index: 7, title: "Binary search and bounds", minutes: 10,
  hook: "A match among duplicates is not necessarily the first match. Search for a boundary instead.",
  concept: {
    title: "Keep the first qualifying boundary between lo and hi",
    body: "In an ascending array, [lo, hi) contains unexamined indices. The boundary can also be hi: all indices before lo fail the desired condition, and all at or after hi satisfy it if they are in the array. Compute mid as lo + floor((hi−lo)/2). For lower bound, move lo past a key strictly smaller than target; for upper bound, also move past equality. Otherwise set hi=mid. To find the first exact match, run lower bound and check its candidate if it is inside the array.",
  },
  stage: { title: "Keep searching left when equal", visualizer: "array", scenario: { op: "binary-search", input: "2|1 2 2 2 4 6" },
    predict: [{ frame: 0, prompt: "The first midpoint for [0, 6) sees a 2. For a lower bound, what will the exclusive right boundary become?", options: ["2", "3", "4", "6"], answer: 1, explain: "Equality satisfies the lower-bound condition, so retain mid as a possible boundary by setting hi to 3." }],
  },
  code: {
    pseudocode: ["lo ← 0; hi ← length(a)", "while lo < hi: mid ← lo + floor((hi−lo)/2)", "if a[mid] < key (or ≤ key for upper bound): lo ← mid + 1", "otherwise hi ← mid", "return lo; for exact search check bounds and equality"],
    languages: searchLanguages,
    highlight: [
      highlight(searchLanguages, 1, [2, 4], ["else hi = mid", "else hi = mid", "hi = mid"]),
      highlight(searchLanguages, 2, [2, 4], ["else hi = mid", "else hi = mid", "hi = mid"]),
      highlight(searchLanguages, 3, [2, 3], ["lo = mid + 1", "lo = mid + 1", "lo = mid + 1"]),
      highlight(searchLanguages, 4, [5], ["a[i] == key", "a[i] == key", "a[i] == key"]),
    ],
  },
  complexity: [
    ["Search a sorted input", "O(log(n+1)) key comparisons for n ≥ 1, O(1) extra space", "Each comparison halves the remaining index count, and exact search may check one more key."],
    ["Compare with a linear scan", "Θ(n) worst-case comparisons for n ≥ 1", "In the displayed input, linear scan finds the first 2 after two checks; binary search uses four. Binary search’s worst-case advantage grows with n."],
  ],
  pitfalls: ["Bounds can return n. Exact search returns −1 for absence; never read a[n]. Empty input needs no key comparisons.", "The upper bound is the first key strictly greater than target. The count of target occurrences is upper − lower.", "Grey cells mark slots excluded from the current interval. The lab validates sorted input separately; the snippets assume it."],
  practice: [
    { kind: "predict-next-frame", id: "upper-equal", prompt: "When upper bound sees equality at mid, which assignment is next?", options: ["hi = mid", "lo = mid + 1", "return mid"], answer: 1, explain: "The upper bound must pass all equal keys." },
    { kind: "order-steps", id: "exact-search-order", prompt: "Order the steps to return an existing key’s first index.", steps: ["Check equality", "Find lower bound", "Check index is inside array"], answer: [1, 2, 0] },
    { kind: "fill-blank", id: "midpoint", prompt: "Complete the midpoint formula with the left boundary variable.", code: "mid = ___ + floor((hi - lo) / 2)", answer: "lo" },
  ],
  quiz: [
    ["Which precondition enables this halving rule?", ["The array is sorted ascending", "The keys are unique", "The length is even", "The array is nonempty"], 0, "Sorted order makes each boundary predicate monotone."],
    ["What is lower bound of 2 in [1, 2, 2, 4]?", ["0", "1", "2", "3"], 1, "Index 1 is the first key at least 2."],
    ["What is upper bound of 2 in [1, 2, 2, 4]?", ["0", "1", "2", "3"], 3, "Index 3 is the first key greater than 2."],
    ["What does exact search return if the bound is n?", ["n", "n−1", "−1", "0"], 2, "There is no in-range candidate to check."],
    ["Why use mid + 1 when moving lo?", ["To skip a candidate already known to fail", "To include the midpoint", "To move hi instead", "To keep the interval unchanged"], 0, "All positions up to and including mid fail the condition."],
  ],
  problems: [[...binary], [...position], [...range]],
  recap: ["Name the half-open interval and predicate.", "Lower and upper bounds differ on equality.", "Check the lower-bound candidate for exact search."],
});

const answerLanguages = {
  cpp: `#include <algorithm>
#include <cassert>
#include <vector>
int minSpeed(const std::vector<int>& piles, int hours) {
  if (piles.empty() || hours < static_cast<int>(piles.size())) return -1;
  int lo = 1, hi = *std::max_element(piles.begin(), piles.end());
  while (lo < hi) {
    int mid = lo + (hi - lo) / 2;
    long long needed = 0;
    for (int pile : piles) needed += 1 + (pile - 1) / mid;
    if (needed <= hours) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
int main() {
  assert(minSpeed({2, 5, 9}, 5) == 5);
  assert(minSpeed({2, 5, 9}, 2) == -1);
  assert(minSpeed({1}, 1) == 1);
}`,
  java: `public class Main {
  static int minSpeed(int[] piles, int hours) {
    if (piles.length == 0 || hours < piles.length) return -1;
    int lo = 1, hi = 1;
    for (int pile : piles) hi = Math.max(hi, pile);
    while (lo < hi) {
      int mid = lo + (hi - lo) / 2;
      long needed = 0;
      for (int pile : piles) needed += 1 + (pile - 1) / mid;
      if (needed <= hours) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  }
  public static void main(String[] args) {
    if (minSpeed(new int[]{2, 5, 9}, 5) != 5 || minSpeed(new int[]{2, 5, 9}, 2) != -1
        || minSpeed(new int[]{1}, 1) != 1) throw new AssertionError();
  }
}`,
  python: `def min_speed(piles, hours):
    if not piles or hours < len(piles):
        return -1
    lo, hi = 1, max(piles)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        needed = sum(1 + (pile - 1) // mid for pile in piles)
        if needed <= hours:
            hi = mid
        else:
            lo = mid + 1
    return lo

assert min_speed([2, 5, 9], 5) == 5
assert min_speed([2, 5, 9], 2) == -1
assert min_speed([1], 1) == 1`,
};

export const answerSearchLesson = courseLesson(moduleId, {
  id: "search-on-the-answer", index: 8, title: "Binary search on the answer", minutes: 10,
  hook: "There is no sorted array of answers. Build a yes/no test on a range of speeds instead.",
  concept: {
    title: "Find the smallest feasible speed",
    body: "Given positive pile sizes, a worker processes up to speed items from one pile per hour, with no mixing piles in one hour. A speed is feasible when the sum of ceil(pile/speed) fits the hour budget. This predicate stays true once it becomes true as speed increases. If the budget is smaller than the pile count, no speed works. Otherwise max(piles) is feasible and the minimum lies in the closed range [1, max(piles)]. Empty input is outside the exercise and returns −1.",
  },
  stage: { title: "Discard infeasible speeds and keep feasible midpoints", visualizer: "array", scenario: { op: "answer-search", input: "7|3 6 7 11" },
    predict: [{ frame: 0, prompt: "At the first candidate speed of 6, how many hours do the four piles need?", options: ["4", "5", "6", "7"], answer: 2, explain: "The four piles need 1, 1, 2, and 2 hours, for a total of 6." }],
  },
  code: {
    pseudocode: ["if empty or hours < number of piles: return −1", "lo ← 1; hi ← max(piles)", "while lo < hi: mid ← lo + floor((hi−lo)/2)", "sum ceil(pile/mid) for each pile", "if feasible: hi ← mid; otherwise lo ← mid + 1", "return lo"],
    languages: answerLanguages, highlight: [
      highlight(answerLanguages, 1, [3, 4, 5], ["if (needed <= hours)", "if (needed <= hours)", "if needed <= hours"]),
      ...[2, 3].map((frame) => highlight(answerLanguages, frame, [3, 4, 5], ["else lo = mid + 1", "else lo = mid + 1", "lo = mid + 1"])),
    ],
  },
  complexity: [
    ["n piles, M largest pile", "O(n log(M+1)) time, O(1) auxiliary space", "Finding the maximum takes one scan. Each predicate evaluation scans all piles, and the candidate range halves."],
    ["Compare with scanning speeds", "O(nM) worst-case time", "Linear search for the first feasible speed may test every integer from 1 through M."],
  ],
  pitfalls: ["The stage caps the input at eight positive piles and counts feasibility tests and pile reads inside them, excluding the setup scan.", "An exact division needs no extra hour. For positive integers, 1 + (pile−1) / speed with integer division implements the ceiling.", "This search uses a closed answer interval; hi is feasible, and all speeds smaller than lo are infeasible."],
  practice: [
    { kind: "predict-next-frame", id: "feasible-mid", prompt: "A candidate midpoint is feasible. Which boundary changes?", options: ["lo = mid + 1", "hi = mid", "Both become mid + 1"], answer: 1, explain: "Retain mid as a possible minimum and discard larger choices." },
    { kind: "order-steps", id: "answer-search-order", prompt: "Order one loop iteration.", steps: ["Update the interval", "Choose the midpoint", "Evaluate feasibility"], answer: [1, 2, 0] },
    { kind: "fill-blank", id: "answer-search-mid", prompt: "Fill the integer offset after an infeasible midpoint.", code: "lo = mid + ___", answer: "1" },
  ],
  quiz: [
    ["Why is the predicate monotone?", ["A higher speed cannot increase needed hours", "Piles are sorted", "The number of piles doubles", "Only one speed is feasible"], 0, "Each ceiling term stays the same or decreases."],
    ["When is there no solution for positive piles?", ["Hours equal the pile count", "Hours exceed the largest pile", "Hours are fewer than the piles", "The largest pile is one"], 2, "Every pile requires at least one hour."],
    ["If a midpoint is infeasible, what can be discarded?", ["Only higher speeds", "Only the midpoint", "Nothing", "The midpoint and all smaller speeds"], 3, "Slowing down cannot make the total feasible."],
    ["Which upper bound is feasible when hours ≥ pile count?", ["1 always", "The largest pile", "The smallest pile always", "0"], 1, "Every pile takes one hour at that speed."],
    ["What makes cost greater than a plain array binary search?", ["Copying a sorted array", "Scanning piles in each predicate evaluation", "Two pivots per iteration", "The need to sort the piles"], 1, "Each midpoint requires evaluating the feasibility condition."],
  ],
  problems: [[...koko], [...ship], [...split]],
  recap: ["Choose a monotone feasibility test.", "Bracket the first possible answer.", "Halve the range and separately count predicate work."],
});
