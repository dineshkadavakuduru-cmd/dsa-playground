import type { Module } from "@/app/_lib/content/schema";

// Seed content for Module 0. The lesson is complete and real; later module-0
// content tasks expand the module around it.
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
            "Contiguous boxes are cheap to index; linked boxes are cheap to grow. Which matters depends on your workload.",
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
            frame: 1,
            prompt: "The stack held [7]. What is on top after the push completes?",
            options: ["7", "12", "19", "It is empty"],
            answer: 0,
            explain: "push places the newest value at the top, so 7 becomes the new top and the previous top sits below it.",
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
        title: "Why it is O(1)",
        lines: [
          {
            label: "push / pop / peek",
            value: "O(1)",
            justification:
              "The structure keeps a single pointer to the top, so the work does not grow with the number of values already stored.",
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
          "Popping an empty stack is an error; check before you pop.",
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
            explain: "There is nothing to remove, so a correct implementation reports underflow or throws.",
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
          "A stack promises last-in-first-out access at O(1).",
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
  ],
};
