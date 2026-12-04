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
          cpp: "void push(std::vector<int>& s, int x) {\n  s.push_back(x);\n}",
          java: "void push(Deque<Integer> s, int x) {\n  s.push(x);\n}",
          python: "def push(stack, x):\n    stack.append(x)",
        },
        highlight: [
          { frame: 0, pseudocode: [1], cpp: [1], java: [1], python: [1] },
          { frame: 1, pseudocode: [2, 3], cpp: [2], java: [2], python: [2] },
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
  ],
};
