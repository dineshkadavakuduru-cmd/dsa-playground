import type {
  OperationDefinition,
  StructureKind,
  Visualizer,
} from "./types";
import type { StructureModel } from "./shared";
import { MANIFEST } from "./manifest";

// The registry is the only place a StructureKind is mapped to its visualizer.
// Each visualizer is a separate dynamic-import chunk, so a route that only
// reads the catalog (STRUCTURES / OPERATIONS) never ships visualizer code.
const cache = new Map<StructureKind, Promise<Visualizer<StructureModel>>>();

function importVisualizer(kind: StructureKind): Promise<Visualizer<StructureModel>> {
  switch (kind) {
    case "stack":
      return import("./stack").then((module) => module.stackVisualizer);
    case "queue":
      return import("./queue").then((module) => module.queueVisualizer);
    case "bst":
      return import("./bst").then((module) => module.bstVisualizer);
    case "avl":
      return import("./avl").then((module) => module.avlVisualizer);
    case "heap":
      return import("./heap").then((module) => module.heapVisualizer);
    case "graph":
      return import("./graph").then((module) => module.graphVisualizer);
    case "big-o":
      return import("./big-o").then((module) => module.bigOVisualizer);
    case "array":
      return import("./array").then((module) => module.arrayVisualizer);
    case "call-stack":
      return import("./call-stack").then((module) => module.callStackVisualizer);
    case "linked-list":
      return import("./linked-list").then((module) => module.linkedListVisualizer);
    case "circular-queue":
      return import("./circular-queue").then((module) => module.circularQueueVisualizer);
    case "deque":
      return import("./deque").then((module) => module.dequeVisualizer);
    case "monotonic-stack":
      return import("./monotonic-stack").then((module) => module.monotonicStackVisualizer);
    case "recursion-tree":
      return import("./recursion-tree").then((module) => module.recursionTreeVisualizer);
    case "backtracking-board":
      return import("./backtracking-board").then((module) => module.backtrackingBoardVisualizer);
    case "hash-table":
      return import("./hash-table").then((module) => module.hashTableVisualizer);
    case "sorting":
      return import("./sorting").then((module) => module.sortingVisualizer);
    case "counting-array":
      return import("./counting-array").then((module) => module.countingArrayVisualizer);
    case "tree-traversal":
      return import("./tree-traversal").then((module) => module.treeTraversalVisualizer);
    case "trie":
      return import("./trie").then((module) => module.trieVisualizer);
    case "avl-rotations":
      return import("./avl-rotations").then((module) => module.avlRotationsVisualizer);
    case "heap-dual":
      return import("./heap-dual").then((module) => module.heapDualVisualizer);
  }
}

export function loadVisualizer(kind: StructureKind): Promise<Visualizer<StructureModel>> {
  const cached = cache.get(kind);
  if (cached) return cached;
  const pending = importVisualizer(kind);
  cache.set(kind, pending);
  return pending;
}

export const STRUCTURES: Record<
  StructureKind,
  { label: string; short: string; description: string; complexity: string }
> = Object.fromEntries(
  (Object.keys(MANIFEST) as StructureKind[]).map((kind) => {
    const { label, short, description, complexity } = MANIFEST[kind];
    return [kind, { label, short, description, complexity }];
  }),
) as Record<StructureKind, { label: string; short: string; description: string; complexity: string }>;

export const OPERATIONS: Record<StructureKind, OperationDefinition[]> = Object.fromEntries(
  (Object.keys(MANIFEST) as StructureKind[]).map((kind) => [kind, MANIFEST[kind].operations]),
) as Record<StructureKind, OperationDefinition[]>;
