import { expect, test } from "@playwright/test";
import { runSort, runSortRace, sortingVisualizer, type SortAlgorithm } from "../app/_lib/visualizers/sorting";
import { countingArrayVisualizer } from "../app/_lib/visualizers/counting-array";
import { Module } from "../app/_lib/content/schema";
import { module06Sorting } from "../content/dsa/module-06-sorting";

test("a race tick records exactly one key comparison or array write", () => {
  for (const algorithm of ["bubble", "selection", "insertion", "merge", "quick", "heap", "counting"] as const) {
    const input = [3, 1, 2, 1];
    const frames = runSortRace(algorithm, input);
    for (const [index, frame] of frames.entries()) {
      expect(frame.counts!.Comparisons + frame.counts!.Writes, algorithm).toBe(index + 1);
    }
    expect(frames.at(-1)?.counts).toEqual(runSort(algorithm, input).frames.at(-1)?.counts);
    expect(frames.at(-1)?.array).toEqual(["1", "1", "2", "3"]);
  }
});

const variants: [SortAlgorithm, { Comparisons: number; Swaps: number; Writes: number }][] = [
  ["bubble", { Comparisons: 3, Swaps: 2, Writes: 4 }],
  ["selection", { Comparisons: 3, Swaps: 2, Writes: 4 }],
  ["insertion", { Comparisons: 3, Swaps: 0, Writes: 4 }],
  ["merge", { Comparisons: 3, Swaps: 0, Writes: 10 }],
  ["quick", { Comparisons: 2, Swaps: 2, Writes: 4 }],
  ["heap", { Comparisons: 3, Swaps: 2, Writes: 4 }],
  ["counting", { Comparisons: 0, Swaps: 0, Writes: 11 }],
];

function randomInput(length: number): number[] {
  let seed = 871;
  return Array.from({ length }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 24) % 13 - 6;
  });
}

const inputs = [
  { name: "random", values: randomInput(15) },
  { name: "sorted", values: [-3, -1, 0, 1, 6] },
  { name: "reverse", values: [5, 4, 3, 2, 1, 0, -1] },
  { name: "duplicates", values: [2, -1, 2, -1, 1, 2, -1] },
  { name: "empty", values: [] },
  { name: "singleton", values: [4] },
];

for (const [algorithm, counts] of variants) {
  test(`${algorithm} returns a sorted permutation and independent frame snapshots`, () => {
    for (const { name, values } of inputs) {
      const original = [...values];
      const result = runSort(algorithm, values);
      const sorted = [...original].sort((a, b) => a - b);
      expect(result.values, name).toEqual(sorted);
      expect(values, name).toEqual(original);
      expect(result.frames[0].array, name).toEqual(original.map(String));
      expect(result.frames.at(-1)?.array, name).toEqual(sorted.map(String));
      expect(result.frames[0].counts, name).toEqual({ Comparisons: 0, Swaps: 0, Writes: 0 });
      let previous = result.frames[0].counts!;
      for (const frame of result.frames) {
        expect(new Set(frame.nodes.map(({ id }) => id)).size).toBe(frame.nodes.length);
        for (const index of frame.activeIndices ?? []) {
          expect(index).toBeGreaterThanOrEqual(0);
          expect(index).toBeLessThan(values.length);
        }
        for (const [key, total] of Object.entries(frame.counts!)) {
          expect(total).toBeGreaterThanOrEqual(previous[key]);
        }
        previous = frame.counts!;
      }
    }
  });

  test(`${algorithm} records exact counts for [3, 1, 2]`, () => {
    expect(runSort(algorithm, [3, 1, 2]).frames.at(-1)?.counts).toEqual(counts);
  });
}

for (const algorithm of ["bubble", "insertion", "merge", "counting"] as const) {
  test(`${algorithm} preserves the order of equal items by scene identity`, () => {
    const { frames } = runSort(algorithm, [2, -1, 2, -1, 1, 2, -1]);
    const expectedOrder = [1, 3, 6, 4, 0, 2, 5];
    const inputIds = frames[0].nodes.map(({ id }) => id);
    expect(frames.at(-1)?.nodes.map(({ id }) => id)).toEqual(expectedOrder.map((index) => inputIds[index]));
  });
}

test("reverse input exposes quadratic comparison growth versus merge and heap", () => {
  const comparisons = (algorithm: SortAlgorithm, n: number) =>
    runSort(algorithm, Array.from({ length: n }, (_, i) => n - i)).frames.at(-1)!.counts!.Comparisons;
  for (const algorithm of ["bubble", "selection", "insertion", "quick"] as const) {
    expect([comparisons(algorithm, 8), comparisons(algorithm, 16)]).toEqual([28, 120]);
  }
  expect([comparisons("merge", 8), comparisons("merge", 16)]).toEqual([12, 32]);
  expect(comparisons("heap", 16)).toBeLessThanOrEqual(3 * comparisons("heap", 8));
});

test("bubble and insertion compare only neighbors on already sorted input", () => {
  const values = [0, 1, 2, 3, 4];
  expect(runSort("bubble", values).frames.at(-1)?.counts).toEqual({ Comparisons: 4, Swaps: 0, Writes: 0 });
  expect(runSort("insertion", values).frames.at(-1)?.counts).toEqual({ Comparisons: 4, Swaps: 0, Writes: 4 });
});

