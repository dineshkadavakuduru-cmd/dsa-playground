import { expect, test } from "@playwright/test";
import {
  createInitialModel,
  executeOperation,
  initialFrames,
  type ArrayModel,
  type StepFrame,
} from "../app/_lib/visualizers/all";

// Array visualizer logic. Every reference value below is written independently
// of app/_lib/visualizers/array.ts so a layout or algorithm drift in the
// visualizer cannot silently pass these tests.
const REF_VALUES = [5, 2, 9, 4, 7, 1];

const model = createInitialModel("array") as ArrayModel;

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
  expect(frame.nodes.length + frame.edges.length).toBeLessThan(40);
  expect(sentenceCount(frame.narration)).toBeLessThanOrEqual(2);
}

function activeIds(frame: StepFrame): string[] {
  return frame.nodes.filter((node) => node.active).map((node) => node.id);
}

function visitedIds(frame: StepFrame): string[] {
  return frame.nodes.filter((node) => node.visited).map((node) => node.id);
}

// Independent walk: from index 0 up to (and including) the target, the active
// cell is the current step and every earlier cell has been visited.
function refAccessSteps(target: number): Array<{ active: number; visited: number[] }> {
  const out: Array<{ active: number; visited: number[] }> = [];
  for (let step = 0; step <= target; step += 1) {
    out.push({ active: step, visited: Array.from({ length: step }, (_, index) => index) });
  }
  return out;
}

// Independent sweep: a pointer at each end moves inward one cell per frame.
function refPointerPairs(length: number): Array<[number, number]> {
  const pairs: Array<[number, number]> = [];
  let left = 0;
  let right = length - 1;
  while (left <= right) {
    pairs.push([left, right]);
    left += 1;
    right -= 1;
  }
  return pairs;
}

function refPointerVisited(length: number, left: number, right: number): number[] {
  const out: number[] = [];
  for (let index = 0; index < left; index += 1) out.push(index);
  for (let index = right + 1; index < length; index += 1) out.push(index);
  return out;
}

// Independent window positions for a fixed size.
function refWindowStarts(length: number, size: number): number[] {
  const starts: number[] = [];
  if (length < size) return starts;
  for (let start = 0; start + size <= length; start += 1) starts.push(start);
  return starts;
}

test.describe("array: initial model", () => {
  test("is the deterministic seed row", () => {
    expect(model.values).toEqual(REF_VALUES);
  });

  test("overview frame satisfies the contract", () => {
    const frames = initialFrames("array", model);
    expect(frames.length).toBeGreaterThan(0);
    for (const frame of frames) expectFrameContract(frame);
  });
});

test.describe("array: access", () => {
  const target = 4;
  const result = executeOperation("array", model, "access", String(target));

  test("walks one frame per step up to the requested index", () => {
    const expected = refAccessSteps(target);
    expect(result.model).toEqual(model);
    expect(result.frames).toHaveLength(expected.length);
    result.frames.forEach((frame, step) => {
      expect(activeIds(frame)).toEqual([`item-${expected[step].active}`]);
      expect(visitedIds(frame)).toEqual(expected[step].visited.map((index) => `item-${index}`));
      const active = frame.nodes.find((node) => node.active)!;
      expect(active.label).toBe(String(REF_VALUES[expected[step].active]));
      expect(active.detail).toBe(String(expected[step].active));
      expect(active.shape).toBe("box");
    });
  });

  test("the final frame reads the requested value", () => {
    const last = result.frames[result.frames.length - 1];
    expect(last.narration).toContain(String(REF_VALUES[target]));
    for (const frame of result.frames) expectFrameContract(frame);
  });

  test("an out-of-range index is held", () => {
    const outOfRange = executeOperation("array", model, "access", String(REF_VALUES.length));
    expect(outOfRange.model).toEqual(model);
    expect(outOfRange.frames).toHaveLength(1);
    expect(outOfRange.frames[0].narration).toMatch(/outside the valid range/i);
    expectFrameContract(outOfRange.frames[0]);
  });

  test("a non-integer index is refused", () => {
    const invalid = executeOperation("array", model, "access", "abc");
    expect(invalid.model).toEqual(model);
    expect(invalid.frames).toHaveLength(1);
    expect(invalid.frames[0].narration).toMatch(/^Invalid input/);
    expectFrameContract(invalid.frames[0]);
  });

  test("is deterministic", () => {
    const again = executeOperation("array", model, "access", String(target));
    expect(again.frames).toEqual(result.frames);
    expect(again.model).toEqual(result.model);
  });
});

test("array: direct indexing reads just the requested cell", () => {
  const result = executeOperation("array", model, "index", "3");
  expect(result.model).toEqual(model);
  expect(result.frames).toHaveLength(2);
  expect(result.frames[0].pseudocode).toContain("base + 3 * cellSize");
  expect(activeIds(result.frames[0])).toEqual([]);
  expect(activeIds(result.frames[1])).toEqual(["item-3"]);
  expect(result.frames[1].nodes.find((node) => node.active)?.label).toBe("4");
  for (const frame of result.frames) {
    expect(visitedIds(frame)).toEqual([]);
    expect(frame.complexity).toBe("O(1)");
    expectFrameContract(frame);
  }
});

