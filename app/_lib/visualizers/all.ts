// TEST-ONLY synchronous engine facade.
//
// This module statically imports every visualizer, so it must never be imported
// by anything under `app/`: app code uses the pure manifest plus the lazy
// `loadVisualizer` in `registry.ts`. Tests keep the old synchronous API here so
// their assertions stay byte-for-byte identical across the chunk split.
import type {
  OperationResult,
  StepFrame,
  StructureKind,
  Visualizer,
} from "./types";
import type { GraphEdge, StructureModel, TreeModel } from "./shared";
import { stackVisualizer } from "./stack";
import { queueVisualizer } from "./queue";
import { bstVisualizer, insertBstModel } from "./bst";
import { avlVisualizer, insertAvlModel } from "./avl";
import { heapVisualizer, heapify } from "./heap";
import { graphVisualizer } from "./graph";
import { bigOVisualizer } from "./big-o";
import { arrayVisualizer } from "./array";
import { callStackVisualizer } from "./call-stack";
import { linkedListVisualizer } from "./linked-list";
import { circularQueueVisualizer } from "./circular-queue";
import { dequeVisualizer } from "./deque";
import { monotonicStackVisualizer } from "./monotonic-stack";
import { recursionTreeVisualizer } from "./recursion-tree";
import { backtrackingBoardVisualizer } from "./backtracking-board";
import { hashTableVisualizer } from "./hash-table";
import { sortingVisualizer } from "./sorting";
import { countingArrayVisualizer } from "./counting-array";
import { treeTraversalVisualizer } from "./tree-traversal";
import { trieVisualizer } from "./trie";
import { avlRotationsVisualizer } from "./avl-rotations";
import { heapDualVisualizer } from "./heap-dual";

export type {
  StructureKind,
  Shape,
  Vec3,
  SceneNode,
  SceneEdge,
  CameraPreset,
  StepFrame,
  OperationDefinition,
  OperationResult,
  Visualizer,
} from "./types";

export type {
  TreeNode,
  StackModel,
  QueueModel,
  TreeModel,
  HeapModel,
  GraphEdge,
  GraphModel,
  BigOModel,
  ArrayModel,
  CallStackModel,
  TrieModel,
  StructureModel,
  ParsedInt,
} from "./shared";

export {
  MAX_INPUT_VALUE,
  parseStrictInt,
  isMinHeap,
  isBstOrdered,
  avlAudit,
} from "./shared";

export const VISUALIZERS: Record<StructureKind, Visualizer<StructureModel>> = {
  stack: stackVisualizer,
  queue: queueVisualizer,
  bst: bstVisualizer,
  avl: avlVisualizer,
  heap: heapVisualizer,
  graph: graphVisualizer,
  "big-o": bigOVisualizer,
  array: arrayVisualizer,
  "call-stack": callStackVisualizer,
  "linked-list": linkedListVisualizer,
  "circular-queue": circularQueueVisualizer,
  deque: dequeVisualizer,
  "monotonic-stack": monotonicStackVisualizer,
  "recursion-tree": recursionTreeVisualizer,
  "backtracking-board": backtrackingBoardVisualizer,
  "hash-table": hashTableVisualizer,
  sorting: sortingVisualizer,
  "counting-array": countingArrayVisualizer,
  "tree-traversal": treeTraversalVisualizer,
  trie: trieVisualizer,
  "avl-rotations": avlRotationsVisualizer,
  "heap-dual": heapDualVisualizer,
};

export function getVisualizer(kind: StructureKind): Visualizer<StructureModel> {
  return VISUALIZERS[kind];
}

export function createInitialModel(kind: StructureKind): StructureModel {
  return VISUALIZERS[kind].initialModel();
}

export function initialFrames(kind: StructureKind, model: StructureModel): StepFrame[] {
  return VISUALIZERS[kind].initialFrames(model);
}

export function executeOperation(
  kind: StructureKind,
  model: StructureModel,
  operation: string,
  inputValue?: string,
  randomize = false,
): OperationResult {
  return VISUALIZERS[kind].run(model, operation, inputValue as string, randomize);
}

export function randomizeModel(kind: StructureKind): StructureModel {
  const pick = () => Math.floor(Math.random() * 89) + 10;
  switch (kind) {
    case "stack":
      return { values: Array.from({ length: 4 }, pick) };
    case "queue":
      return { values: Array.from({ length: 5 }, pick) };
    case "bst": {
      let model: TreeModel = { nextId: 1 };
      Array.from({ length: 6 }, pick).forEach((value) => {
        model = insertBstModel(model, value).model as TreeModel;
      });
      return model;
    }
    case "avl": {
      let model: TreeModel = { nextId: 1 };
      Array.from({ length: 7 }, pick).forEach((value) => {
        model = insertAvlModel(model, value).model as TreeModel;
      });
      return model;
    }
    case "heap":
      return { values: heapify(Array.from({ length: 7 }, pick)) };
    case "graph": {
      const vertices = [0, 1, 2, 3, 4, 5];
      const edges: GraphEdge[] = [];
      for (let from = 0; from < vertices.length; from += 1) {
        for (let to = from + 1; to < vertices.length; to += 1) {
          if (Math.random() > 0.62) {
            edges.push({ from, to, weight: Math.floor(Math.random() * 9) + 1 });
          }
        }
      }
      return { vertices, edges, nextId: vertices.length };
    }
    case "big-o":
      // Keep the plotted point count small enough that the combined compare
      // frame stays under the 40-node hard limit (4 * 8 = 32).
      return { n: Math.floor(Math.random() * 5) + 4 };
    case "array":
      return { values: Array.from({ length: 6 }, pick) };
    case "linked-list":
      return { values: Array.from({ length: 5 }, pick) };
    case "circular-queue":
    case "deque": {
      const visualizer = kind === "deque" ? dequeVisualizer : circularQueueVisualizer;
      const model = visualizer.initialModel();
      return { ...model, slots: model.slots.map((value) => value === null ? null : pick()) };
    }
    case "monotonic-stack":
      return { values: Array.from({ length: 5 }, pick) };
    case "call-stack":
      return { fn: "factorial", n: Math.floor(Math.random() * 7) };
    case "recursion-tree":
    case "backtracking-board":
    case "hash-table":
    case "sorting":
    case "counting-array":
    case "tree-traversal":
    case "trie":
    case "avl-rotations":
    case "heap-dual":
      return getVisualizer(kind).initialModel();
  }
}
