import { expect, test } from "@playwright/test";
import {
  createInitialModel,
  executeOperation,
  initialFrames,
  type CallStackModel,
  type StepFrame,
} from "../app/_lib/visualizers/all";

// Call-stack visualizer logic. The reference factorial and depth sequences are
// derived independently of app/_lib/visualizers/call-stack.ts.
const model = createInitialModel("call-stack") as CallStackModel;

function refFactorial(n: number): number {
  let result = 1;
  for (let index = 2; index <= n; index += 1) result *= index;
  return result;
}

function refPushLabels(n: number, step: number): string[] {
  const labels: string[] = [];
  for (let frame = n; frame >= n - step; frame -= 1) labels.push(`factorial(${frame})`);
  return labels;
}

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

function activeNode(frame: StepFrame) {
  const active = frame.nodes.filter((node) => node.active);
  expect(active).toHaveLength(1);
  return active[0];
}

test.describe("call-stack: initial model", () => {
  test("is the factorial seed", () => {
    expect(model.fn).toBe("factorial");
    expect(model.n).toBeGreaterThanOrEqual(0);
    expect(model.n).toBeLessThanOrEqual(6);
  });

  test("overview frame satisfies the contract", () => {
    const frames = initialFrames("call-stack", model);
    expect(frames.length).toBeGreaterThan(0);
    for (const frame of frames) expectFrameContract(frame);
  });
});

test.describe("call-stack: factorial", () => {
  const n = 4;
  const result = executeOperation("call-stack", model, "factorial", String(n));

  test("clamps into the model and pushes one frame per pending call", () => {
    expect(result.model).toEqual({ fn: "factorial", n });
    expect(result.frames).toHaveLength(2 * n + 2);
    for (let step = 0; step <= n; step += 1) {
      const frame = result.frames[step];
      expect(frame.nodes.map((node) => node.label)).toEqual(refPushLabels(n, step));
      expect(frame.nodes).toHaveLength(step + 1);
      expect(frame.nodes.every((node) => node.detail === undefined)).toBe(true);
      expect(activeNode(frame).id).toBe(`frame-${n - step}`);
    }
  });

  test("the base case returns 1 and then every frame unwinds with its value", () => {
    const base = result.frames[n + 1];
    expect(activeNode(base).id).toBe("frame-0");
    expect(activeNode(base).detail).toBe("1");

    for (let frame = 1; frame <= n; frame += 1) {
      const unwind = result.frames[n + 1 + frame];
      expect(activeNode(unwind).id).toBe(`frame-${frame}`);
      expect(activeNode(unwind).detail).toBe(String(refFactorial(frame)));
      expect(unwind.nodes).toHaveLength(n - frame + 1);
    }

    const last = result.frames[result.frames.length - 1];
    expect(activeNode(last).id).toBe(`frame-${n}`);
    expect(activeNode(last).detail).toBe(String(refFactorial(n)));
  });

  test("every frame satisfies the contract and hard limits", () => {
    for (const frame of result.frames) expectFrameContract(frame);
  });

  test("is deterministic", () => {
    const again = executeOperation("call-stack", model, "factorial", String(n));
    expect(again.frames).toEqual(result.frames);
    expect(again.model).toEqual(result.model);
  });
});

test.describe("call-stack: clamping", () => {
  test("values above the ceiling clamp to six", () => {
    const result = executeOperation("call-stack", model, "factorial", "9");
    expect(result.model).toEqual({ fn: "factorial", n: 6 });
    expect(result.frames).toHaveLength(14);
    expect(activeNode(result.frames[result.frames.length - 1]).detail).toBe(String(refFactorial(6)));
  });

  test("negative values clamp to the base case only", () => {
    const result = executeOperation("call-stack", model, "factorial", "-3");
    expect(result.model).toEqual({ fn: "factorial", n: 0 });
    expect(result.frames).toHaveLength(2);
    expect(activeNode(result.frames[result.frames.length - 1]).detail).toBe("1");
  });

  test("a non-integer input is held", () => {
    const invalid = executeOperation("call-stack", model, "factorial", "abc");
    expect(invalid.model).toEqual(model);
    expect(invalid.frames).toHaveLength(1);
    expect(invalid.frames[0].narration).toMatch(/^Invalid input/);
    expectFrameContract(invalid.frames[0]);
  });
});
