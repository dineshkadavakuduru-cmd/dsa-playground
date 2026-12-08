# DSA Playground — Interactive data structures course

Learn data structures in a guided course, then try the same visualizers in the free-play lab. Step through an operation, predict what happens next, and follow the corresponding pseudocode and C++, Java, or Python code.

## Course

Open the [course roadmap](https://dsa-playground-puce.vercel.app/course) to start. M1 includes 20 independently reviewed lessons across four modules:

| Module | Route | Topics |
|---|---|---|
| 0 · Foundations | `/course/foundations` | Data structures, Big-O, the memory model, and recursion |
| 1 · Arrays and strings | `/course/arrays-and-strings` | Static and dynamic arrays, two pointers, sliding windows, and prefix sums |
| 2 · Linked lists | `/course/linked-lists` | Singly, doubly, and circular lists; reversal, fast and slow pointers, and cycle detection |
| 3 · Stacks and queues | `/course/stacks-and-queues` | Stacks, queues, circular queues, deques, monotonic stacks, and applications |

Quizzes record progress in the current browser. The roadmap shows the next
module, the landing page offers **Continue**, and `Ctrl+K` or `Cmd+K` opens
search. In a lesson, `Space` controls playback, the arrow keys step through
frames, and `[` / `]` navigate between lessons.

## Free-play lab

Open the [lab index](https://dsa-playground-puce.vercel.app/lab) to choose from 13 visualizers. Pick an operation and enter its input or
use **Random**; then step through the resulting frames. **Copy scenario**
produces a `?scenario=` URL that restores the example.

| Group | Direct routes |
|---|---|
| Original labs | `/stack`, `/queue`, `/bst`, `/avl`, `/heap`, `/graph` |
| Foundations and linear structures | `/big-o`, `/array`, `/call-stack`, `/linked-list` |
| Stack and queue variants | `/circular-queue`, `/deque`, `/monotonic-stack` |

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
- `docs/`: [course spec](docs/COURSE_SPEC.md), [authoring checklist](docs/CONTENT_GUIDE.md), [content reviews](docs/CONTENT_REVIEW.md), [performance budgets](docs/PERF.md), and [M1 report](docs/M1_REPORT.md).
- `design/DESIGN.md`: design tokens and interaction rules.

## License

No license specified.
