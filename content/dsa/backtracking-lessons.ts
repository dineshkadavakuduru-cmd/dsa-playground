import { courseLesson, highlight } from "./lesson";

const fibonacci = ["Fibonacci Number", "https://leetcode.com/problems/fibonacci-number/description/", "easy", "reuse results for repeated indices"] as const;
const stairs = ["Climbing Stairs", "https://leetcode.com/problems/climbing-stairs/description/", "easy", "identify two overlapping smaller calls"] as const;
const subsets = ["Subsets", "https://leetcode.com/problems/subsets/description/", "medium", "choose to include or exclude a value"] as const;
const permutations = ["Permutations", "https://leetcode.com/problems/permutations/description/", "medium", "choose an unused input position"] as const;
const unique = ["Permutations II", "https://leetcode.com/problems/permutations-ii/description/", "medium", "skip duplicate choices at one depth"] as const;
const queens = ["N-Queens", "https://leetcode.com/problems/n-queens/description/", "hard", "prune columns and diagonals"] as const;
const queensCount = ["N-Queens II", "https://leetcode.com/problems/n-queens-ii/description/", "hard", "count safe complete boards"] as const;
const moduleId = "recursion-and-backtracking";

const fibLanguages = {
  cpp: `#include <cassert>
#include <unordered_map>
int naive(int n) {
  if (n < 2) return n;
  int left = naive(n - 1);
  return left + naive(n - 2);
}
int memoized(int n, std::unordered_map<int, int>& memo) {
  const auto hit = memo.find(n);
  if (hit != memo.end()) return hit->second;
  if (n < 2) return memo[n] = n;
  int left = memoized(n - 1, memo);
  int right = memoized(n - 2, memo);
  return memo[n] = left + right;
}
int main() {
  std::unordered_map<int, int> memo;
  assert(naive(5) == 5 && memoized(5, memo) == 5);
  assert(memoized(0, memo) == 0);
}`,
  java: `import java.util.HashMap;
import java.util.Map;
public class Main {
  static int naive(int n) {
    if (n < 2) return n;
    int left = naive(n - 1);
    return left + naive(n - 2);
  }
  static int memoized(int n, Map<Integer, Integer> memo) {
    Integer hit = memo.get(n);
    if (hit != null) return hit;
    if (n < 2) {
      memo.put(n, n);
      return n;
    }
    int left = memoized(n - 1, memo);
    int right = memoized(n - 2, memo);
    memo.put(n, left + right);
    return left + right;
  }
  public static void main(String[] args) {
    Map<Integer, Integer> memo = new HashMap<>();
    if (naive(5) != 5 || memoized(5, memo) != 5 || memoized(0, memo) != 0) throw new AssertionError();
  }
}`,
  python: `def naive(n):
    if n < 2:
        return n
    left = naive(n - 1)
    return left + naive(n - 2)

def memoized(n, memo):
    if n in memo:
        return memo[n]
    if n < 2:
        memo[n] = n
        return n
    left = memoized(n - 1, memo)
    right = memoized(n - 2, memo)
    memo[n] = left + right
    return memo[n]

assert naive(5) == memoized(5, {}) == 5
assert memoized(0, {}) == 0`,
};

