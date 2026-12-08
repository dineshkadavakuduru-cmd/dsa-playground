import type { Module } from "@/app/_lib/content/schema";
import { courseLesson } from "./lesson";
import { fibonacciLesson, permutationLesson, queensLesson, templateLesson } from "./backtracking-lessons";

const moduleId = "recursion-and-backtracking";

export const module05Backtracking: Module = {
  id: moduleId,
  index: 5,
  title: "Recursion and backtracking",
  blurb: "Explore a decision tree one branch at a time and restore your choices as you return.",
  tags: ["recursion", "backtracking", "subsets"],
  lessons: [
    courseLesson(moduleId, {
      id: "subsets",
      index: 0,
      title: "Subsets",
      minutes: 10,
      hook: "Every input value can be in or out. How can one working list explore both decisions without mixing two branches?",
      concept: {
        title: "Make a choice, recurse, and undo it",
        body: "For a list of distinct values, each call at index i has already decided what to do with positions before i. Append the current value and recurse first. When that call returns, remove the value, then recurse again to explore leaving it out. At i = n, every decision has been made, so record a copy of the path and return. Each decision sequence produces one subset, including the empty subset.",
      },
      stage: {
        title: "Include, undo, exclude",
        visualizer: "recursion-tree",
        scenario: { op: "subsets", input: "2,5" },
        predict: [{
          frame: 0,
          prompt: "The path starts empty. If the search always takes the include branch first, which subset does it emit first?",
          options: ["[]", "[2]", "[5]", "[2, 5]"],
          answer: 3,
          explain: "Both include decisions are made before the first base case, so the first copy contains both values.",
        }],
      },
      code: {
        pseudocode: [
          "dfs(i):",
          "  if i == length(nums):",
          "    output.append(copy(path))",
          "    return",
          "  path.push(nums[i])",
          "  dfs(i + 1)   // include",
          "  path.pop()",
          "  dfs(i + 1)   // exclude",
          "dfs(0) with an empty path",
          "return output",
        ],
        languages: {
          cpp: `#include <cassert>
#include <vector>
using std::vector;

void dfs(const vector<int>& nums, std::size_t i, vector<int>& path, vector<vector<int>>& output) {
  if (i == nums.size()) {
    output.push_back(path);
    return;
  }
  path.push_back(nums[i]);
  dfs(nums, i + 1, path, output);  // include
  path.pop_back();
  dfs(nums, i + 1, path, output);  // exclude
}

vector<vector<int>> subsets(const vector<int>& nums) {
  vector<vector<int>> output;
  vector<int> path;
  dfs(nums, 0, path, output);
  return output;
}

int main() {
  const vector<vector<int>> expected{{3, 7}, {3}, {7}, {}};
  assert(subsets({3, 7}) == expected);
  assert(subsets({}) == vector<vector<int>>(1));
}`,
          java: `import java.util.ArrayList;
import java.util.List;

public class Main {
  static void dfs(int[] nums, int i, List<Integer> path, List<List<Integer>> output) {
    if (i == nums.length) {
      output.add(new ArrayList<>(path));
      return;
    }
    path.add(nums[i]);
    dfs(nums, i + 1, path, output);  // include
    path.remove(path.size() - 1);
    dfs(nums, i + 1, path, output);  // exclude
  }

  static List<List<Integer>> subsets(int[] nums) {
    List<List<Integer>> output = new ArrayList<>();
    List<Integer> path = new ArrayList<>();
    dfs(nums, 0, path, output);
    return output;
  }

  public static void main(String[] args) {
    List<List<Integer>> expected = List.of(List.of(3, 7), List.of(3), List.of(7), List.of());
    if (!subsets(new int[]{3, 7}).equals(expected)) throw new AssertionError();
    if (!subsets(new int[]{}).equals(List.of(List.of()))) throw new AssertionError();
  }
}`,
          python: `def subsets(nums):
    output = []
    path = []

    def dfs(i):
        if i == len(nums):
            output.append(path.copy())
            return
        path.append(nums[i])
        dfs(i + 1)  # include
        path.pop()
        dfs(i + 1)  # exclude

    dfs(0)
    return output


assert subsets([3, 7]) == [[3, 7], [3], [7], []]
assert subsets([]) == [[]]`,
        },
        highlight: [
          { frame: 0, pseudocode: [9], cpp: [19], java: [19], python: [14] },
          { frame: 1, pseudocode: [5, 6], cpp: [10, 11], java: [10, 11], python: [9, 10] },
          { frame: 2, pseudocode: [5, 6], cpp: [10, 11], java: [10, 11], python: [9, 10] },
          { frame: 3, pseudocode: [2, 3, 4], cpp: [6, 7, 8], java: [6, 7, 8], python: [6, 7, 8] },
          { frame: 4, pseudocode: [7], cpp: [12], java: [12], python: [11] },
          { frame: 5, pseudocode: [8], cpp: [13], java: [13], python: [12] },
          { frame: 6, pseudocode: [2, 3, 4], cpp: [6, 7, 8], java: [6, 7, 8], python: [6, 7, 8] },
          { frame: 7, pseudocode: [7], cpp: [12], java: [12], python: [11] },
          { frame: 8, pseudocode: [8], cpp: [13], java: [13], python: [12] },
          { frame: 9, pseudocode: [5, 6], cpp: [10, 11], java: [10, 11], python: [9, 10] },
          { frame: 10, pseudocode: [2, 3, 4], cpp: [6, 7, 8], java: [6, 7, 8], python: [6, 7, 8] },
          { frame: 11, pseudocode: [7], cpp: [12], java: [12], python: [11] },
          { frame: 12, pseudocode: [8], cpp: [13], java: [13], python: [12] },
          { frame: 13, pseudocode: [2, 3, 4], cpp: [6, 7, 8], java: [6, 7, 8], python: [6, 7, 8] },
          { frame: 14, pseudocode: [10], cpp: [20], java: [20], python: [15] },
        ],
      },
      complexity: [
        ["Search overhead for n distinct values", "Θ(2ⁿ) time", "There are 2ⁿ leaves and 2ⁿ − 1 internal calls. Path and output appends take amortized constant time before accounting for output copies."],
        ["Materializing all subsets", "Θ(n · 2ⁿ) time and output space for n ≥ 1", "Each input value appears in exactly half of the subsets, so the saved lists contain n · 2ⁿ⁻¹ elements in total."],
        ["Working space excluding output", "Θ(n) for n ≥ 1", "The recursion can reach n + 1 calls, and the single working path holds at most n values."],
      ],
      pitfalls: [
        "Leaving the appended value on the path contaminates the exclude branch.",
        "Store a copy at the base case. Saving the same mutable list in every output entry can make earlier results change.",
        "The empty input yields one subset, the empty subset. Repeated input values require extra rules if the results must be unique.",
        "The stage shows full trees for up to three values and exact counts only for four to eight; those are display limits.",
        "A + node takes the include branch and a − node takes the exclude branch. Retained nodes show calls already visited; the Outputs counter tracks saved subsets, or their exact total in count-only mode.",
      ],
      practice: [
        { kind: "predict-next-frame", id: "restore-path", prompt: "On input [2, 5], the search just emitted [2, 5]. What is the path immediately after undoing the include of 5?", options: ["[]", "[2]", "[5]", "[2, 5]"], answer: 1, explain: "Only the most recent choice is undone; 2 still belongs to the parent call's path." },
        { kind: "order-steps", id: "branch-order", prompt: "Order the steps at a non-base call in this include-first algorithm.", steps: ["Recurse without the value", "Append the current value", "Undo the append", "Recurse with the value"], answer: [1, 3, 2, 0] },
        { kind: "fill-blank", id: "base-index", prompt: "Use Python's len function to fill in the base-case condition for deciding every position.", code: "if i == ___: output.append(path.copy())", answer: "len(nums)" },
      ],
      quiz: [
        ["How many subsets can be formed from four distinct values?", ["4", "8", "16", "24"], 2, "There are two independent decisions for each position, giving 2⁴ leaves."],
        ["For [2, 5] with include-first traversal, what is emitted second?", ["[]", "[2]", "[5]", "[2, 5]"], 1, "After emitting [2, 5], undo the choice of 5 and explore its exclude branch while retaining 2."],
        ["What does the algorithm return for an empty input?", ["[]", "[[]]", "[[0]]", "It has no base case"], 1, "The first call is already at the base case and saves a copy of the empty path."],
        ["What does popping before the exclude branch restore?", ["The output count", "The original input order", "The path as it was when this call began", "The deepest call frame"], 2, "The pop removes the current call’s include choice so its exclude child starts with the original prefix."],
        ["What does each leaf represent when the inputs are distinct?", ["One complete set of include/exclude decisions", "One input position", "An incomplete path", "One swap"], 0, "Every position has been decided exactly once when the call reaches i = n."],
      ],
      problems: [
        ["Subsets", "https://leetcode.com/problems/subsets/description/", "medium", "make one binary decision per input position"],
        ["Subsets II", "https://leetcode.com/problems/subsets-ii/description/", "medium", "avoid duplicate subsets when input values repeat"],
        ["Permutations", "https://leetcode.com/problems/permutations/description/", "medium", "choose an unused value for each output position"],
      ],
      recap: [
        "The path at index i contains only choices from positions before i.",
        "Include and recurse, undo the include, then exclude and recurse.",
        "At a leaf, copy the path; the binary choices give exactly 2ⁿ leaves.",
      ],
    }),
    fibonacciLesson, permutationLesson, queensLesson, templateLesson,
  ],
};
