import { expect, test } from "@playwright/test";
import { backtrackingBoardVisualizer } from "../app/_lib/visualizers/backtracking-board";
import { recursionTreeVisualizer } from "../app/_lib/visualizers/recursion-tree";
import { Module } from "../app/_lib/content/schema";
import { module05Backtracking } from "../content/dsa/module-05-backtracking";
import type { StepFrame } from "../app/_lib/visualizers/types";

function tree(operation: string, input: string) {
  return recursionTreeVisualizer.run(recursionTreeVisualizer.initialModel(), operation, input).frames;
}

function queens(n: number) {
  return backtrackingBoardVisualizer.run(backtrackingBoardVisualizer.initialModel(), "n-queens", String(n)).frames;
}

function expectInStage(frames: StepFrame[]) {
  expect(new Set(frames.map((frame) => frame.id)).size).toBe(frames.length);
  for (const { nodes, edges } of frames) {
    const ids = new Set(nodes.map((node) => node.id));
    expect(ids.size).toBe(nodes.length);
    expect(nodes.every(({ position, scale }) =>
      Math.abs(position.x) <= 4.4 && Math.abs(position.y) <= 3 && scale && scale.x > 0 && scale.y > 0,
    )).toBe(true);
    expect(edges.every(({ from, to }) => ids.has(from) && ids.has(to))).toBe(true);
  }
}

test("subsets visit include, undo, then exclude and emit one copy per leaf", () => {
  const frames = tree("subsets", "2,5");
  const outputs = frames.filter((frame) => frame.title === "Subsets / emit");
  expect(outputs.map((frame) => frame.array)).toEqual([["2", "5"], ["2"], ["5"], []]);
  expect(frames.slice(0, 7).map(({ title }) => title)).toEqual([
    "Subsets / enter", "Subsets / include", "Subsets / include", "Subsets / emit",
    "Subsets / undo", "Subsets / exclude", "Subsets / emit",
  ]);
  expect(frames.at(-1)?.counts?.outputs).toBe(4);
  expect(tree("subsets", "[]").find((frame) => frame.title === "Subsets / emit")?.array).toEqual([]);
  expect(tree("subsets", "1,2,3").at(-1)?.counts?.outputs).toBe(8);
  expectInStage(frames);
});

test("permutations choose unused positions in input order and undo to try the next candidate", () => {
  const frames = tree("permutations", "-2,5,9");
  expect(frames.filter((frame) => frame.title === "Permutations / emit").map(({ array }) => array)).toEqual([
    ["-2", "5", "9"], ["-2", "9", "5"], ["5", "-2", "9"], ["5", "9", "-2"], ["9", "-2", "5"], ["9", "5", "-2"],
  ]);
  expect(frames.some((frame) => frame.title === "Permutations / undo")).toBe(true);
  expect(frames.at(-1)?.counts?.outputs).toBe(6);
  expect(tree("permutations", "[]").at(-1)?.counts?.outputs).toBe(1);
  expectInStage(frames);
});

test("list inputs beyond the display cap give the exact labeled output count without listing leaves", () => {
  for (const [op, outputs] of [["subsets", 16], ["permutations", 24]] as const) {
    const frames = tree(op, "1,2,3,4");
    expect(frames).toHaveLength(1);
    expect(frames[0].counts?.outputs).toBe(outputs);
    expect(frames[0].narration).toMatch(/count only/i);
  }
});

test("memoized Fibonacci avoids repeated recursion and shows cache hits", () => {
  const naive = tree("fibonacci-naive", "5");
  const memo = tree("fibonacci-memo", "5");
  expect(naive.at(-1)?.counts).toMatchObject({ calls: 15, cacheHits: 0, value: 5 });
  expect(memo.at(-1)?.counts).toMatchObject({ calls: 9, cacheHits: 3, value: 5 });
  expect(memo.filter((frame) => frame.title === "Fibonacci memo / cache hit")).toHaveLength(3);
  expect(memo.find((frame) => frame.title === "Fibonacci memo / cache hit")?.nodes.find(({ active }) => active)?.motion).toBe("pulse");
  expect(tree("fibonacci-naive", "0").at(-1)?.counts).toMatchObject({ calls: 1, value: 0 });
  expect(tree("fibonacci-memo", "1").at(-1)?.counts).toMatchObject({ calls: 1, value: 1 });
  expectInStage(tree("fibonacci-naive", "6"));
  expectInStage(memo);
});