export const fibonacciLesson = courseLesson(moduleId, {
  id: "recursion-trees-and-memoization", index: 1, title: "Recursion trees and memoization", minutes: 9,
  hook: "A recursion tree can call the same function with the same argument from several branches. Can those calls share the result?",
  concept: {
    title: "Cache the result for an argument",
    body: "For nonnegative n, F(0)=0, F(1)=1, and larger results add F(n−1) and F(n−2), evaluated in that order. In the naive tree, F(2) expands once under F(3) and again as a direct child of F(4). A fresh memo starts empty. Store each result, including zero, so later calls with the same argument return immediately.",
  },
  stage: {
    title: "Trace a second call for the same argument", visualizer: "recursion-tree",
    scenario: { op: "fibonacci-memo", input: "4" },
    predict: [{ frame: 11, prompt: "This call enters F(2) again. How many children will it have?", options: ["0", "1", "2", "3"], answer: 0, explain: "F(2) was cached in the earlier branch. The call is counted, but it returns without recursing." }],
  },
  code: {
    pseudocode: ["if memo contains n: return memo[n]", "if n < 2: save and return n", "left ← F(n−1); right ← F(n−2)", "memo[n] ← left + right; return memo[n]"],
    languages: fibLanguages,
    highlight: [
      highlight(fibLanguages, 4, [2], ["return memo[n] = n", "memo.put(n, n)", "memo[n] = n"], [1, 2, 2]),
      highlight(fibLanguages, 9, [1], ["if (hit != memo.end())", "if (hit != null)", "return memo[n]"]),
      highlight(fibLanguages, 12, [1], ["if (hit != memo.end())", "if (hit != null)", "return memo[n]"]),
      highlight(fibLanguages, 13, [4], ["return memo[n] = left", "memo.put(n, left", "memo[n] = left"], [1, 2, 2]),
    ],
  },
  complexity: [
    ["Naive Fibonacci", "Θ(φⁿ) time, Θ(n) stack for n ≥ 2", "The work recurrence has the same additive shape as Fibonacci; φ is approximately 1.618."],
    ["Memoized Fibonacci", "Expected Θ(n) time and Θ(n) space for n ≥ 2", "At most n+1 different arguments are evaluated, with constant expected map work per call. These are operation counts under fixed-cost arithmetic."],
  ],
  pitfalls: [
    "The call counter includes hits. For F(4), the naive lab has nine calls; the memoized lab has seven calls and two cache hits.",
    "Use an explicit presence test; a cached 0 is a valid result. The lab caps n at six for the tree.",
  ],
  practice: [
    { kind: "predict-next-frame", id: "cache-reuse", prompt: "F(2) is already cached. What does the next call to F(2) do?", options: ["Expand two children", "Return the cached result", "Erase F(2)"], answer: 1, explain: "The argument key matches an existing entry." },
    { kind: "order-steps", id: "memo-order", prompt: "Order work for a new non-base argument.", steps: ["Save the sum", "Check the cache", "Compute both children"], answer: [1, 2, 0] },
    { kind: "fill-blank", id: "fib-base", prompt: "Enter the exclusive upper bound on the base-case indices.", code: "if n < ___: return n", answer: "2" },
  ],
  quiz: [
    ["Which value is F(0)?", ["0", "1", "2", "Undefined"], 0, "Zero is an explicit base case."],
    ["What is the memo key here?", ["Depth", "Argument n", "Child order", "Return time"], 1, "The result depends on the argument."],
    ["What changes when a call hits the cache?", ["Its result", "Its argument", "It skips evaluating children", "It is omitted from the calls counter"], 2, "The saved result is returned directly."],
    ["Why can a Boolean truth test be wrong for cache presence?", ["The memo cannot store integers", "Zero is a valid cached value", "Only even indices are cached", "Every result is negative"], 1, "An existing zero can be mistaken for absence."],
    ["How many distinct arguments can F(n) reach for n ≥ 2?", ["2", "n − 2", "2ⁿ", "n + 1"], 3, "The reachable indices are 0 through n."],
  ],
  problems: [[...fibonacci], [...stairs], [...subsets]],
  recap: ["Repeated arguments create overlapping subproblems.", "Memoize by argument and cache base cases.", "Cache hits are calls without new subtrees."],
});