test("array: direct indexing rejects a missing cell", () => {
  const result = executeOperation("array", model, "index", "-1");
  expect(result.model).toEqual(model);
  expect(result.frames).toHaveLength(1);
  expect(activeIds(result.frames[0])).toEqual([]);
  expect(result.frames[0].narration).toContain("outside the valid range");
});

test.describe("array: append", () => {
  const result = executeOperation("array", model, "append", "8");

  test("the model grows by one and the new cell is last", () => {
    const expected = [...REF_VALUES, 8];
    expect((result.model as ArrayModel).values).toEqual(expected);
    expect(result.frames).toHaveLength(2);
    const last = result.frames[result.frames.length - 1];
    expect(last.nodes).toHaveLength(expected.length);
    expect(activeIds(last)).toEqual([`item-${expected.length - 1}`]);
    expect(last.nodes[last.nodes.length - 1].label).toBe("8");
  });

  test("every frame satisfies the contract and hard limits", () => {
    for (const frame of result.frames) expectFrameContract(frame);
  });

  test("an invalid value is held without changing the model", () => {
    const invalid = executeOperation("array", model, "append", "oops");
    expect(invalid.model).toEqual(model);
    expect(invalid.frames).toHaveLength(1);
    expect(invalid.frames[0].narration).toMatch(/^Invalid input/);
    expectFrameContract(invalid.frames[0]);
  });

  test("is deterministic", () => {
    const again = executeOperation("array", model, "append", "8");
    expect(again.frames).toEqual(result.frames);
    expect(again.model).toEqual(result.model);
  });
});

test.describe("array: two-pointers", () => {
  const result = executeOperation("array", model, "two-pointers", "");
  const pairs = refPointerPairs(REF_VALUES.length);

  test("moves a pointer from each end until they meet", () => {
    expect(result.model).toEqual(model);
    expect(result.frames).toHaveLength(pairs.length);
    result.frames.forEach((frame, step) => {
      const [left, right] = pairs[step];
      const expectedActive = [...new Set([left, right])].map((index) => `item-${index}`);
      expect(activeIds(frame)).toEqual(expectedActive);
      expect(visitedIds(frame)).toEqual(
        refPointerVisited(REF_VALUES.length, left, right).map((index) => `item-${index}`),
      );
      const leftNode = frame.nodes.find((node) => node.id === `item-${left}`)!;
      expect(leftNode.label).toBe(String(REF_VALUES[left]));
    });
    // The sweep ends at the middle: exactly ceil(n / 2) frames, and the last
    // pair never has the left pointer past the right one.
    const [lastLeft, lastRight] = pairs[pairs.length - 1];
    expect(pairs).toHaveLength(Math.ceil(REF_VALUES.length / 2));
    expect(lastLeft).toBeLessThanOrEqual(lastRight);
  });

  test("every frame satisfies the contract and hard limits", () => {
    for (const frame of result.frames) expectFrameContract(frame);
  });

  test("is deterministic", () => {
    const again = executeOperation("array", model, "two-pointers", "");
    expect(again.frames).toEqual(result.frames);
  });
});

test.describe("array: window", () => {
  const size = 3;
  const result = executeOperation("array", model, "window", "");
  const starts = refWindowStarts(REF_VALUES.length, size);

  test("slides a size-3 window one position per frame", () => {
    expect(result.model).toEqual(model);
    expect(result.frames).toHaveLength(starts.length);
    starts.forEach((start, step) => {
      const frame = result.frames[step];
      const window = Array.from({ length: size }, (_, offset) => start + offset);
      expect(activeIds(frame)).toEqual(window.map((index) => `item-${index}`));
      const sum = window.reduce((total, index) => total + REF_VALUES[index], 0);
      expect(frame.narration).toContain(String(sum));
    });
  });

  test("every frame satisfies the contract and hard limits", () => {
    for (const frame of result.frames) expectFrameContract(frame);
  });

  test("is deterministic", () => {
    const again = executeOperation("array", model, "window", "");
    expect(again.frames).toEqual(result.frames);
  });

  test("each slide explains the running maximum", () => {
    expect(result.frames.map((frame) => frame.narration.match(/best so far is (\d+)/i)?.[1]))
      .toEqual(["16", "16", "20", "20"]);
    expect(result.frames[1].pseudocode).toContain("sum - a[0] + a[3]");
  });
});

test("array: prefix sums start with zero and accumulate one element per frame", () => {
  const values = [3, -5, 7];
  const result = executeOperation("array", { values }, "prefix-sums", "");
  expect(result.model).toEqual({ values });
  expect(result.frames.map((frame) => frame.nodes.map((node) => Number(node.label)))).toEqual([
    [0], [0, 3], [0, 3, -2], [0, 3, -2, 5],
  ]);
  for (const frame of result.frames) expectFrameContract(frame);
});

test("array: an empty input still has one prefix sum", () => {
  const result = executeOperation("array", { values: [] }, "prefix-sums", "");
  expect(result.frames).toHaveLength(1);
  expect(result.frames[0].nodes.map((node) => node.label)).toEqual(["0"]);
});

test("array: a range query highlights both prefix boundaries", () => {
  const result = executeOperation("array", model, "prefix-sums", "2 5");
  const query = result.frames.at(-1)!;
  expect(activeIds(query)).toEqual(["item-2", "item-5"]);
  expect(query.pseudocode).toBe("prefix[5] - prefix[2] = 27 - 7 = 20");
  expectFrameContract(query);
});
