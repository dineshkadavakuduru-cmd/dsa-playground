import { expect, test } from "@playwright/test";
import {
  createInitialModel,
  executeOperation,
  initialFrames,
  type StepFrame,
} from "../app/_lib/visualizers/all";

// Big-O visualizer logic. The reference implementation below is written
// independently of the visualizer so a formula drift in app/_lib/visualizers/
// big-o.ts cannot silently pass these tests.
const REF_FUNCTIONS: Array<(n: number) => number> = [
  () => 1, // O(1)
  (n) => Math.max(1, Math.ceil(Math.log2(n + 1))), // O(log n)
  (n) => n, // O(n)
  (n) => n * n, // O(n^2)
];

const model = createInitialModel("big-o");
const N = (model as { n: number }).n;

function sentenceCount(text: string): number {
  return text
    .split(/[.!?]/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0).length;
}

function expectFrameContract(frame: StepFrame) {
  expect(frame.title.length).toBeGreaterThan(0);
  expect(frame.narration.length).toBeGreaterThan(0);
  expect(frame.pseudocode.length).toBeGreaterThan(0);
  expect(frame.complexity.length).toBeGreaterThan(0);
  expect(Array.isArray(frame.nodes)).toBe(true);
  expect(Array.isArray(frame.edges)).toBe(true);
  // Hard limit from the task: nodes plus edges must stay under 40 per frame.
  expect(frame.nodes.length + frame.edges.length).toBeLessThan(40);
  // Narration is capped at two sentences.
  expect(sentenceCount(frame.narration)).toBeLessThanOrEqual(2);
}

test.describe("big-o: compare", () => {
  const result = executeOperation("big-o", model, "compare", "");

  test("emits one frame per function plus a combined frame", () => {
    expect(result.frames).toHaveLength(REF_FUNCTIONS.length + 1);
    expect(result.model).toEqual(model);
  });

  test("each single-function frame has exactly n points with the reference values", () => {
    const singleFrames = result.frames.slice(0, REF_FUNCTIONS.length);
    singleFrames.forEach((frame, functionIndex) => {
      expect(frame.nodes).toHaveLength(N);
      const details = frame.nodes.map((node) => Number(node.detail));
      const expected = Array.from({ length: N }, (_, index) => REF_FUNCTIONS[functionIndex](index + 1));
      expect(details).toEqual(expected);
      // Integer and monotonic non-decreasing.
      expect(details.every((value) => Number.isInteger(value))).toBe(true);
      expect([...details].sort((a, b) => a - b)).toEqual(details);
      expect(frame.nodes.map((node) => node.label)).toEqual(
        Array.from({ length: N }, (_, index) => `n=${index + 1}`),
      );
      expect(frame.nodes.every((node) => node.shape === "sphere")).toBe(true);
    });
  });

  test("the logarithmic frame explains the rounded values it plots", () => {
    const frame = result.frames[1];
    expect(frame.nodes.map((node) => node.detail)).toEqual(["1", "2", "2", "3", "3", "3"]);
    expect(frame.nodes[4].position.y).toBeCloseTo(-2 + (3 / 36) * 4);
    expect(frame.pseudocode).toContain("ceil(log2(n + 1))");
    expect(frame.narration).toContain("rounds log₂(n + 1) up");
  });

  test("the final frame combines all four curves (4n nodes) on the graph camera", () => {
    const combined = result.frames[result.frames.length - 1];
    expect(combined.nodes).toHaveLength(REF_FUNCTIONS.length * N);
    expect(combined.camera).toBe("graph");
    const expected: number[] = [];
    for (const fn of REF_FUNCTIONS) {
      for (let n = 1; n <= N; n += 1) expected.push(fn(n));
    }
    expect(combined.nodes.map((node) => Number(node.detail))).toEqual(expected);
  });

  test("every frame satisfies the contract and hard limits", () => {
    for (const frame of result.frames) expectFrameContract(frame);
  });

  test("is deterministic (no randomness or time)", () => {
    const again = executeOperation("big-o", model, "compare", "");
    expect(again.frames).toEqual(result.frames);
    expect(again.model).toEqual(result.model);
  });
});

test.describe("big-o: double", () => {
  const result = executeOperation("big-o", model, "double", "");

  test("shows the same formulas evaluated at n and 2n", () => {
    expect(result.frames.length).toBeGreaterThanOrEqual(2);
    expect(result.model).toEqual(model);
    const before = result.frames[0].nodes.map((node) => Number(node.detail));
    const after = result.frames[1].nodes.map((node) => Number(node.detail));
    expect(before).toEqual(REF_FUNCTIONS.map((fn) => fn(N)));
    expect(after).toEqual(REF_FUNCTIONS.map((fn) => fn(2 * N)));
  });

  test("every frame satisfies the contract and hard limits", () => {
    for (const frame of result.frames) expectFrameContract(frame);
  });

  test("is deterministic (no randomness or time)", () => {
    const again = executeOperation("big-o", model, "double", "");
    expect(again.frames).toEqual(result.frames);
  });
});

test.describe("big-o: initial model", () => {
  test("provides a contract-valid overview frame", () => {
    const frames = initialFrames("big-o", model);
    expect(frames.length).toBeGreaterThan(0);
    for (const frame of frames) expectFrameContract(frame);
  });
});
