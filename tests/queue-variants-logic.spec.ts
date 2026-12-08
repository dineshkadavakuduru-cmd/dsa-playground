import { expect, test } from "@playwright/test";
import { loadVisualizer } from "../app/_lib/visualizers/registry";
import type { StepFrame } from "../app/_lib/visualizers/types";

test("circular queue: wrap, fill, reject overflow, and dequeue in FIFO order", async () => {
  const queue = await loadVisualizer("circular-queue");
  const initial = queue.initialModel();
  const wrapped = queue.run(initial, "enqueue", "8");
  expect(wrapped.model).toEqual({ slots: [8, null, 12, 7, 19], head: 2, size: 4 });
  expect(wrapped.frames.at(-1)?.nodes.find((node) => node.active)?.id).toBe("item-0");
  const full = queue.run(wrapped.model, "enqueue", "5").model;
  expect(queue.run(full, "enqueue", "6").model).toEqual(full);
  let state = full;
  for (const value of [12, 7, 19, 8, 5]) {
    const removed = queue.run(state, "dequeue", "");
    expect(removed.frames.at(-1)?.narration).toContain(`Removed ${value}`);
    state = removed.model;
  }
  expect(state).toMatchObject({ slots: [null, null, null, null, null], size: 0 });
  expect(queue.run(state, "dequeue", "").model).toEqual(state);
  expect(initial).toEqual({ slots: [null, null, 12, 7, 19], head: 2, size: 3 });
});

test("deque: front and back wrap independently and preserve sequence", async () => {
  const deque = await loadVisualizer("deque");
  const initial = deque.initialModel();
  const front = deque.run(initial, "push-front", "4").model;
  expect(front).toEqual({ slots: [12, 7, 19, null, 4], head: 4, size: 4 });
  const back = deque.run(front, "push-back", "8").model;
  expect(back).toEqual({ slots: [12, 7, 19, 8, 4], head: 4, size: 5 });
  expect(deque.run(back, "pop-back", "").model).toEqual(front);
  expect(deque.run(front, "pop-front", "").model).toEqual(initial);
  expect(deque.run(initial, "push-front", "x").model).toEqual(initial);
});

test("deque: push-front distinguishes locating a slot from updating the head", async () => {
  const deque = await loadVisualizer("deque");
  const { frames } = deque.run(deque.initialModel(), "push-front", "4");
  expect(frames[0].pseudocode).not.toContain("head <-");
  expect(frames[1].pseudocode).toContain("head <- index");
});

test("queue: dequeue selects its front before the display compacts", async () => {
  const queue = await loadVisualizer("queue");
  const { frames } = queue.run(queue.initialModel(), "dequeue", "");
  expect(frames[0].narration).toContain("Select 4");
  expect(frames[1].narration).toContain("8 becomes the front");
  expect(frames[1].complexity).toContain("linked queue");
});

test("monotonic stack: resolve only strictly warmer temperatures including repeated values", async () => {
  const stack = await loadVisualizer("monotonic-stack");
  const model = { values: [73, 74, 72, 72, 76] };
  const result = stack.run(model, "next-warmer", "");
  const final = result.frames.at(-1)!;
  expect(result.model).toEqual(model);
  expect(final.nodes.map((node) => node.detail)).toEqual(["wait 1", "wait 3", "wait 2", "wait 1", "wait 0"]);
  expect(result.frames[4].nodes[2].detail).toBe("pending");
  expect(stack.run({ values: [] }, "next-warmer", "").frames).toHaveLength(1);
});

test("queue variants: narratives and frame sizes remain bounded on the seed inputs", async () => {
  const cases = [
    ["circular-queue", ["enqueue", "dequeue"]],
    ["deque", ["push-front", "push-back", "pop-front", "pop-back"]],
    ["monotonic-stack", ["next-warmer"]],
  ] as const;
  for (const [id, operations] of cases) {
    const engine = await loadVisualizer(id);
    const model = engine.initialModel();
    const frames: StepFrame[] = engine.initialFrames(model);
    for (const op of operations) frames.push(...engine.run(model, op, "8").frames);
    for (const frame of frames) {
      const sentences = frame.narration.split(/[.!?]+/).filter((part) => part.trim());
      expect(sentences.length).toBeGreaterThan(0);
      expect(sentences.length).toBeLessThanOrEqual(2);
      expect(frame.nodes.length + frame.edges.length).toBeLessThan(40);
    }
  }
});
