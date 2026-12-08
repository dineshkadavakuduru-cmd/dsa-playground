import type { Module } from "@/app/_lib/content/schema";
import { courseLesson } from "./lesson";

const moduleId = "arrays-and-strings";

export const module01Arrays: Module = {
  id: moduleId,
  index: 1,
  title: "Arrays and strings",
  blurb: "Use indexing, opposing pointers, moving windows, and cumulative totals to avoid repeated work.",
  tags: ["arrays", "strings", "prefix-sums"],
  lessons: [
    courseLesson(moduleId, {
      id: "static-and-dynamic-arrays", index: 0, title: "Static and dynamic arrays", minutes: 8,
      hook: "An editor can append characters as you type without knowing the final document length. A dynamic array makes this cheap by keeping some spare slots.",
      concept: {
        title: "Length counts live items; capacity counts allocated slots",
        body: "A fixed-size array cannot gain slots after allocation. A packed dynamic array grows into spare capacity, and when full it may allocate a larger buffer and move its live elements. Growing by a multiplicative factor spreads the cost of those moves across many appends. Both layouts can compute an indexed slot directly.",
      },
      stage: {
        title: "Append into the next logical slot", visualizer: "array", scenario: { op: "append", input: "8" },
        predict: [{ frame: 0, prompt: "Six cells are live. Which index receives the appended 8?", options: ["5", "6", "7", "8"], answer: 1, explain: "The first unused logical position is at the old length, 6. The stage depicts slots in use, not spare capacity." }],
      },
      code: {
        pseudocode: ["n <- length(array)", "if n == capacity: grow the backing storage", "array[n] <- value", "length <- n + 1"],
        languages: {
          cpp: `#include <cassert>
#include <vector>

int main() {
  int fixed[] = {5, 2, 9, 4, 7, 1};
  std::vector<int> a(fixed, fixed + 6);
  a.push_back(8);
  assert(a.size() == 7 && a[6] == 8);
}`,
          java: `import java.util.ArrayList;

public class Main {
  public static void main(String[] args) {
    int[] fixed = {5, 2, 9, 4, 7, 1};
    ArrayList<Integer> a = new ArrayList<>();
    for (int value : fixed) a.add(value);
    a.add(8);
    if (a.size() != 7 || a.get(6) != 8) throw new AssertionError();
  }
}`,
          python: `a = [5, 2, 9, 4, 7, 1]
a.append(8)
assert len(a) == 7 and a[6] == 8`,
        },
        highlight: [{ frame: 0, pseudocode: [1], cpp: [6], java: [6, 7], python: [1] }, { frame: 1, pseudocode: [3, 4], cpp: [7], java: [8], python: [2] }],
      },
      complexity: [
        ["Index by position", "O(1) time", "Direct addressing does not depend on array length."],
        ["Append with geometric growth", "O(1) amortized, O(n) worst case", "A single resize may move all n elements, but total moves over n appends are bounded by a geometric series."],
        ["Insert at the front", "O(n) time", "With a packed layout and no offset, every live element must shift."],
      ],
      pitfalls: ["An array with capacity eight and length six has no live element at index six yet.", "A vector resize can invalidate pointers and references into its old storage."],
      practice: [
        { kind: "predict-next-frame", id: "full", prompt: "A packed array's length and capacity are both four. What must happen before append?", options: ["Grow capacity", "Sort the array", "Remove the first value"], answer: 0, explain: "All four existing slots are occupied." },
        { kind: "order-steps", id: "append", prompt: "Finish resizing the full buffer, then append. What is the order?", steps: ["Write into the first new live slot", "Allocate a larger buffer", "Move the live elements"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "index", prompt: "Complete the zero-based index for the new element.", code: "array[___] <- value", answer: "length" },
      ],
      quiz: [
        ["For a fixed-size array of length four, what is the last valid zero-based index?", ["4", "1", "3", "5"], 2, "The indices begin at zero and end at length minus one."],
        ["What does capacity measure?", ["Allocated slots", "Distinct values", "Last index", "Time to copy"], 0, "Capacity includes space reserved for future elements."],
        ["When may append need to move the old elements?", ["Whenever the new value is negative", "When capacity is exhausted", "After every read", "Only when the array is empty"], 1, "A full buffer may need a new allocation."],
        ["With geometric growth, what is the tight amortized time for one append?", ["Θ(log n)", "Θ(n)", "Θ(n²)", "Θ(1)"], 3, "A series of appends pays for the occasional resize."],
        ["Which operation may move all the values even if there is room?", ["Read index zero", "Read the last item", "Insert at index zero", "Get the length"], 2, "Every live slot shifts right on a packed front insertion."],
      ],
      problems: [
        ["Concatenation of Array", "https://leetcode.com/problems/concatenation-of-array/description/", "easy", "writing by index"],
        ["Plus One", "https://leetcode.com/problems/plus-one/description/", "easy", "carry and output growth"],
        ["Remove Element", "https://leetcode.com/problems/remove-element/description/", "easy", "logical length"],
      ],
      recap: ["Separate what is allocated from what is live.", "Resize cost is occasional; amortized does not mean guaranteed per operation."],
    }),
    courseLesson(moduleId, {
      id: "two-pointers", index: 1, title: "Two pointers", minutes: 8,
      hook: "To check whether a string reads the same backward, compare mirrored positions. You can move inward without making a reversed copy.",
      concept: {
        title: "Each iteration accounts for a pair",
        body: "Start one pointer at each end. Compare those values, then move both one position inward. When they meet, a middle element is its own mirror; when they cross, no pair remains. The stage shows the traversal on a row of numbers, and the code counts mismatched pairs in an ASCII string.",
      },
      stage: {
        title: "Follow the mirrored positions", visualizer: "array", scenario: { op: "two-pointers", input: "" },
        predict: [{ frame: 0, prompt: "The first pair is at indices 0 and 5. Which pair is next?", options: ["0 and 4", "1 and 4", "2 and 3", "1 and 5"], answer: 1, explain: "The left pointer increases by one and the right pointer decreases by one." }],
      },
      code: {
        pseudocode: ["left <- 0; right <- length(s) - 1", "count <- 0", "while left < right:", "  if s[left] != s[right]: count <- count + 1", "  left <- left + 1; right <- right - 1", "return count"],
        languages: {
          cpp: `#include <cassert>
#include <string>

int mismatches(const std::string& s) {
  int count = 0;
  for (std::size_t left = 0; left < s.size() / 2; ++left)
    count += s[left] != s[s.size() - 1 - left];
  return count;
}

int main() { assert(mismatches("lever") == 1); }`,
          java: `public class Main {
  static int mismatches(String s) {
    int count = 0;
    for (int left = 0, right = s.length() - 1; left < right; left++, right--)
      if (s.charAt(left) != s.charAt(right)) count++;
    return count;
  }
  public static void main(String[] args) {
    if (mismatches("lever") != 1) throw new AssertionError();
  }
}`,
          python: `def mismatches(s):
    left, right = 0, len(s) - 1
    count = 0
    while left < right:
        count += s[left] != s[right]
        left += 1
        right -= 1
    return count

assert mismatches("lever") == 1`,
        },
        highlight: [0, 1, 2].map((frame) => ({ frame, pseudocode: [3, 4, 5], cpp: [6, 7], java: [4, 5], python: [4, 5, 6, 7] })),
      },
      complexity: [
        ["Inspect all mirrored pairs", "Θ(n) time", "There are floor(n / 2) comparisons in the counting example."],
        ["Working storage", "O(1) extra", "The two positions and the mismatch count fit in a fixed number of variables."],
      ],
      pitfalls: ["For a mirror check, use left < right so the middle element is not compared with itself.", "Define what a character means before generalizing beyond ASCII. Bytes, UTF-16 code units, and visible characters are different."],
      practice: [
        { kind: "predict-next-frame", id: "pairs", prompt: "With indices 2 and 4 active, which positions meet next?", options: ["2 and 3", "3 and 4", "3 and 3"], answer: 2, explain: "Both pointers move one position inward. They meet at 3, so the comparison loop stops." },
        { kind: "order-steps", id: "sweep", prompt: "Order the actions for a mirrored comparison.", steps: ["Move the pointers inward", "Start at the ends", "Compare the active pair"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "stop", prompt: "Fill in the condition to continue comparing distinct positions.", code: "while left ___ right", answer: "<" },
      ],
      quiz: [
        ["Where does the right pointer start for an array of length n?", ["n", "n - 1", "0", "n / 2"], 1, "The last zero-based index is n - 1."],
        ["How many pair comparisons does the full counting scan perform on seven items?", ["2", "4", "7", "3"], 3, "Three pairs surround one middle value."],
        ["When is the mirror scan finished?", ["When left meets or passes right", "When any number is zero", "When left reaches index 0", "Only when both pass the array end"], 0, "No unmatched pair exists once the pointers meet or cross."],
        ["Which edit keeps this algorithm O(1) in auxiliary space?", ["Copy the entire string twice", "Keep a separate array for every pair", "Keep a mismatch counter", "Save every visited index"], 2, "One scalar count has fixed space cost."],
        ["What condition makes the shown mirror test report a palindrome?", ["The length is odd", "Every pair is a mismatch", "The first pair matches", "The mismatch count is zero"], 3, "Every mirrored pair must match."],
      ],
      problems: [
        ["Valid Palindrome", "https://leetcode.com/problems/valid-palindrome/description/", "easy", "compare mirrored characters"],
        ["Reverse String", "https://leetcode.com/problems/reverse-string/description/", "easy", "swap mirrored elements"],
        ["Two Sum II - Input Array Is Sorted", "https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/description/", "medium", "move one endpoint using sorted order"],
      ],
      recap: ["A mirror walk accounts for one pair per iteration.", "State which position moves and why before generalizing to other two-pointer problems."],
    }),
    courseLesson(moduleId, {
      id: "sliding-window", index: 2, title: "Sliding window", minutes: 8,
      hook: "To find the busiest three-hour stretch, neighboring candidate stretches reuse two of the same hours. Keep their contribution instead of adding it again.",
      concept: {
        title: "Subtract the old entry; add the new entry",
        body: "A window is contiguous. For a fixed width k, compute the first total, then slide it right by subtracting the element leaving the window and adding the element entering it. This works for signed numbers too; the separate rule of shrinking a variable window when its sum is too big needs more assumptions.",
      },
      stage: {
        title: "Roll a three-cell sum across the row", visualizer: "array", scenario: { op: "window", input: "" },
        predict: [{ frame: 0, prompt: "The current sum is 16. Drop 5 and add 4: what is the next sum?", options: ["12", "14", "15", "20"], answer: 2, explain: "16 − 5 + 4 = 15." }],
      },
      code: {
        pseudocode: ["sum <- sum of first k values; best <- sum", "for each next value a[i]:", "  sum <- sum - a[i - k] + a[i]", "  best <- max(best, sum)", "return best"],
        languages: {
          cpp: `#include <algorithm>
#include <cassert>

int main() {
  const int a[] = {5, 2, 9, 4, 7, 1};
  const int k = 3;
  int sum = a[0] + a[1] + a[2], best = sum;
  for (int i = k; i < 6; ++i) {
    sum += a[i] - a[i - k];
    best = std::max(best, sum);
  }
  assert(best == 20);
}`,
          java: `public class Main {
  public static void main(String[] args) {
    int[] a = {5, 2, 9, 4, 7, 1};
    int k = 3, sum = a[0] + a[1] + a[2], best = sum;
    for (int i = k; i < a.length; i++) {
      sum += a[i] - a[i - k];
      best = Math.max(best, sum);
    }
    if (best != 20) throw new AssertionError();
  }
}`,
          python: `a = [5, 2, 9, 4, 7, 1]
k = 3
total = best = sum(a[i] for i in range(k))
for i in range(k, len(a)):
    total += a[i] - a[i - k]
    best = max(best, total)
assert best == 20`,
        },
        highlight: [
          { frame: 0, pseudocode: [1], cpp: [7], java: [4], python: [3] },
          ...[1, 2, 3].map((frame) => ({ frame, pseudocode: [2, 3, 4], cpp: [8, 9, 10], java: [5, 6, 7], python: [4, 5, 6] })),
        ],
      },
      complexity: [
        ["Find the largest length-k sum", "Θ(n) time", "Read k items for the first sum and update once per remaining item."],
        ["Working storage", "O(1) extra", "Only the running total, best total and index are stored."],
      ],
      pitfalls: ["Reject inputs where k is zero or exceeds the input length if your algorithm assumes a nonempty full window.", "Initialize the maximum from the first valid window. Zero is wrong when all windows have negative sums."],
      practice: [
        { kind: "predict-next-frame", id: "incoming", prompt: "For width two on [2, 4, 9], what is the second window's sum?", options: ["6", "11", "13"], answer: 2, explain: "Remove 2 and add 9 to the first total 6." },
        { kind: "order-steps", id: "window-order", prompt: "A slide is implemented as separate operations: remove, add, then record. Put them in order.", steps: ["Record the new total", "Add the incoming number", "Subtract the outgoing number"], answer: [2, 1, 0] },
        { kind: "fill-blank", id: "outgoing", prompt: "When a[i] enters a width-k window, how far behind i is the outgoing index?", code: "sum <- sum + a[i] - a[i - ___]", answer: "k" },
      ],
      quiz: [
        ["What is required of the items in a window?", ["They are adjacent", "They are sorted", "They are distinct", "They sum to zero"], 0, "A window is a contiguous interval."],
        ["What changes in one width-three slide?", ["Two elements leave", "The width grows", "One leaves and one enters", "All elements change"], 2, "Neighboring windows share the middle two slots of their union."],
        ["Which formula counts width-k windows for every valid n and k?", ["n + k", "k", "n - k", "n - k + 1"], 3, "The starts are 0 through n - k, inclusive."],
        ["Which values can the fixed-width rolling sum handle?", ["Positive values only", "Signed values too", "Zeros only", "No duplicates"], 1, "The update is exact addition and subtraction regardless of sign, assuming no arithmetic overflow."],
        ["Which time bound describes a sum update independently of n and k?", ["Θ(k)", "Θ(n)", "Θ(1)", "Θ(nk)"], 2, "One subtraction and one addition suffice."],
      ],
      problems: [
        ["Maximum Average Subarray I", "https://leetcode.com/problems/maximum-average-subarray-i/description/", "easy", "fixed-width sum"],
        ["Minimum Size Subarray Sum", "https://leetcode.com/problems/minimum-size-subarray-sum/description/", "medium", "variable window with positive numbers"],
        ["Longest Substring Without Repeating Characters", "https://leetcode.com/problems/longest-substring-without-repeating-characters/description/", "medium", "variable window with a uniqueness invariant"],
      ],
      recap: ["Reuse the overlap between neighboring windows.", "Fixed width determines the outgoing index exactly."],
    }),
    courseLesson(moduleId, {
      id: "prefix-sums", index: 3, title: "Prefix sums", minutes: 8,
      hook: "A dashboard needs totals for many different time ranges. One table of running totals lets each query read two entries instead of re-scanning the range.",
      concept: {
        title: "Store the total before each boundary",
        body: "Let prefix[i] be the sum of the first i values, so prefix[0] is zero. The half-open range [left, right) includes left but excludes right. Subtract prefix[left] from prefix[right] to cancel everything before left.",
      },
      stage: {
        title: "Build and query the cumulative table", visualizer: "array", scenario: { op: "prefix-sums", input: "2 5" },
        predict: [
          { frame: 2, prompt: "The first two values total 7. Adding the next value, 9, makes which prefix sum?", options: ["9", "16", "18", "20"], answer: 1, explain: "prefix[3] = prefix[2] + a[2] = 7 + 9 = 16." },
          { frame: 6, prompt: "The next frame queries [2, 5). What is 27 minus 7?", options: ["7", "16", "20", "27"], answer: 2, explain: "The boundary at 5 is 27; the boundary at 2 is 7." },
        ],
      },
      code: {
        pseudocode: ["prefix[0] <- 0", "for i from 0 through n - 1:", "  prefix[i + 1] <- prefix[i] + a[i]", "rangeSum(left, right) <- prefix[right] - prefix[left]"],
        languages: {
          cpp: `#include <cassert>
#include <vector>

int main() {
  const std::vector<int> a{5, 2, 9, 4, 7, 1};
  std::vector<long long> p(a.size() + 1, 0);
  for (std::size_t i = 0; i < a.size(); ++i) p[i + 1] = p[i] + a[i];
  assert(p[5] - p[2] == 20);
}`,
          java: `public class Main {
  public static void main(String[] args) {
    int[] a = {5, 2, 9, 4, 7, 1};
    long[] p = new long[a.length + 1];
    for (int i = 0; i < a.length; i++) p[i + 1] = p[i] + a[i];
    if (p[5] - p[2] != 20) throw new AssertionError();
  }
}`,
          python: `a = [5, 2, 9, 4, 7, 1]
p = [0]
for value in a:
    p.append(p[-1] + value)
assert p[5] - p[2] == 20`,
        },
        highlight: [
          { frame: 0, pseudocode: [1], cpp: [6], java: [4], python: [2] },
          ...[1, 2, 3, 4, 5, 6].map((frame) => ({ frame, pseudocode: [2, 3], cpp: [7], java: [5], python: [3, 4] })),
          { frame: 7, pseudocode: [4], cpp: [8], java: [6], python: [5] },
        ],
      },
      complexity: [
        ["Preprocess n elements", "Θ(n) time and space", "Compute each new boundary once and store n + 1 entries, including the empty prefix."],
        ["One query after preprocessing", "O(1) time", "Two indexed reads and one subtraction give the range total."],
      ],
      pitfalls: ["Inclusive [left, right] uses prefix[right + 1] - prefix[left].", "The table becomes stale after an update. For frequent point updates and range queries, a Fenwick tree is a different trade-off.", "Use a numeric type wide enough for cumulative totals."],
      practice: [
        { kind: "predict-next-frame", id: "range", prompt: "In the stage's last frame, what does the [2, 5) query return?", options: ["7", "20", "27"], answer: 1, explain: "prefix[5] − prefix[2] = 27 − 7." },
        { kind: "order-steps", id: "prefix-build", prompt: "Order preprocessing and querying.", steps: ["Subtract the two boundary totals", "Set prefix[0] to zero", "Accumulate the remaining prefixes"], answer: [1, 2, 0] },
        { kind: "fill-blank", id: "empty-prefix", prompt: "What is the sum before the first element?", code: "prefix[0] <- ___", answer: "0" },
      ],
      quiz: [
        ["Which formula gives the prefix table size for every n?", ["n - 1", "n", "n + 1", "2n"], 2, "A boundary exists before the first item and after every item."],
        ["Which expression answers the half-open sum [l, r)?", ["prefix[r] + prefix[l]", "prefix[r] - prefix[l]", "prefix[r + 1] - prefix[l]", "prefix[l] - prefix[r]"], 1, "Subtracting the left prefix removes the elements outside the range."],
        ["What does the empty query [l, l) always return?", ["0", "l", "prefix[l]", "The last item"], 0, "Identical boundary totals cancel."],
        ["Can a sum prefix decrease?", ["Only at index zero", "Never", "Only when the array is empty", "Yes, after a negative element"], 3, "Adding a negative element decreases the cumulative total."],
        ["After changing an array value, what is true of the old table?", ["Every prefix remains valid", "Only index zero must change", "Later boundary totals may be stale", "The array becomes sorted"], 2, "Every prefix that includes the changed position must reflect the update."],
      ],
      problems: [
        ["Running Sum of 1d Array", "https://leetcode.com/problems/running-sum-of-1d-array/", "easy", "build cumulative sums"],
        ["Range Sum Query - Immutable", "https://leetcode.com/problems/range-sum-query-immutable/description/", "easy", "subtract two prefixes"],
        ["Find Pivot Index", "https://leetcode.com/problems/find-pivot-index/description/", "easy", "balance left and right sums"],
      ],
      recap: ["A prefix contains the items strictly before its boundary.", "Pay once to build the table; query each unchanged range with one subtraction."],
    }),
  ],
};
