import { expect, test } from "@playwright/test";
import { Module } from "../app/_lib/content/schema";
import { hashTableVisualizer as hash, type HashTableModel } from "../app/_lib/visualizers/hash-table";
import type { StepFrame } from "../app/_lib/visualizers/types";
import { module04Hashing } from "../content/dsa/module-04-hashing";

const last = (frames: StepFrame[]) => frames[frames.length - 1];
const work = (probes: number, comparisons = 0, collisions = 0, writes = 0, scanned?: number, moved?: number) =>
  ({ probes, comparisons, collisions, writes, ...(scanned !== undefined && { scanned, moved: moved ?? 0 }) });

test("chaining reveals the home bucket before comparing its keys in insertion order", () => {
  const model = hash.initialModel();
  const { model: next, frames } = hash.run(model, "chaining", "11");
  expect(frames.map((frame) => frame.counts)).toEqual([
    work(0), work(1), work(1, 1, 1), work(1, 2, 1), work(1, 2, 1, 1),
  ]);
  expect(frames.map((frame) => frame.nodes.find((node) => node.active)?.label)).toEqual([
    undefined, "1", "1", "6", "11",
  ]);
  expect(frames[2].nodes.find((node) => node.active)?.motion).toBe("pulse");
  expect((next as HashTableModel).buckets).toEqual([[], [1, 6, 11], [], [], []]);
  expect(model.buckets[1]).toEqual([1, 6]);
  expect(last(frames).edges.map(({ from, to }) => [from, to])).toEqual([
    ["bucket-1", "key-1"], ["key-1", "key-6"], ["key-6", "key-11"],
  ]);
});

test("chaining normalizes a negative key and stops at the first equal key", () => {
  const model = hash.initialModel();
  const empty = { ...model, buckets: [[], [], [], [], []] };
  const single = hash.run(empty, "chaining", "-4");
  expect(last(single.frames).counts).toEqual(work(1, 0, 0, 1));
  expect((single.model as HashTableModel).buckets[1]).toEqual([-4]);
  const duplicate = hash.run(model, "chaining", "6");
  expect(duplicate.model).toEqual(model);
  expect(last(duplicate.frames).counts).toEqual(work(1, 2, 1));
});

test("a lookup follows a collision through a tombstone and insertion checks for duplicates before reuse", () => {
  const initial = hash.initialModel();
  const removed = hash.run(initial, "delete", "6");
  const model = removed.model as HashTableModel;
  expect(model.slots).toEqual([null, 1, "deleted", 11, null]);
  expect(last(removed.frames).counts).toEqual(work(2, 2, 1, 1));
  const found = hash.run(model, "search", "11");
  expect(found.frames.filter((frame) => frame.title === "Probe slot").map((frame) => frame.activeIndices?.[0]))
    .toEqual([1, 2, 3]);
  expect(last(found.frames).title).toBe("Key found");
  expect(last(found.frames).counts).toEqual(work(3, 2, 1));
  const duplicate = hash.run(model, "linear-probe", "11");
  expect(duplicate.model).toEqual(model);
  expect(last(duplicate.frames).counts).toEqual(work(3, 2, 1));
  const inserted = hash.run(model, "linear-probe", "16");
  expect((inserted.model as HashTableModel).slots).toEqual([null, 1, 16, 11, null]);
  expect(last(inserted.frames).counts).toEqual(work(4, 2, 2, 1));
  expect((inserted.model as HashTableModel).buckets).toEqual(initial.buckets);
});

test("a miss stops at a never-used slot, but a full lap can reuse a tombstone", () => {
  const model = hash.initialModel();
  const empty = hash.run(model, "search", "0");
  expect(last(empty.frames).title).toBe("Key absent");
  expect(last(empty.frames).counts).toEqual(work(1));
  const full = { ...model, slots: ["deleted", 1, 2, 3, 4] } satisfies HashTableModel;
  const inserted = hash.run(full, "linear-probe", "-1");
  expect(inserted.frames.filter((frame) => frame.title === "Probe slot").map((frame) => frame.activeIndices?.[0]))
    .toEqual([4, 0, 1, 2, 3]);
  expect((inserted.model as HashTableModel).slots).toEqual([-1, 1, 2, 3, 4]);
  expect(last(inserted.frames).counts).toEqual(work(5, 4, 4, 1));
  const refused = hash.run(inserted.model as HashTableModel, "linear-probe", "9");
  expect(refused.model).toEqual(inserted.model);
  expect(last(refused.frames).title).toBe("Table full");
  expect(last(refused.frames).counts).toEqual(work(5, 5, 5));
});

