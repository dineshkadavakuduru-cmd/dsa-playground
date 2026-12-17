import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import {
  createInitialModel,
  executeOperation,
  initialFrames,
  type StepFrame,
  type StructureKind,
  type StructureModel,
} from "../app/_lib/visualizers/all";

// T1 — Engine frame snapshot.
//
// Freezes the observable output of every visualizer BEFORE the registry split so
// the refactor in T2-T6 can be proven behavior-preserving. A non-empty diff
// between the committed snapshot and the current engine is a failure.
//
// Regenerate intentionally with: UPDATE_ENGINE_SNAPSHOT=1 npm run test:logic
// (then review the diff in tests/__snapshots__/engine-frames.json).

const SNAPSHOT_PATH = path.join(__dirname, "__snapshots__", "engine-frames.json");

// A deterministic operation script per structure. Inputs are fixed so the
// sequence exercises normal paths, invariants (rotations, sifts, deletion
// cases) and held/underflow frames.
const SCRIPTS = {
  stack: [
    ["push", "5"],
    ["push", "9"],
    ["push", "1"],
    ["peek", ""],
    ["pop", ""],
    ["pop", ""],
    ["pop", ""],
    ["pop", ""],
  ],
  queue: [
    ["enqueue", "5"],
    ["enqueue", "9"],
    ["peek", ""],
    ["dequeue", ""],
    ["enqueue", "1"],
    ["dequeue", ""],
    ["dequeue", ""],
    ["dequeue", ""],
  ],
  bst: [
    ["insert", "8"],
    ["insert", "3"],
    ["insert", "10"],
    ["insert", "1"],
    ["insert", "6"],
    ["insert", "14"],
    ["insert", "4"],
    ["insert", "7"],
    ["insert", "13"],
    ["search", "6"],
    ["search", "99"],
    ["delete", "1"],
    ["delete", "10"],
    ["delete", "3"],
    ["traverse", ""],
  ],
  avl: [
    ["insert", "10"],
    ["insert", "20"],
    ["insert", "30"],
    ["insert", "40"],
    ["insert", "50"],
    ["insert", "25"],
    ["search", "25"],
    ["delete", "20"],
    ["rotate-left", ""],
    ["rotate-right", ""],
  ],
  heap: [
    ["insert", "5"],
    ["insert", "3"],
    ["insert", "8"],
    ["insert", "1"],
    ["insert", "9"],
    ["insert", "2"],
    ["extract", ""],
    ["extract", ""],
    ["peek", ""],
    ["delete", "8"],
    ["delete", "999"],
    ["sift-up", ""],
    ["sift-down", ""],
  ],
  graph: [
    ["add-vertex", "7"],
    ["add-vertex", ""],
    ["add-edge", "0 1 4"],
    ["add-edge", "1 2 3"],
    ["add-edge", "0 2 9"],
    ["add-edge", "2 3 1"],
    ["add-edge", "3 4 2"],
    ["bfs", "0"],
    ["dfs", "0"],
    ["dijkstra", "0 4"],
    ["remove-edge", "0 2"],
    ["remove-vertex", "4"],
    ["add-edge", "0 9 1"],
  ],
  "big-o": [
    ["compare", ""],
    ["double", ""],
  ],
  array: [
    ["access", "4"],
    ["append", "8"],
    ["two-pointers", ""],
    ["window", ""],
  ],
  "call-stack": [["factorial", "4"]],
  "linked-list": [["reverse", ""], ["cycle", "2"]],
  "circular-queue": [["enqueue", "8"], ["dequeue", ""]],
  "deque": [["push-front", "4"], ["pop-back", ""]],
  "monotonic-stack": [["next-warmer", ""]],
  "tree-traversal": [
    ["preorder", ""],
    ["inorder", ""],
    ["postorder", ""],
    ["level-order", ""],
  ],
  trie: [
    ["insert", "cat"],
    ["insert", "car"],
    ["insert", "card"],
    ["search", "car"],
    ["search", "ca"],
    ["prefix", "ca"],
    ["autocomplete", "ca"],
    ["insert", "Cat!"],
  ],
  "avl-rotations": [
    ["insert", "10"],
    ["insert", "20"],
    ["insert", "30"],
    ["insert", "25"],
    ["delete", "10"],
    ["case-ll", ""],
    ["case-lr", ""],
    ["case-rr", ""],
    ["case-rl", ""],
  ],
  "heap-dual": [
    ["insert", "6"],
    ["insert", "2"],
    ["extract", ""],
    ["peek", ""],
    ["build-heap", "9, 4, 7, 1, 8, 2"],
    ["top-k", "3 | 5, 1, 9, 3, 7, 2"],
    ["median", "5, 15, 1, 3, 8"],
  ],
} satisfies Partial<Record<StructureKind, Array<[string, string]>>>;