const permLanguages = {
  cpp: `#include <cassert>
#include <vector>
using List = std::vector<int>;
using Lists = std::vector<List>;
void visit(const List& keys, std::vector<bool>& used, List& path, Lists& out) {
  if (path.size() == keys.size()) { out.push_back(path); return; }
  for (std::size_t i = 0; i < keys.size(); ++i) {
    if (used[i]) continue;
    used[i] = true;
    path.push_back(keys[i]);
    visit(keys, used, path, out);
    path.pop_back();
    used[i] = false;
  }
}
Lists permutations(const List& keys) {
  std::vector<bool> used(keys.size());
  List path;
  Lists out;
  visit(keys, used, path, out);
  return out;
}
int main() {
  assert((permutations({2, 5}) == Lists{{2, 5}, {5, 2}}));
  assert(permutations({}) == Lists(1));
}`,
  java: `import java.util.ArrayList;
import java.util.List;
public class Main {
  static void visit(int[] keys, boolean[] used, List<Integer> path, List<List<Integer>> out) {
    if (path.size() == keys.length) {
      out.add(new ArrayList<>(path));
      return;
    }
    for (int i = 0; i < keys.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      path.add(keys[i]);
      visit(keys, used, path, out);
      path.remove(path.size() - 1);
      used[i] = false;
    }
  }
  static List<List<Integer>> permutations(int[] keys) {
    List<List<Integer>> out = new ArrayList<>();
    visit(keys, new boolean[keys.length], new ArrayList<>(), out);
    return out;
  }
  public static void main(String[] args) {
    if (!permutations(new int[]{2, 5}).equals(List.of(List.of(2, 5), List.of(5, 2)))) throw new AssertionError();
    if (!permutations(new int[]{}).equals(List.of(List.of()))) throw new AssertionError();
  }
}`,
  python: `def permutations(keys):
    used = [False] * len(keys)
    path, out = [], []
    def visit():
        if len(path) == len(keys):
            out.append(path.copy())
            return
        for i, key in enumerate(keys):
            if used[i]:
                continue
            used[i] = True
            path.append(key)
            visit()
            path.pop()
            used[i] = False
    visit()
    return out

assert permutations([2, 5]) == [[2, 5], [5, 2]]
assert permutations([]) == [[]]`,
};

export const permutationLesson = courseLesson(moduleId, {
  id: "permutations", index: 2, title: "Permutations", minutes: 9,
  hook: "The same three jobs can run in six orders. How do you build each order exactly once?",
  concept: {
    title: "Choose an unused input position for the next output slot",
    body: "At each depth, scan the original positions in order. Skip positions already in the working path. Mark the chosen position, append its value, and recurse. At full length, save a copy. Undo both the append and the mark so siblings can use that position. This version assumes distinct keys.",
  },
  stage: {
    title: "Mark a position, then release it", visualizer: "recursion-tree",
    scenario: { op: "permutations", input: "4,7" },
    predict: [{ frame: 1, prompt: "The path starts with 4. Which key can fill the next position?", options: ["4", "7", "Either key", "Neither key"], answer: 1, explain: "The input position holding 4 is already used." }],
  },
  code: {
    pseudocode: ["if path has n keys: save copy and return", "scan unused positions i in input order", "mark i and append key[i]; recurse", "pop key and unmark i"],
    languages: permLanguages, highlight: [
      highlight(permLanguages, 2, [2, 3], ["used[i] = true", "used[i] = true", "used[i] = True"], [3, 3, 3]),
      highlight(permLanguages, 3, [1], ["out.push_back(path)", "out.add(new ArrayList", "out.append(path.copy())"]),
      highlight(permLanguages, 4, [4], ["path.pop_back", "path.remove", "path.pop()"], [2, 2, 2]),
    ],
  },
  complexity: [
    ["Materialize all orders, n ≥ 1", "Θ(n · n!) time and output space", "There are n! complete orders of size n; scanning all positions at each internal call also takes O(n · n!) time."],
    ["Working state excluding output", "Θ(n) space for n ≥ 1", "The path, used markers, and stack each grow with n."],
  ],
  pitfalls: [
    "Undo used markers along with path changes. Copy the path at a leaf.",
    "The stage labels chosen input positions starting at one, while code indices start at zero. Four to eight values show counts only.",
  ],
  practice: [
    { kind: "predict-next-frame", id: "free-position", prompt: "After undoing the choice of the second key, what happens to its mark?", options: ["It stays used", "It becomes unused", "The mark moves"], answer: 1, explain: "That position is available in sibling branches." },
    { kind: "order-steps", id: "perm-order", prompt: "Order the work for one legal choice.", steps: ["Undo the choice", "Choose an unused position", "Recurse"], answer: [1, 2, 0] },
    { kind: "fill-blank", id: "unmark", prompt: "A mark uses 1 for occupied and 0 for available. Fill the value that releases the position.", code: "used[i] = ___", answer: "0" },
  ],
  quiz: [
    ["How many orders do four distinct keys have?", ["4", "8", "16", "24"], 3, "Multiply 4 × 3 × 2 × 1."],
    ["When does the search save a path?", ["On any call", "At full length", "When one key remains", "When the path is empty only"], 1, "Every slot must be filled."],
    ["What does used[i] describe?", ["Whether that position is part of the current path", "Whether that value is globally forbidden", "Whether the key was seen anywhere", "The recursion depth"], 0, "The flag is local to the path."],
    ["What is the empty input’s output?", ["No orders", "One empty order", "An error", "Two empty orders"], 1, "The empty path already has full length."],
    ["What does copying the path prevent?", ["Repeated values in the input", "Recursive calls", "Later undo changing a saved order", "All duplicate-key outputs"], 2, "The result needs its own list."],
  ],
  problems: [[...permutations], [...unique], [...subsets]],
  recap: ["Choose unused positions.", "Save full paths.", "Restore the path and the mark before the next choice."],
});