test("N-Queens exhaustively counts solutions while sampling large boards", () => {
  for (const [n, solutions] of [[1, 1], [2, 0], [3, 0], [4, 2], [5, 10], [6, 4], [8, 92]]) {
    const frames = queens(n);
    expect(frames.at(-1)?.counts?.solutions).toBe(solutions);
    expect(frames[0].nodes).toHaveLength(n * n);
    if (n > 4) {
      expect(frames.length).toBeLessThanOrEqual(23);
      expect(frames[0].narration).toMatch(/sample/i);
      expect(frames.at(-1)?.narration).toMatch(/omitted/i);
    }
    for (const solution of frames.filter(({ title }) => title === "N-Queens / solution")) {
      const columns = solution.array!.map((value) => Number(value));
      expect(columns).toHaveLength(n);
      expect(new Set(columns).size).toBe(n);
      expect(new Set(columns.map((column, row) => row - column)).size).toBe(n);
      expect(new Set(columns.map((column, row) => row + column)).size).toBe(n);
    }
  }
});

test("board counters agree with an independent row history check", () => {
  for (let n = 1; n <= 8; n++) {
    const counts = { checks: 0, prunes: 0, solutions: 0 };
    function enumerate(columns: number[]) {
      if (columns.length === n) {
        counts.solutions++;
        return;
      }
      for (let col = 0; col < n; col++) {
        counts.checks++;
        const conflict = columns.some((placed, row) =>
          placed === col || Math.abs(placed - col) === columns.length - row);
        if (conflict) counts.prunes++;
        else enumerate([...columns, col]);
      }
    }
    enumerate([]);
    expect(queens(n).at(-1)?.counts).toEqual(counts);
  }
});

test("the full N=4 board trace prunes conflicting positions and undoes placements", () => {
  const frames = queens(4);
  expect(frames.filter(({ title }) => title === "N-Queens / solution").map(({ array }) => array)).toEqual([
    ["2", "4", "1", "3"], ["3", "1", "4", "2"],
  ]);
  const pruned = frames.filter(({ title }) => title === "N-Queens / prune");
  expect(pruned.some(({ narration }) => narration.includes("column"))).toBe(true);
  expect(pruned.some(({ narration }) => narration.includes("diagonal"))).toBe(true);
  expect(pruned.every(({ nodes }) => nodes.find(({ active }) => active)?.label === "×")).toBe(true);
  expect(frames.some(({ title }) => title === "N-Queens / undo")).toBe(true);
  expect(frames.at(-1)?.nodes.some(({ label }) => label === "Q")).toBe(false);
  expect(frames.at(-1)?.counts).toEqual({ checks: 60, prunes: 44, solutions: 2 });
  expectInStage(frames);
});

test("invalid inputs and operation names hold the current model", () => {
  const attempts = [
    [recursionTreeVisualizer, "subsets", "2,2"],
    [recursionTreeVisualizer, "permutations", "1,,2"],
    [recursionTreeVisualizer, "fibonacci-naive", "7"],
    [recursionTreeVisualizer, "unknown", ""],
    [backtrackingBoardVisualizer, "n-queens", "9"],
    [backtrackingBoardVisualizer, "n-queens", "0"],
    [backtrackingBoardVisualizer, "unknown", ""],
  ] as const;
  for (const [visualizer, operation, input] of attempts) {
    const original = visualizer.initialModel();
    const result = visualizer.run(original, operation, input);
    expect(result.model).toBe(original);
    expect(result.frames).toHaveLength(1);
    expect(result.frames[0].title).toMatch(/held/i);
  }
});

test("Subsets lesson attaches a prediction before any output and highlights real code lines", () => {
  const courseModule = Module.parse(module05Backtracking);
  expect(courseModule.id).toBe("recursion-and-backtracking");
  expect(courseModule.lessons.map(({ id }) => id)).toEqual([
    "subsets", "recursion-trees-and-memoization", "permutations", "n-queens", "backtracking-template",
  ]);
  const [lesson] = courseModule.lessons;
  const { op, input } = lesson.visualize.scenario!;
  const frames = tree(op, input);
  const checkpoint = lesson.visualize.predict![0];
  const firstOutput = frames.findIndex(({ title }) => title === "Subsets / emit");
  expect(checkpoint.frame).toBeLessThan(firstOutput);
  expect(checkpoint.options[checkpoint.answer]).toBe(`[${frames[firstOutput].array!.join(", ")}]`);
  expect(lesson.problems.problems).toHaveLength(3);
  for (const { frame, pseudocode, cpp, java, python } of lesson.code.highlight) {
    expect(frames[frame]).toBeDefined();
    expect(pseudocode?.every((line) => lesson.code.pseudocode[line - 1])).toBe(true);
    for (const [lang, lines] of [["cpp", cpp], ["java", java], ["python", python]] as const) {
      expect(lines?.every((line) => lesson.code.languages[lang].split("\n")[line - 1]?.trim())).toBe(true);
    }
  }
});