function serializeFrame(frame: StepFrame) {
  return {
    id: frame.id,
    title: frame.title,
    narration: frame.narration,
    pseudocode: frame.pseudocode,
    complexity: frame.complexity,
    camera: frame.camera ?? null,
    array: frame.array ?? null,
    ...(frame.activeIndices && { activeIndices: frame.activeIndices }),
    ...(frame.panels && { panels: frame.panels }),
    ...(frame.counts && { counts: frame.counts }),
    nodes: frame.nodes.map((node) => ({
      id: node.id,
      label: node.label,
      detail: node.detail ?? null,
      shape: node.shape,
      active: node.active ?? false,
      visited: node.visited ?? false,
      path: node.path ?? false,
      ...(node.motion && { motion: node.motion }),
      position: {
        x: Number(node.position.x.toFixed(4)),
        y: Number(node.position.y.toFixed(4)),
        z: Number(node.position.z.toFixed(4)),
      },
    })),
    edges: frame.edges.map((edge) => ({
      id: edge.id,
      from: edge.from,
      to: edge.to,
      ...(edge.direction && { direction: edge.direction }),
      ...(edge.label && { label: edge.label }),
      ...(edge.arc && { arc: edge.arc }),
      active: edge.active ?? false,
      path: edge.path ?? false,
      weight: edge.weight ?? null,
    })),
  };
}

function serializeModel(model: StructureModel): string {
  return JSON.stringify(model);
}

type SerializedFrame = ReturnType<typeof serializeFrame>;

type SnapshotEntry = {
  initialModel: string;
  initialFrames: SerializedFrame[];
  steps: Array<{ op: string; input: string; model: string; frames: SerializedFrame[] }>;
};

function buildSnapshot() {
  const out: Record<string, SnapshotEntry> = {};
  for (const kind of Object.keys(SCRIPTS) as (keyof typeof SCRIPTS)[]) {
    const start = createInitialModel(kind);
    const entry: SnapshotEntry = {
      initialModel: serializeModel(start),
      initialFrames: initialFrames(kind, start).map(serializeFrame),
      steps: [],
    };
    let model = start;
    for (const [op, input] of SCRIPTS[kind]) {
      const result = executeOperation(kind, model, op, input);
      entry.steps.push({
        op,
        input,
        model: serializeModel(result.model),
        frames: result.frames.map(serializeFrame),
      });
      model = result.model;
    }
    out[kind] = entry;
  }
  return out;
}

test("engine frame snapshot is unchanged", () => {
  const current = buildSnapshot();
  const update = process.env.UPDATE_ENGINE_SNAPSHOT === "1";

  if (update || !fs.existsSync(SNAPSHOT_PATH)) {
    fs.mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
    fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(current, null, 2) + "\n");
    console.log(`[engine-snapshot] wrote ${SNAPSHOT_PATH}`);
    return;
  }

  const baseline = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8"));
  expect(current).toEqual(baseline);
});
