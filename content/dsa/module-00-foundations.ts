import type { Module } from "@/app/_lib/content/schema";

export const module00Foundations: Module = {
  id: "foundations",
  index: 0,
  title: "Foundations",
  blurb: "What a data structure is, how memory works, how to compare algorithms, and how recursion behaves.",
  tags: ["basics", "big-o", "recursion"],
  lessons: [
    {
      id: "what-is-a-data-structure",
      moduleId: "foundations",
      index: 0,
      title: "What is a data structure?",
      minutes: 8,
      hook:
        "Every program decides where its data goes and how you get it back. That choice — the data structure — is often the difference between code that scales and code that crawls.",
      concept: [
        {
          kind: "prose",
          id: "structure-is-rules",
          title: "A structure is a promise",
          body:
            "A data structure is a way of organizing values together with the operations it promises. An array promises fast access by index. A stack promises you always remove the most recently added value. The promise is the point: you pick a structure for the operations you will do most, and accept its limits elsewhere.",
        },
        {
          kind: "explainer",
          id: "memory-layout",
          title: "Values live somewhere",
          explainer: "memory-layout",
          caption:
            "Contiguous slots are cheap to index; linked nodes can be inserted without shifting their neighbors once you have the insertion point.",
        },
      ],
      visualize: {
        kind: "stage",
        id: "stack-intro",
        title: "See a structure keep its promise",
        visualizer: "stack",
        scenario: { op: "push", input: "7" },
        predict: [
          {
            frame: 0,
            prompt: "The stack contains [12, 7, 19] from oldest to newest. What becomes the top after pushing 7?",
            options: ["7", "12", "19", "It is empty"],
            answer: 0,
            explain: "The new 7 becomes the logical top. The stage draws the active end at the bottom of the column.",
          },
        ],
      },
      code: {
        kind: "code",
        id: "push-code",
        title: "The stack's core operation",
        pseudocode: ["PUSH(S, x)", "  S.top <- S.top + 1", "  S[S.top] <- x"],
        languages: {
          cpp:
            "#include <iostream>\n#include <vector>\n\nvoid push(std::vector<int>& s, int x) {\n  s.push_back(x);\n}\n\nint main() {\n  std::vector<int> s;\n  push(s, 7);\n  std::cout << s.back() << '\\n';\n  return 0;\n}",
          java:
            "import java.util.ArrayDeque;\nimport java.util.Deque;\n\npublic class Main {\n  static void push(Deque<Integer> s, int x) {\n    s.push(x);\n  }\n\n  public static void main(String[] args) {\n    Deque<Integer> s = new ArrayDeque<>();\n    push(s, 7);\n    System.out.println(s.peek());\n  }\n}",
          python:
            "def push(stack, x):\n    stack.append(x)\n\nstack = []\npush(stack, 7)\nprint(stack[-1])",
        },
        highlight: [
          { frame: 0, pseudocode: [1], cpp: [4], java: [5], python: [1] },
          { frame: 1, pseudocode: [2, 3], cpp: [5], java: [6], python: [2] },
        ],
      },
      complexity: {
        kind: "complexity",
        id: "stack-complexity",
        title: "Cost at the top of the stack",
        lines: [
          {
            label: "push",
            value: "O(1) amortized",
            justification: "A resizable backing array usually writes one slot. If it grows, that push can take O(n) to copy the existing values.",
          },
          {
            label: "pop / peek on a nonempty stack",
            value: "O(1)",
            justification:
              "These touch the top slot directly in the shown end-based implementations. An implementation that shrinks storage on pop can occasionally copy elements.",
          },
          {
            label: "arbitrary index access",
            value: "not supported",
            justification:
              "A stack deliberately hides everything but its top, so 'the third value' is not a valid question to ask of it.",
          },
        ],
      },
      pitfalls: {
        kind: "pitfalls",
        id: "stack-pitfalls",
        title: "Pitfalls and edge cases",
        items: [
          "An empty pop is underflow. Check before calling it, or handle the implementation's empty result or exception.",
          "A stack is not a queue — if order must be oldest-first, a stack is the wrong promise.",
          "'O(1) amortized' for a dynamic array's growth is not the same as 'O(1) worst case'.",
        ],
      },
      practice: {
        kind: "practice",
        id: "stack-practice",
        title: "Practice",
        exercises: [
          {
            kind: "predict-next-frame",
            id: "predict-push",
            prompt: "The stack holds [2, 5]. We push 7. What is on top?",
            options: ["2", "5", "7", "It is empty"],
            answer: 2,
            explain: "push adds the newest value at the top, so 7 becomes the new top.",
          },
          {
            kind: "order-steps",
            id: "order-push-steps",
            prompt: "Put the push steps into the order the algorithm performs them.",
            steps: ["S[S.top] <- x", "PUSH(S, x)", "S.top <- S.top + 1"],
            answer: [1, 2, 0],
          },
          {
            kind: "fill-blank",
            id: "fill-top-increment",
            prompt: "Complete the line that advances the top pointer before storing the value.",
            code: "S.top <- S.top + ___",
            answer: "1",
          },
        ],
      },
      quiz: {
        kind: "quiz",
        id: "stack-quiz",
        title: "Quiz",
        questions: [
          {
            id: "q1",
            prompt: "A stack is which kind of structure?",
            options: ["First-in-first-out", "Last-in-first-out", "Sorted", "Random access"],
            answer: 1,
            explain: "A stack removes the most recently pushed value first: last-in-first-out.",
          },
          {
            id: "q2",
            prompt: "Which operation reads the top without removing it?",
            options: ["pop", "push", "peek", "clear"],
            answer: 2,
            explain: "peek reads the top; pop both reads and removes it.",
          },
          {
            id: "q3",
            prompt: "Pushing onto a stack backed by a dynamic array costs…",
            options: ["O(n) always", "O(log n)", "O(1) amortized", "O(n^2)"],
            answer: 2,
            explain: "Appending is O(1) except during the occasional resize; averaged over pushes it is O(1) amortized.",
          },
          {
            id: "q4",
            prompt: "Which task fits a stack?",
            options: [
              "Print jobs in arrival order",
              "Undo history in an editor",
              "Looking up a value by key",
              "Finding the shortest path",
            ],
            answer: 1,
            explain: "Undo reverses the most recent action first, which is exactly LIFO.",
          },
          {
            id: "q5",
            prompt: "What happens if you pop an empty stack?",
            options: ["It returns 0", "It returns the last value ever pushed", "It is an error / underflow", "It wraps around"],
            answer: 2,
            explain: "There is nothing to remove. An implementation can signal underflow with an empty result or an exception.",
          },
        ],
      },
      problems: {
        kind: "problems",
        id: "stack-problems",
        title: "Problems",
        problems: [
          {
            title: "Valid Parentheses",
            url: "https://leetcode.com/problems/valid-parentheses/",
            difficulty: "easy",
            pattern: "stack matching",
          },
          {
            title: "Min Stack",
            url: "https://leetcode.com/problems/min-stack/",
            difficulty: "medium",
            pattern: "stack with auxiliary state",
          },
          {
            title: "Evaluate Reverse Polish Notation",
            url: "https://leetcode.com/problems/evaluate-reverse-polish-notation/",
            difficulty: "medium",
            pattern: "stack evaluation",
          },
        ],
      },
      recap: {
        kind: "recap",
        id: "stack-recap",
        title: "Recap",
        points: [
          "A data structure is a set of rules plus the operations it promises.",
          "A stack promises last-in-first-out order. Resizable-array push is amortized O(1), with occasional O(n) growth.",
          "Choose a structure for the operations you use most.",
        ],
      },
    },
    {
      id: "big-o-notation",
      moduleId: "foundations",
      index: 1,
      title: "Big-O notation",
      minutes: 9,
      hook:
        "Two programs can both be correct and still be worlds apart: one finishes instantly and the other never does. Big-O is the vocabulary for that gap, and the gap only appears as the input grows.",
      concept: [
        {
          kind: "prose",
          id: "growth-not-seconds",
          title: "Growth, not seconds",
          body:
            "Timing in seconds depends on the machine. Big-O gives an upper bound on how work grows as input size n grows; to find the tightest polynomial bound, keep the highest-order term and ignore its constant factor.",
        },
        {
          kind: "prose",
          id: "drop-constants",
          title: "Why constants disappear",
          body:
            "3n + 20 and 100n + 5000 are both O(n): for large n they grow at the same rate, and the constants stop mattering. Comparing rates this way is what lets us say 'this scales' without arguing about the hardware.",
        },
        {
          kind: "explainer",
          id: "big-o-curve",
          title: "How the curves separate",
          explainer: "big-o-curve",
          caption:
            "The 3D stage plots ⌈log₂(n + 1)⌉ for its logarithmic curve, so n = 4 plots 3. The logarithm needs rounding exactly when n + 1 is not a power of two.",
        },
      ],
      visualize: {
        kind: "stage",
        id: "big-o-stage",
        title: "Watch the curves separate",
        visualizer: "big-o",
        scenario: { op: "compare", input: "" },
        predict: [
          {
            frame: 2,
            prompt: "We are about to plot O(n²). At n = 6, how many operations does n² represent?",
            options: ["6", "12", "36", "216"],
            answer: 2,
            explain: "n² is n multiplied by n: 6 × 6 = 36.",
          },
        ],
      },
      code: {
        kind: "code",
        id: "big-o-code",
        title: "Counting the operations",
        pseudocode: [
          "COUNT-STEPS(n)",
          "  linear <- 0",
          "  quadratic <- 0",
          "  for i <- 1 to n:",
          "    linear <- linear + 1",
          "  for i <- 1 to n:",
          "    for j <- 1 to n:",
          "      quadratic <- quadratic + 1",
          "  return (linear, quadratic)",
        ],
        languages: {
          cpp:
            "#include <iostream>\n\nint main() {\n  int n = 6;\n  int linear = 0;\n  for (int i = 0; i < n; ++i) ++linear;\n  int quadratic = 0;\n  for (int i = 0; i < n; ++i)\n    for (int j = 0; j < n; ++j) ++quadratic;\n  std::cout << linear << ' ' << quadratic << '\\n';\n  return 0;\n}",
          java:
            "public class Main {\n  public static void main(String[] args) {\n    int n = 6;\n    int linear = 0;\n    for (int i = 0; i < n; i++) linear++;\n    int quadratic = 0;\n    for (int i = 0; i < n; i++)\n      for (int j = 0; j < n; j++) quadratic++;\n    System.out.println(linear + \" \" + quadratic);\n  }\n}",
          python:
            "n = 6\nlinear = 0\nfor _ in range(n):\n    linear += 1\nquadratic = 0\nfor _ in range(n):\n    for _ in range(n):\n        quadratic += 1\nprint(linear, quadratic)",
        },
        highlight: [
          { frame: 2, pseudocode: [4, 5], cpp: [6], java: [5], python: [3, 4] },
          { frame: 3, pseudocode: [6, 7, 8], cpp: [8, 9], java: [7, 8], python: [6, 8] },
        ],
      },
      complexity: {
        kind: "complexity",
        id: "big-o-complexity",
        title: "The four rates, justified",
        lines: [
          {
            label: "O(1)",
            value: "constant",
            justification: "The work is bounded by a constant independent of n. The example uses exactly one operation.",
          },
          {
            label: "O(log n)",
            value: "logarithmic",
            justification: "Each step discards half of what remains, so the number of steps is how many times you can halve n.",
          },
          {
            label: "O(n)",
            value: "linear",
            justification: "The example does exactly one operation per element, so doubling n doubles its work.",
          },
          {
            label: "O(n²)",
            value: "quadratic",
            justification: "When both loops run n times, the inner body executes once for each ordered pair: n × n times.",
          },
        ],
      },
      pitfalls: {
        kind: "pitfalls",
        id: "big-o-pitfalls",
        title: "Pitfalls and edge cases",
        items: [
          "Big-O ignores constants and lower-order terms, so 100n + 5000 is still O(n).",
          "O(1) does not mean 'fast' — it means the work does not grow with n.",
          "Name the case your bound describes: a linear search can find the target immediately or need all n checks.",
          "Big-O describes the trend, not one run: on a tiny n, an O(n²) algorithm can beat an O(n log n) one.",
        ],
      },
      practice: {
        kind: "practice",
        id: "big-o-practice",
        title: "Practice",
        exercises: [
          {
            kind: "predict-next-frame",
            id: "predict-flat-curve",
            prompt: "On the growth chart, which curve stays flat as n increases?",
            options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
            answer: 0,
            explain: "O(1) does the same amount of work for every n, so its value never rises.",
          },
          {
            kind: "order-steps",
            id: "order-growth-rates",
            prompt: "Put the growth rates in order from slowest-growing to fastest-growing.",
            steps: ["O(n²)", "O(1)", "O(n)", "O(log n)"],
            answer: [1, 3, 2, 0],
          },
          {
            kind: "fill-blank",
            id: "fill-drop-constants",
            prompt: "Big-O drops constant factors, so 3n + 20 is O(___).",
            code: "3n + 20 = O(___)",
            answer: "n",
          },
        ],
      },
      quiz: {
        kind: "quiz",
        id: "big-o-quiz",
        title: "Quiz",
        questions: [
          {
            id: "q1",
            prompt: "What does Big-O describe?",
            options: [
              "Exact seconds on your machine",
              "How work grows as the input size grows",
              "The number of lines of code",
              "Memory usage only",
            ],
            answer: 1,
            explain: "Big-O captures the growth rate of work as n grows, independent of the machine.",
          },
          {
            id: "q2",
            prompt: "As n becomes large, which representative growth curve rises slowest?",
            options: ["O(n²)", "O(n)", "O(log n)", "O(2ⁿ)"],
            answer: 2,
            explain: "log n grows more slowly than n or n²; 2ⁿ grows far faster than all of them.",
          },
          {
            id: "q3",
            prompt: "What is the tightest listed Big-O bound for 3n² + 100n + 7?",
            options: ["O(n)", "O(n²)", "O(n³)", "O(100)"],
            answer: 1,
            explain: "Keep the fastest-growing term and drop constants: 3n² dominates, so it is O(n²).",
          },
          {
            id: "q4",
            prompt: "Doubling n roughly doubles the work for which curve?",
            options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
            answer: 2,
            explain: "Linear work is proportional to n, so doubling n doubles the work.",
          },
          {
            id: "q5",
            prompt: "Which statement about O(1) is true?",
            options: [
              "It is always the fastest possible algorithm",
              "The work is bounded by a constant independent of n",
              "It performs exactly one operation",
              "It uses constant memory",
            ],
            answer: 1,
            explain: "O(1) time means there is a constant upper bound on work. It does not specify the exact operation count or memory use.",
          },
        ],
      },
      problems: {
        kind: "problems",
        id: "big-o-problems",
        title: "Problems",
        problems: [
          {
            title: "Contains Duplicate",
            url: "https://leetcode.com/problems/contains-duplicate/",
            difficulty: "easy",
            pattern: "hashing vs O(n²) scan",
          },
          {
            title: "Two Sum",
            url: "https://leetcode.com/problems/two-sum/",
            difficulty: "easy",
            pattern: "trade space for time",
          },
          {
            title: "Move Zeroes",
            url: "https://leetcode.com/problems/move-zeroes/",
            difficulty: "easy",
            pattern: "single linear pass",
          },
        ],
      },
      recap: {
        kind: "recap",
        id: "big-o-recap",
        title: "Recap",
        points: [
          "Big-O describes how work grows with n, not how many seconds it takes.",
          "Drop constants and lower-order terms: 3n² + 100n is O(n²).",
          "O(1) < O(log n) < O(n) < O(n²) in growth; the gap widens as n grows.",
        ],
      },
    },
    {
      id: "memory-model",
      moduleId: "foundations",
      index: 2,
      title: "The memory model",
      minutes: 8,
      hook:
        "An array is fast for one reason: the location of any cell can be computed, not searched. Understand that, and 'O(1) access' stops being a slogan.",
      concept: [
        {
          kind: "prose",
          id: "tape-of-cells",
          title: "A tape of numbered cells",
          body:
            "Think of memory as one long tape of numbered cells. Slot i is at base + i × cellSize, a multiply and an add regardless of the array's length. A Python list stores references in those slots; the referenced objects need not be adjacent.",
        },
        {
          kind: "prose",
          id: "random-access",
          title: "Why 'random access' is earned",
          body:
            "Because the location is computed directly, jumping to the middle costs the same as reading the first cell. That is what 'random access' means, and it is the entire reason indexing is O(1).",
        },
        {
          kind: "explainer",
          id: "memory-layout",
          title: "One row, computed locations",
          explainer: "memory-layout",
          caption:
            "Consecutive cells mean index i sits at a fixed offset from the start of the run — no walking required.",
        },
      ],
      visualize: {
        kind: "stage",
        id: "memory-stage",
        title: "Read one cell, instantly",
        visualizer: "array",
        scenario: { op: "index", input: "3" },
        predict: [
          {
            frame: 0,
            prompt: "Indexing computes a location directly. How many cells does a correct index read have to touch to return arr[3]?",
            options: ["0", "1", "3", "4"],
            answer: 1,
            explain: "The location is computed, so exactly one cell is read — independent of the index.",
          },
        ],
      },
      code: {
        kind: "code",
        id: "memory-code",
        title: "Reading a cell by index",
        pseudocode: ["READ(arr, i)", "  address <- base(arr)", "  address <- address + i * cellSize", "  return memory[address]"],
        languages: {
          cpp:
            "#include <iostream>\n#include <vector>\n\nint main() {\n  std::vector<int> arr = {5, 2, 9, 4, 7, 1};\n  int i = 3;\n  std::cout << arr[i] << '\\n';\n  return 0;\n}",
          java:
            "public class Main {\n  public static void main(String[] args) {\n    int[] arr = {5, 2, 9, 4, 7, 1};\n    int i = 3;\n    System.out.println(arr[i]);\n  }\n}",
          python:
            "arr = [5, 2, 9, 4, 7, 1]\ni = 3\nprint(arr[i])",
        },
        highlight: [
          { frame: 0, pseudocode: [2, 3], cpp: [6], java: [4], python: [2] },
          { frame: 1, pseudocode: [4], cpp: [7], java: [5], python: [3] },
        ],
      },
      complexity: {
        kind: "complexity",
        id: "memory-complexity",
        title: "Why access is O(1)",
        lines: [
          {
            label: "read arr[i]",
            value: "O(1)",
            justification: "The location is one multiply and one add; it does not depend on the index or the array size.",
          },
          {
            label: "insert at the front",
            value: "O(n)",
            justification: "Every following cell must shift one slot right to keep the run contiguous — that is the price of fast access.",
          },
        ],
      },
      pitfalls: {
        kind: "pitfalls",
        id: "memory-pitfalls",
        title: "Pitfalls and edge cases",
        items: [
          "Java throws on an out-of-bounds index. Python accepts in-range negative indices and otherwise raises IndexError; unchecked out-of-bounds C/C++ access is undefined behavior.",
          "Contiguity is the deal: fast index access is paid for with slow inserts and deletes in the middle.",
          "Separate from time, an array needs a contiguous block, which is why growing it may copy everything.",
        ],
      },
      practice: {
        kind: "practice",
        id: "memory-practice",
        title: "Practice",
        exercises: [
          {
            kind: "predict-next-frame",
            id: "memory-predict-value",
            prompt: "For arr = [5, 2, 9, 4, 7, 1], what value does arr[3] return?",
            options: ["9", "4", "7", "1"],
            answer: 1,
            explain: "Indices start at 0: arr[0]=5, arr[1]=2, arr[2]=9, arr[3]=4.",
          },
          {
            kind: "order-steps",
            id: "memory-order",
            prompt: "Put the index-read steps in the order shown in the pseudocode.",
            steps: ["return memory[address]", "address <- base(arr)", "address <- address + i * cellSize"],
            answer: [1, 2, 0],
          },
          {
            kind: "fill-blank",
            id: "memory-fill",
            prompt: "The address of element i is base + i × ___ (the width of one cell).",
            code: "address = base + i * ___",
            answer: "cellSize",
          },
        ],
      },
      quiz: {
        kind: "quiz",
        id: "memory-quiz",
        title: "Quiz",
        questions: [
          {
            id: "q1",
            prompt: "Why is indexing an array O(1)?",
            options: [
              "The array is sorted",
              "The location is computed directly from the index",
              "Arrays store a lookup table of addresses",
              "The CPU caches every element",
            ],
            answer: 1,
            explain: "Contiguous cells let the machine compute base + i × cellSize; no searching is needed.",
          },
          {
            id: "q2",
            prompt: "What does 'contiguous' buy an array?",
            options: ["Faster inserts in the middle", "Automatic sorting", "Direct index arithmetic", "Unlimited size"],
            answer: 2,
            explain: "A single run of cells makes the address of any element predictable.",
          },
          {
            id: "q3",
            prompt: "Inserting at the front of an array costs…",
            options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
            answer: 2,
            explain: "All later elements shift right by one to keep the run contiguous.",
          },
          {
            id: "q4",
            prompt: "In a 0-indexed array of length 6, which index is the last element?",
            options: ["0", "5", "6", "7"],
            answer: 1,
            explain: "Indices run 0..n-1, so a length-6 array's last index is 5.",
          },
          {
            id: "q5",
            prompt: "What is the main cost of an array needing contiguous memory?",
            options: [
              "Elements cannot be numbers",
              "Growing may require copying to a new block",
              "Indexing becomes O(n)",
              "Elements must be sorted",
            ],
            answer: 1,
            explain: "If the block cannot grow in place, a larger block is allocated and the elements are copied over.",
          },
        ],
      },
      problems: {
        kind: "problems",
        id: "memory-problems",
        title: "Problems",
        problems: [
          {
            title: "Remove Duplicates from Sorted Array",
            url: "https://leetcode.com/problems/remove-duplicates-from-sorted-array/",
            difficulty: "easy",
            pattern: "in-place array writes",
          },
          {
            title: "Merge Sorted Array",
            url: "https://leetcode.com/problems/merge-sorted-array/",
            difficulty: "easy",
            pattern: "two pointers from the back",
          },
          {
            title: "Squares of a Sorted Array",
            url: "https://leetcode.com/problems/squares-of-a-sorted-array/",
            difficulty: "easy",
            pattern: "two pointers",
          },
        ],
      },
      recap: {
        kind: "recap",
        id: "memory-recap",
        title: "Recap",
        points: [
          "Memory is a tape of numbered cells; an array is a contiguous run of it.",
          "arr[i] lives at base + i × cellSize, so indexing is O(1).",
          "Middle inserts and deletes in a packed array can require O(n) shifts.",
        ],
      },
    },
    {
      id: "recursion-basics",
      moduleId: "foundations",
      index: 3,
      title: "Recursion and the call stack",
      minutes: 9,
      hook:
        "A recursive function can call itself on a smaller problem. The call stack remembers where to return; if calls keep adding frames without reaching a base case, it can run out of space.",
      concept: [
        {
          kind: "prose",
          id: "self-similar",
          title: "A function that calls itself",
          body:
            "Recursion solves a smaller copy of the problem, then combines the answers. factorial(4) is 4 × factorial(3); factorial(3) is 3 × factorial(2), and the chain ends at factorial(0) = 1.",
        },
        {
          kind: "prose",
          id: "pending-work",
          title: "The stack of pending work",
          body:
            "Every call is pushed onto the call stack and waits. When the base case returns, the calls pop in reverse order, each multiplying its own n into the result on the way back up.",
        },
        {
          kind: "explainer",
          id: "call-stack-flow",
          title: "Push down, return up",
          explainer: "call-stack-flow",
          caption:
            "The deepest call returns first; each waiting frame then combines its own value with the returned one.",
        },
      ],
      visualize: {
        kind: "stage",
        id: "recursion-stage",
        title: "Watch the stack grow and unwind",
        visualizer: "call-stack",
        scenario: { op: "factorial", input: "4" },
        predict: [
          {
            frame: 1,
            prompt: "factorial(4) has called factorial(3). Which call is pushed next?",
            options: ["factorial(4)", "factorial(2)", "factorial(1)", "factorial(0)"],
            answer: 1,
            explain: "Each call recurses on n - 1, so factorial(3) pushes factorial(2).",
          },
        ],
      },
      code: {
        kind: "code",
        id: "recursion-code",
        title: "Factorial, recursively",
        pseudocode: ["FACTORIAL(n)  // n is a nonnegative integer", "  if n == 0: return 1", "  return n * FACTORIAL(n - 1)"],
        languages: {
          cpp:
            "#include <iostream>\n\nint factorial(int n) {\n  if (n == 0) return 1;\n  return n * factorial(n - 1);\n}\n\nint main() {\n  std::cout << factorial(4) << '\\n';\n  return 0;\n}",
          java:
            "public class Main {\n  static int factorial(int n) {\n    if (n == 0) return 1;\n    return n * factorial(n - 1);\n  }\n\n  public static void main(String[] args) {\n    System.out.println(factorial(4));\n  }\n}",
          python:
            "def factorial(n):\n    if n == 0:\n        return 1\n    return n * factorial(n - 1)\n\nprint(factorial(4))",
        },
        highlight: [
          { frame: 0, pseudocode: [2, 3], cpp: [4, 5], java: [3, 4], python: [2, 4] },
          { frame: 5, pseudocode: [2], cpp: [4], java: [3], python: [2, 3] },
        ],
      },
      complexity: {
        kind: "complexity",
        id: "recursion-complexity",
        title: "Time and space",
        lines: [
          {
            label: "factorial(n) time",
            value: "O(n)",
            justification: "There are n multiplications, one per non-base call. This time bound counts arithmetic operations as constant-cost; large Python integers cost more to multiply.",
          },
          {
            label: "factorial(n) space",
            value: "O(n)",
            justification: "Every call stays on the stack until factorial(0) returns, so n + 1 frames are live at the deepest point.",
          },
        ],
      },
      pitfalls: {
        kind: "pitfalls",
        id: "recursion-pitfalls",
        title: "Pitfalls and edge cases",
        items: [
          "A missing or unreachable base case can keep adding frames until the stack overflows.",
          "Even correct recursion can overflow on large n — the stack is finite.",
          "Branching recursion can repeat subproblems: naive Fibonacci is bounded by O(2ⁿ) calls; factorial follows one chain.",
          "The factorial examples expect nonnegative inputs and small results that fit the C++ and Java integer types.",
          "Any recursion can be written as a loop with an explicit stack; choose whichever reads more clearly.",
        ],
      },
      practice: {
        kind: "practice",
        id: "recursion-practice",
        title: "Practice",
        exercises: [
          {
            kind: "predict-next-frame",
            id: "recursion-predict",
            prompt: "With the base case factorial(0) = 1, what is factorial(5)?",
            options: ["24", "60", "120", "720"],
            answer: 2,
            explain: "5 × 4 × 3 × 2 × 1 = 120.",
          },
          {
            kind: "order-steps",
            id: "recursion-order",
            prompt: "Put the events in the order they happen for factorial(2).",
            steps: ["factorial(0) returns 1", "call factorial(0)", "factorial(2) returns 2 × 1", "call factorial(1)", "factorial(1) returns 1 × 1"],
            answer: [3, 1, 0, 4, 2],
          },
          {
            kind: "fill-blank",
            id: "recursion-fill",
            prompt: "What value must the base case return so that factorial(n) = n! ?",
            code: "if n == 0: return ___",
            answer: "1",
          },
        ],
      },
      quiz: {
        kind: "quiz",
        id: "recursion-quiz",
        title: "Quiz",
        questions: [
          {
            id: "q1",
            prompt: "What stops a recursive function from running forever?",
            options: ["The compiler", "A reachable base case that does not recurse", "The call stack", "A loop counter"],
            answer: 1,
            explain: "The base case is the condition under which the function returns without calling itself again.",
          },
          {
            id: "q2",
            prompt: "In factorial(n), the space used is…",
            options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
            answer: 2,
            explain: "Each pending call holds a stack frame, so the deepest stack is n + 1 frames deep.",
          },
          {
            id: "q3",
            prompt: "Which returns first in a recursive call chain?",
            options: ["The outermost call", "The deepest call", "A random call", "They return together"],
            answer: 1,
            explain: "The base case is reached first and returns first; the outer calls unwind after it.",
          },
          {
            id: "q4",
            prompt: "Why is naive recursive fibonacci expensive?",
            options: [
              "It uses no stack",
              "It recomputes the same subproblems many times",
              "It cannot reach a base case",
              "It sorts the input",
            ],
            answer: 1,
            explain: "Recursion branches, so fib(n) calls fib(n-1) and fib(n-2), recomputing shared subproblems — O(2ⁿ).",
          },
          {
            id: "q5",
            prompt: "What happens if recursion keeps pushing frames without reaching a base case?",
            options: ["It returns 0", "It loops quietly", "It overflows the call stack", "The base case runs anyway"],
            answer: 2,
            explain: "Each call pushes a frame; with no base case the stack grows until it overflows.",
          },
        ],
      },
      problems: {
        kind: "problems",
        id: "recursion-problems",
        title: "Problems",
        problems: [
          {
            title: "Fibonacci Number",
            url: "https://leetcode.com/problems/fibonacci-number/",
            difficulty: "easy",
            pattern: "recursion, then memoization",
          },
          {
            title: "Climbing Stairs",
            url: "https://leetcode.com/problems/climbing-stairs/",
            difficulty: "easy",
            pattern: "recursion to DP",
          },
          {
            title: "Pow(x, n)",
            url: "https://leetcode.com/problems/powx-n/",
            difficulty: "medium",
            pattern: "divide and conquer recursion",
          },
        ],
      },
      recap: {
        kind: "recap",
        id: "recursion-recap",
        title: "Recap",
        points: [
          "Recursion solves a smaller copy of the same problem, then combines.",
          "The call stack holds pending calls; the deepest returns first.",
          "The base case must be reachable for the input; otherwise calls can exhaust the stack.",
          "factorial(n) uses O(n) arithmetic operations and O(n) stack frames.",
        ],
      },
    },
  ],
};