const queensLanguages = {
  cpp: `#include <cassert>
#include <vector>
int search(int row, int n, std::vector<bool>& col,
           std::vector<bool>& down, std::vector<bool>& up) {
  if (row == n) return 1;
  int total = 0;
  for (int c = 0; c < n; ++c) {
    int d = row - c + n - 1, u = row + c;
    if (col[c] || down[d] || up[u]) continue;
    col[c] = down[d] = up[u] = true;
    total += search(row + 1, n, col, down, up);
    col[c] = down[d] = up[u] = false;
  }
  return total;
}
int queens(int n) {
  std::vector<bool> col(n), down(2*n - 1), up(2*n - 1);
  return search(0, n, col, down, up);
}
int main() {
  assert(queens(1) == 1 && queens(2) == 0);
  assert(queens(5) == 10 && queens(6) == 4 && queens(8) == 92);
}`,
  java: `public class Main {
  static int search(int row, int n, boolean[] col, boolean[] down, boolean[] up) {
    if (row == n) return 1;
    int total = 0;
    for (int c = 0; c < n; c++) {
      int d = row - c + n - 1, u = row + c;
      if (col[c] || down[d] || up[u]) continue;
      col[c] = down[d] = up[u] = true;
      total += search(row + 1, n, col, down, up);
      col[c] = down[d] = up[u] = false;
    }
    return total;
  }
  static int queens(int n) {
    return search(0, n, new boolean[n], new boolean[2*n - 1], new boolean[2*n - 1]);
  }
  public static void main(String[] args) {
    if (queens(1) != 1 || queens(2) != 0 || queens(5) != 10 || queens(6) != 4 || queens(8) != 92) throw new AssertionError();
  }
}`,
  python: `def queens(n):
    col, down, up = set(), set(), set()
    def search(row):
        if row == n:
            return 1
        total = 0
        for c in range(n):
            d, u = row - c, row + c
            if c in col or d in down or u in up:
                continue
            col.add(c)
            down.add(d)
            up.add(u)
            total += search(row + 1)
            col.remove(c)
            down.remove(d)
            up.remove(u)
        return total
    return search(0)

assert queens(1) == 1 and queens(2) == 0
assert queens(5) == 10 and queens(6) == 4 and queens(8) == 92`,
};