test("selection, Lomuto quicksort, and heap sort can reverse tied record identities", () => {
  for (const [algorithm, values] of [
    ["selection", [2, 2, 1]], ["quick", [2, 2, 1]], ["heap", [1, 1]],
  ] as const) {
    const { frames } = runSort(algorithm, values);
    const [earlier, later] = frames[0].nodes.map(({ id }) => id);
    const ids = frames.at(-1)!.nodes.map(({ id }) => id);
    expect(ids.indexOf(later), algorithm).toBeLessThan(ids.indexOf(earlier));
    if (algorithm === "heap") {
      expect(frames[0].edges).toHaveLength(1);
      expect(frames.at(-1)?.edges).toHaveLength(0);
    }
  }
});

test("counting writes grow linearly with the number of records when the range stays fixed", () => {
  const writes = (n: number) =>
    runSort("counting", Array.from({ length: n }, (_, i) => i % 3 - 1)).frames.at(-1)!.counts!.Writes;
  expect([writes(8), writes(16)]).toEqual([26, 50]);
});

test("counting rejects sparse ranges and fractional keys without allocating buckets", () => {
  for (const values of [[-100000, 100000], [1.5, -1]]) {
    const result = runSort("counting", values);
    expect(result.values).toEqual(values);
    expect(result.frames.at(-1)?.title).toMatch(/held/);
    expect(result.frames.at(-1)?.counts).toEqual({ Comparisons: 0, Swaps: 0, Writes: 0 });
    expect(result.frames.every(({ nodes }) => nodes.length === values.length)).toBe(true);
  }
});

test("visualizers sort entered lists and hold their previous model on invalid input", () => {
  const model = { values: [5, 3] };
  expect(sortingVisualizer.run(model, "merge", "2, 0 -1").model).toEqual({ values: [-1, 0, 2] });
  expect(sortingVisualizer.run(model, "merge", "").model).toEqual({ values: [3, 5] });
  expect(sortingVisualizer.run(model, "merge", "1.5, 3").model).toBe(model);
  const rejected = countingArrayVisualizer.run(model, "counting", "-100, 100");
  expect(rejected.model).toBe(model);
  expect(rejected.frames.at(-1)?.array).toEqual(["5", "3"]);
});

test("insertion keeps the lifted key visible while comparing it after a shift", () => {
  const { frames } = runSort("insertion", [2, 3, 1]);
  const secondComparisonForOne = frames.find(({ activeIndices, narration }) =>
    activeIndices?.includes(0) && narration === "Compare 2 and 1.");
  expect(secondComparisonForOne?.nodes.filter(({ active }) => active).map(({ label }) => label)).toEqual(["2", "1"]);
});

test("counting renders the negative-offset buckets and builds the output from right to left", () => {
  const { frames } = countingArrayVisualizer.run({ values: [] }, "counting", "-2, 0, -2");
  expect(frames.find(({ title }) => title.endsWith("/ buckets"))?.nodes
    .filter(({ id }) => id.startsWith("bucket-"))
    .map(({ label, detail }) => [label, detail])).toEqual([["-2", "0"], ["-1", "0"], ["0", "0"]]);
  const firstPlacement = frames.find(({ title }) => title.endsWith("/ place"));
  expect(firstPlacement?.nodes.find(({ id }) => id === "item-2")?.active).toBe(true);
  expect(frames.at(-1)?.array).toEqual(["-2", "-2", "0"]);
});

test("the merge-sort lesson passes the content schema and runs its stage scenario", () => {
  const sortingModule = Module.parse(module06Sorting);
  expect(sortingModule.id).toBe("sorting-and-searching");
  expect(sortingModule.lessons.map(({ id }) => id)).toEqual([
    "merge-sort", "bubble-sort", "selection-sort", "insertion-sort", "quicksort", "heap-sort",
    "counting-sort", "binary-search-and-bounds", "search-on-the-answer",
  ]);
  const [lesson] = sortingModule.lessons;
  const { scenario } = lesson.visualize;
  expect(scenario?.op).toBe("merge");
  const { frames } = sortingVisualizer.run(sortingVisualizer.initialModel(), scenario!.op, scenario!.input);
  expect(frames[14].narration).toBe("Compare 2 and 2.");
  expect(frames[14].pseudocode).toBe("compare the two fronts");
  expect(frames[14].nodes.filter((node) => node.label === "2" && node.active).map((node) => node.detail)).toEqual(["b · 0", "c · 2"]);
  expect(lesson.code.highlight?.some(({ frame }) => frame === 14)).toBe(false);
  expect(frames[15].nodes.find(({ id }) => id === "buffer-item-1")).toMatchObject({ label: "2", active: true });
  expect(frames[22].title).toBe("Merge sort / copy back");
  for (const prediction of lesson.visualize.predict ?? []) {
    expect(frames[prediction.frame]).toBeDefined();
    expect(prediction.answer).toBeLessThan(prediction.options.length);
  }
  for (const highlight of lesson.code.highlight) {
    expect(frames[highlight.frame]).toBeDefined();
    for (const language of ["cpp", "java", "python"] as const) {
      for (const line of highlight[language] ?? []) {
        expect(lesson.code.languages[language].split("\n")[line - 1]?.trim()).toBeTruthy();
      }
    }
  }
});
