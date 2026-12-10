# DSA Playground — Interactive data structures course

Learn data structures in a guided course, then try the same visualizers in the free-play lab. Step through an operation, predict what happens next, and follow the corresponding pseudocode and C++, Java, or Python code.

## Course

Open the [course roadmap](https://dsa-playground-puce.vercel.app/course) to start. M2 brings the course to 39 independently reviewed lessons across seven modules:

| Module | Route | Topics |
|---|---|---|
| 0 · Foundations | `/course/foundations` | Data structures, Big-O, the memory model, and recursion |
| 1 · Arrays and strings | `/course/arrays-and-strings` | Static and dynamic arrays, two pointers, sliding windows, and prefix sums |
| 2 · Linked lists | `/course/linked-lists` | Singly, doubly, and circular lists; reversal, fast and slow pointers, and cycle detection |
| 3 · Stacks and queues | `/course/stacks-and-queues` | Stacks, queues, circular queues, deques, monotonic stacks, and applications |
| 4 · Hashing | `/course/hashing` | Hash functions, chaining, linear probing, tombstones, rehashing, frequency maps, and two-sum |
| 5 · Recursion and backtracking | `/course/recursion-and-backtracking` | Recursion trees, Fibonacci memoization, subsets, permutations, and N-Queens |
| 6 · Sorting and searching | `/course/sorting-and-searching` | Seven sorts, binary search and bounds, and search on the answer |

Quizzes record progress in the current browser. Progress saved during M1 carries
forward into M2. The roadmap shows the next
module, the landing page offers **Continue**, and `Ctrl+K` or `Cmd+K` opens
search. In a lesson, `Space` controls playback, the arrow keys step through
frames, and `[` / `]` navigate between lessons.

## Free-play lab

Open the [lab index](https://dsa-playground-puce.vercel.app/lab) to choose from 18 visualizers. Pick an operation and enter its input or
use **Random**; then step through the resulting frames. **Copy scenario**
produces a `?scenario=` URL that restores the example.

| Group | Direct routes |
|---|---|
| Original labs | `/stack`, `/queue`, `/bst`, `/avl`, `/heap`, `/graph` |
| Foundations and linear structures | `/big-o`, `/array`, `/call-stack`, `/linked-list` |
| Stack and queue variants | `/circular-queue`, `/deque`, `/monotonic-stack` |
| Hashing, backtracking, and sorting | `/hash-table`, `/recursion-tree`, `/backtracking-board`, `/sorting`, `/counting-array` |

The [Sort race](https://dsa-playground-puce.vercel.app/sort-race) compares seven
sorts on the same input. Try the random, nearly sorted, reversed, or
few-unique-values preset, or enter 2–8 single-digit keys. The ranking counts
key comparisons and array writes for that input; it does not measure runtime.

Graph input examples: `0 1 4` for an edge with weight 4, `0` for BFS or DFS
starting at vertex 0, and `0 5` for Dijkstra from vertex 0 to vertex 5.

## Getting started

Use Node.js 24 and npm (the versions used by CI).

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). No backend or credentials are required.

## Verification

Install Chromium before running browser tests. Snippet verification also needs
`g++` with C++17 support, a JDK with `javac`, and `python` on your `PATH`.

```bash
npx playwright install chromium
npm run lint
npm run typecheck
npm run test:logic
npm run verify:snippets
npm run check:budgets
npm run test:e2e
```

GitHub pull requests run typecheck, lint, the logic suite, and `check:budgets`,
which includes a production build. The module overview has a 150 kB first-load budget.
`test:e2e` covers the guided stages, progress persistence, and responsive
visual assertions at 375, 768, and 1440 pixels, plus axe on the roadmap,
representative lessons, and each lab. To test a built application, set
`TEST_SERVER=prod` before running Playwright.

## Project layout

- `content/dsa/`: typed lessons, quizzes and runnable code examples.
- `app/_lib/visualizers/`: frame generators, metadata, and lazy registry.
- `app/_components/`: guided course and lab interfaces, sharing the React Three Fiber stage.
- `docs/`: [course spec](docs/COURSE_SPEC.md), [authoring checklist](docs/CONTENT_GUIDE.md), [content reviews](docs/CONTENT_REVIEW.md), [performance budgets](docs/PERF.md), and the [M1](docs/M1_REPORT.md) and [M2](docs/M2_REPORT.md) reports.
- `design/DESIGN.md`: design tokens and interaction rules.

## License

No license specified.
