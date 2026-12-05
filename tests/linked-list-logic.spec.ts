import { expect, test } from "@playwright/test";
import { loadVisualizer } from "../app/_lib/visualizers/registry";
import type { StepFrame } from "../app/_lib/visualizers/types";

async function run(op: string, input = "", values = [12, 7, 19, 4, 9]) {
  return (await loadVisualizer("linked-list")).run({ values }, op, input);
}

function active(frame: StepFrame) {
  return frame.nodes.filter((node) => node.active).map((node) => node.label);
}

function links(frame: StepFrame) {
  return frame.edges.map(({ from, to }) => [from, to]);
}

test("linked list: singly linked traversal ends at the tail", async () => {
  const { frames } = await run("singly");
  expect(frames.map(active)).toEqual([["12"], ["7"], ["19"], ["4"], ["9"]]);
  expect(links(frames[0])).toEqual([
    ["item-0", "item-1"], ["item-1", "item-2"], ["item-2", "item-3"], ["item-3", "item-4"],
  ]);
});

test("linked list: doubly linked traversal follows inverse links", async () => {
  const { frames } = await run("doubly");
  expect(frames.map(active)).toEqual([["9"], ["4"], ["19"], ["7"], ["12"]]);
  for (const [from, to] of links(frames[0])) {
    expect(links(frames[0])).toContainEqual([to, from]);
  }
  expect(links(frames[0])).toHaveLength(8);
});

test("linked list: circular traversal includes the tail-to-head link and stops after a lap", async () => {
  const { frames } = await run("circular");
  expect(frames.map(active)).toEqual([["12"], ["7"], ["19"], ["4"], ["9"], ["12"]]);
  expect(links(frames[0])).toContainEqual(["item-4", "item-0"]);
});

test("linked list: reversal rewires one edge per step and preserves the saved suffix", async () => {
  const values = [2, 2, 4];
  const { frames, model } = await run("reverse", "", values);
  expect(links(frames[0])).toEqual([["item-0", "item-1"], ["item-1", "item-2"]]);
  expect(links(frames[1])).toEqual([["item-1", "item-2"]]);
  expect(links(frames.at(-1)!)).toEqual([["item-1", "item-0"], ["item-2", "item-1"]]);
  expect(model).toEqual({ values: [4, 2, 2] });
  expect(values).toEqual([2, 2, 4]);
});

test("linked list: fast and slow return the second middle for even length", async () => {
  const { frames } = await run("middle", "", [1, 2, 3, 4]);
  expect(frames.at(-1)?.narration).toContain("middle is node 2");
});

test("linked list: cycle detection compares identity rather than value", async () => {
  const cycled = await run("cycle", "2");
  expect(cycled.frames.at(-1)?.narration).toMatch(/meet at node 3/);
  expect(links(cycled.frames[0])).toContainEqual(["item-4", "item-2"]);
  const acyclic = await run("cycle", "-1", [9, 9, 9]);
  expect(acyclic.frames.at(-1)?.narration).toMatch(/no cycle/i);
  const single = await run("cycle", "0", [9]);
  expect(single.frames.at(-1)?.narration).toMatch(/meet at node 0/);
});

test("linked list: empty input and an invalid cycle entry stop safely", async () => {
  for (const operation of ["singly", "doubly", "circular", "reverse", "middle", "cycle"]) {
    expect((await run(operation, "", [])).frames).toHaveLength(1);
  }
  const bad = await run("cycle", "5");
  expect(bad.frames).toHaveLength(1);
  expect(bad.frames[0].narration).toMatch(/invalid/i);
});

test("linked list: every frame explains the action in at most two sentences", async () => {
  for (const operation of ["singly", "doubly", "circular", "reverse", "middle", "cycle"]) {
    const { frames } = await run(operation);
    for (const frame of frames) {
      const sentences = frame.narration.split(/[.!?]+/).filter((part) => part.trim());
      expect(sentences.length).toBeGreaterThan(0);
      expect(sentences.length).toBeLessThanOrEqual(2);
      expect(frame.nodes.length + frame.edges.length).toBeLessThan(40);
    }
  }
});