export const queensLesson = courseLesson(moduleId, {
  id: "n-queens", index: 3, title: "N-Queens and pruning", minutes: 10,
  hook: "A queen can rule out entire branches before the rest of the board is even considered.",
  concept: {
    title: "Reject conflicting squares before descending",
    body: "Place one queen per row and try columns left to right. For a candidate (r,c), check its column, its r−c diagonal, and its r+c diagonal. If occupied, skip the candidate without descending. Otherwise mark all three, recurse into the next row, then unmark. Reaching row n counts one completed board.",
  },
  stage: {
    title: "Prune columns and diagonals", visualizer: "backtracking-board",
    scenario: { op: "n-queens", input: "4" },
    predict: [{ frame: 1, prompt: "What rejects R2C1 immediately?", options: ["Its row", "Its column", "Its diagonal", "Nothing"], answer: 1, explain: "R1C1 already occupies column 1." }],
  },
  code: {
    pseudocode: ["if row = n: count one solution and return", "for c from 0 to n−1: check column and both diagonals", "    if a constraint is occupied: continue", "    mark constraints; search(row + 1)", "    release constraints after returning"],
    languages: queensLanguages,
    highlight: [
      highlight(queensLanguages, 2, [2, 3], ["if (col[c]", "if (col[c]", "if c in col"]),
      highlight(queensLanguages, 3, [2, 3], ["if (col[c]", "if (col[c]", "if c in col"]),
      highlight(queensLanguages, 4, [4], ["col[c] = down[d] = up[u] = true", "col[c] = down[d] = up[u] = true", "col.add(c)"], [2, 2, 4]),
      highlight(queensLanguages, 9, [5], ["col[c] = down[d] = up[u] = false", "col[c] = down[d] = up[u] = false", "col.remove(c)"], [1, 1, 3]),
      highlight(queensLanguages, 31, [1], ["if (row == n) return 1", "if (row == n) return 1", "if row == n:"], [1, 1, 2]),
    ],
  },
  complexity: [
    ["Trial squares for n ≥ 1", "O(n · n!) time upper bound", "Ignoring diagonal pruning, there are O(n!) partial placements without repeated columns. Each internal call scans up to n columns. Array flag checks are constant time; the set implementation assumes constant expected membership and updates."],
    ["Count only", "Θ(n) working space", "Store the stack and three constraint sets or arrays. The board and trace frames are display work."],
  ],
  pitfalls: [
    "The array code offsets r−c by n−1 so it indexes a nonnegative diagonal. Python’s set and the stage can use signed diagonal IDs.",
    "The board uses one-based square labels and shows placements; the snippets count solutions without retaining boards. Checks count tried squares, prunes count rejected candidates.",
    "The lab accepts 1–8. It shows every event through size 4 and samples the first 20 events and first solution at larger sizes, then reports the exact total.",
  ],
  practice: [
    { kind: "predict-next-frame", id: "diagonal-collision", prompt: "Does R2C2 conflict with R1C1?", options: ["No", "Yes, same column", "Yes, same diagonal"], answer: 2, explain: "Both squares have the same row-minus-column ID." },
    { kind: "order-steps", id: "queens-order", prompt: "Order the steps for trying a safe square.", steps: ["Release constraints", "Check constraints", "Mark constraints", "Recurse"], answer: [1, 2, 3, 0] },
    { kind: "fill-blank", id: "sum-diagonal", prompt: "Use c for the candidate column in the sum-diagonal ID.", code: "u = row + ___", answer: "c" },
  ],
  quiz: [
    ["Why can the search skip checking for an occupied row?", ["Columns are free", "It places only one queen per row", "Diagonals include rows", "Rows are ignored in chess"], 1, "A recursive depth owns one row."],
    ["Which two expressions identify diagonals?", ["r and c", "r×c and r÷c", "r−c and r+c", "r² and c²"], 2, "A diagonal preserves one of those values."],
    ["When is a solution counted?", ["On a rejected square", "After the first row", "When a queen is undone", "After placing a queen in every row"], 3, "Every row has a safe placement at the base case."],
    ["What happens to a branch split by a conflict?", ["Skip the candidate without descending", "Explore then count half", "Move an earlier queen immediately", "End the entire search"], 0, "No completion through that square can be valid."],
    ["What must undo release?", ["Only the row", "Only the column", "The column and both diagonals", "Every earlier queen"], 2, "Undo restores the three constraints for that placement."],
  ],
  problems: [[...queens], [...queensCount], [...permutations]],
  recap: ["Place one queen per row.", "Prune occupied columns and diagonals.", "Release constraints before trying the next column."],
});