test("rehash scans old slots and recomputes the destination of each live key", () => {
  const deleted = hash.run(hash.initialModel(), "delete", "6").model as HashTableModel;
  const { model, frames } = hash.run(deleted, "rehash", "");
  const expanded = model as HashTableModel;
  expect(expanded.slots).toEqual([null, 1, 11, null, null, null, null, null, null, null]);
  expect(last(frames).counts).toEqual(work(3, 1, 1, 2, 5, 2));
  expect(last(hash.run(expanded, "search", "11").frames).counts).toEqual(work(2, 2, 1));
  const atCap = hash.run(expanded, "delete", "1").model as HashTableModel;
  const cleaned = hash.run(atCap, "rehash", "");
  expect((cleaned.model as HashTableModel).slots).toEqual([null, 11, null, null, null, null, null, null, null, null]);
  expect(last(cleaned.frames).counts).toEqual(work(1, 0, 0, 1, 10, 1));
});

test("literal hand traces show the effect of table capacity and clustered keys on rehash work", () => {
  for (const [slots, counts] of [
    [[null, null, null, null, null], work(0, 0, 0, 0, 5)],
    [[0, 1, 2, 3, 4], work(5, 0, 0, 5, 5, 5)],
    [[0, 10, 20, 30, 40], work(15, 10, 10, 5, 5, 5)],
    [[0, 10, 20, 30, 40, 50, 60, 70, 80, 90], work(55, 45, 45, 10, 10, 10)],
  ] satisfies Array<[HashTableModel["slots"], Record<string, number>]>) {
    const { frames } = hash.run({ ...hash.initialModel(), slots }, "rehash", "");
    expect(last(frames).counts).toEqual(counts);
  }
});

test("keeps both tables within scene and narration limits and holds invalid input", () => {
  const model = hash.initialModel();
  const capped = { ...model, buckets: [[0, 5, 10, 15, 20, 25], [], [], [], []] };
  const insertion = hash.run(capped, "chaining", "30");
  expect(insertion.model).toEqual(capped);
  expect(last(insertion.frames).counts).toEqual(work(1, 6, 1));
  for (const result of [
    insertion,
    hash.run(model, "rehash", ""),
    hash.run(model, "linear-probe", "not a number"),
    hash.run(model, "chaining", "100001"),
  ]) {
    for (const frame of result.frames) {
      const sentences = frame.narration.split(/[.!?]+/).filter((part) => part.trim());
      expect(sentences.length).toBeGreaterThan(0);
      expect(sentences.length).toBeLessThanOrEqual(2);
      expect(frame.nodes.length).toBeLessThanOrEqual(11);
      expect(frame.nodes.every((node) => Math.abs(node.position.x) <= 2.7)).toBe(true);
    }
  }
  for (const invalid of ["", "not a number", "1.5", "100001"]) {
    const result = hash.run(model, "linear-probe", invalid);
    expect(result.model).toEqual(model);
    expect(last(result.frames).counts).toEqual(work(0));
  }
});

test("lesson predictions precede the selected bucket and the comparison trace", () => {
  const [lesson] = Module.parse(module04Hashing).lessons;
  expect(lesson.visualize.visualizer).toBe(hash.id);
  const scenario = lesson.visualize.scenario!;
  const { frames } = hash.run(hash.initialModel(), scenario.op, scenario.input);
  expect(lesson.visualize.predict?.map(({ frame }) => frames[frame].counts)).toEqual([work(0), work(1)]);
  expect(frames[0].activeIndices).toBeUndefined();
  expect(new Set(frames[0].nodes.map((node) => node.detail))).toEqual(new Set(["bucket"]));
  expect(lesson.code.highlight.map(({ frame }) => frame)).toEqual([1, 2, 3, 4]);
  for (const highlight of lesson.code.highlight) {
    for (const language of ["cpp", "java", "python"] as const) {
      expect(highlight[language]?.every((line) => !!lesson.code.languages[language].split("\n")[line - 1])).toBe(true);
    }
  }
});

test("hashing lesson fixtures expose the intended totals and write order", () => {
  const seed = hash.initialModel();
  const open = hash.run(seed, "tombstone-insert", "16");
  expect(last(open.frames).counts).toEqual(work(4, 2, 2, 1));
  expect((open.model as HashTableModel).slots).toEqual([null, 1, 16, 11, null]);

  const rebuilt = hash.run(seed, "rehash", "");
  expect(last(rebuilt.frames).counts).toEqual(work(4, 1, 1, 3, 5, 3));
  expect((rebuilt.model as HashTableModel).slots).toEqual([null, 1, 11, null, null, null, 6, null, null, null]);

  const maps = hash.run(seed, "map-patterns", "3 1 3 5 | 6");
  expect(maps.frames[3].nodes.find((node) => node.active)).toMatchObject({ label: "3", detail: "2" });
  expect(last(maps.frames).counts).toEqual({ lookups: 7, writes: 6 });
  expect(last(maps.frames).narration).toContain("Indices 0 and 2");
  expect(last(hash.run(seed, "map-patterns", "3 | 6").frames).title).toBe("No pair");
});
