import { expect, test } from "@playwright/test";
import { arrayVisualizer } from "../app/_lib/visualizers/array";

function referenceComparisons(values: number[], key: number, upper: boolean): number {
  if (!values.length) return 0;
  const midpoint = Math.floor(values.length / 2);
  const moveRight = upper ? key >= values[midpoint] : key > values[midpoint];
  return 1 + referenceComparisons(moveRight ? values.slice(midpoint + 1) : values.slice(0, midpoint), key, upper);
}

test("array binary search is leftmost, with half-open lower and upper bounds", () => {
  let state = 179;
  const random = (max: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state >>> 16) % max;
  };
  for (let length = 0; length <= 8; length++) {
    for (let sample = 0; sample < 20; sample++) {
      const values = Array.from({ length }, () => random(8)).sort((a, b) => a - b);
      const key = random(10) - 1;
      const model = { values };
      const lower = values.filter((value) => value < key).length;
      const upper = values.filter((value) => value <= key).length;
      for (const [operation, index] of [
        ["binary-search", values.indexOf(key)],
        ["lower-bound", lower],
        ["upper-bound", upper],
      ] as const) {
        const { frames } = arrayVisualizer.run(model, operation, String(key));
        expect(frames.at(-1)?.pseudocode).toBe(`return ${index}`);
        const comparisons = frames.at(-1)?.counts?.Comparisons;
        const equalityCheck = operation === "binary-search" && lower < length ? 1 : 0;
        expect(comparisons).toBe(referenceComparisons(values, key, operation === "upper-bound") + equalityCheck);
        expect(comparisons).toBeLessThanOrEqual(Math.ceil(Math.log2(length + 1)) + 1);
      }
    }
  }
});

test("binary search rejects an unsorted array instead of sorting it inside the search", () => {
  const model = { values: [3, 2, 1] };
  const result = arrayVisualizer.run(model, "binary-search", "2");
  expect(result.model).toEqual(model);
  expect(result.frames[0].narration).toContain("ascending order");
});

test("answer search matches an exhaustive scan of speeds and counts predicate work", () => {
  const model = arrayVisualizer.initialModel();
  for (const piles of [[1], [4], [2, 8], [3, 6, 7, 11], [11, 3, 11], [8, 8, 8, 8]]) {
    const largest = Math.max(...piles);
    for (let hours = 0; hours <= 25; hours++) {
      const expected = Array.from({ length: largest }, (_, index) => index + 1).find((speed) =>
        piles.reduce((sum, pile) => sum + Math.ceil(pile / speed), 0) <= hours) ?? -1;
      const { frames } = arrayVisualizer.run(model, "answer-search", `${hours}|${piles.join(" ")}`);
      const tested = frames.filter(({ pseudocode }) => pseudocode === "hi <- mid" || pseudocode === "lo <- mid + 1").length;
      expect(frames.at(-1)?.pseudocode).toBe(`return ${expected}`);
      expect(tested).toBeLessThanOrEqual(Math.ceil(Math.log2(largest)));
      expect(frames.at(-1)?.counts).toEqual({ "Feasibility tests": tested, "Pile reads": tested * piles.length });
    }
  }
  expect(arrayVisualizer.run(model, "answer-search", "5|").frames.at(-1)?.pseudocode).toBe("return -1");
  expect(arrayVisualizer.run(model, "answer-search", "5|0 1").model).toBe(model);
});