export const templateLesson = courseLesson(moduleId, {
  id: "backtracking-template", index: 4, title: "Choose, explore, un-choose", minutes: 8,
  hook: "A reusable search pattern starts by asking what state must be identical before and after a recursive branch.",
  concept: {
    title: "Write the undo next to the choice",
    body: "Define the state of one node, the legal candidates, and a condition for a complete answer. For each legal candidate, apply only that choice, explore descendants, and restore exactly what changed. In permutations the state has both a path and used positions; in N-Queens it includes occupied columns and diagonals. This replay uses the permutation code so you can identify the same three actions with a different input.",
  },
  stage: {
    title: "Trace a return from a completed branch", visualizer: "recursion-tree",
    scenario: { op: "permutations", input: "9,6" },
    predict: [{ frame: 3, prompt: "What is the state immediately after undoing the last choice?", options: ["Path []; both positions free", "Path [6]; position 1 free", "Path [9]; position 2 free", "Path [9, 6]; both positions used"], answer: 2, explain: "Pop 6 and release position 2. The saved copy remains." }],
  },
  code: {
    pseudocode: ["if state is complete: record a copy and return", "for each legal candidate:", "    choose: mark the position and append its value", "    explore: recurse with the new state", "    un-choose: pop the value and free the position"],
    languages: permLanguages,
    highlight: [
      highlight(permLanguages, 2, [3, 4], ["used[i] = true", "used[i] = true", "used[i] = True"], [3, 3, 3]),
      highlight(permLanguages, 4, [5], ["path.pop_back", "path.remove", "path.pop()"], [2, 2, 2]),
    ],
  },
  complexity: [
    ["General template", "Depends on visited states and work per state", "Count the candidates tested, even rejected ones, and the cost of recording each answer."],
    ["Displayed permutation example", "Θ(n · n!) time for n ≥ 1", "The search saves n! paths of length n."],
  ],
  pitfalls: [
    "Skipping a candidate is safe only if no valid completion extends that choice. A display cap is not a pruning rule.",
    "A state change and its undo must agree, including across branches that find no answer.",
  ],
  practice: [
    { kind: "predict-next-frame", id: "sibling-path", prompt: "A parent path is [8]. A child appends 3. How should the parent path look before its next choice?", options: ["[]", "[8]", "[8, 3]"], answer: 1, explain: "Undo only the child’s change." },
    { kind: "order-steps", id: "template-order", prompt: "Put the branch actions in order.", steps: ["Explore", "Un-choose", "Choose"], answer: [2, 0, 1] },
    { kind: "fill-blank", id: "template-pop", prompt: "Use the Python method name that removes the last list item.", code: "path.___()", answer: "pop" },
  ],
  quiz: [
    ["What should the permutation example save from a completed branch?", ["A copy of its answer", "Every ancestor’s state", "The mutable working list itself", "Only the last candidate"], 0, "A copy survives later mutation."],
    ["When is it valid to prune?", ["When the path gets long", "When the candidate is last", "When no valid completion extends the choice", "When more than one answer exists"], 2, "A prune must not discard an eligible solution."],
    ["What should the next sibling inherit?", ["The previous sibling’s complete list", "The parent state", "An empty state always", "The previous sibling’s used markers"], 1, "Sibling choices should be independent."],
    ["Do rejected candidates contribute to work?", ["No", "Only if they recurse", "Only when counted as outputs", "Yes, checking them takes work"], 3, "Candidate checks can dominate even with few solutions."],
    ["What does a general backtracking complexity claim need?", ["One bound for all problems", "The branching, checks, and output costs", "Just the answer count", "Only recursion depth"], 1, "Search shape and per-node work vary across problems."],
  ],
  problems: [[...subsets], [...permutations], [...queens]],
  recap: ["Define state and the base case.", "Choose, explore, then restore.", "Count checks and saved output separately."],
});
