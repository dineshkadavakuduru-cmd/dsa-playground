import type {
  OperationDefinition,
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

export const VISUALIZERS: Record<StructureKind, Visualizer<StructureModel>> = {
  stack: stackVisualizer,
  queue: queueVisualizer,
  bst: bstVisualizer,
  avl: avlVisualizer,
  heap: heapVisualizer,
  graph: graphVisualizer,
  "big-o": bigOVisualizer,
};

export function getVisualizer(kind: StructureKind): Visualizer<StructureModel> {
  return VISUALIZERS[kind];
}

export const STRUCTURES: Record<
  StructureKind,
  { label: string; short: string; description: string; complexity: string }
> = Object.fromEntries(
  (Object.keys(VISUALIZERS) as StructureKind[]).map((kind) => {
    const { label, short, description, complexity } = VISUALIZERS[kind];
    return [kind, { label, short, description, complexity }];
  }),
) as Record<StructureKind, { label: string; short: string; description: string; complexity: string }>;

export const OPERATIONS: Record<StructureKind, OperationDefinition[]> = Object.fromEntries(
  (Object.keys(VISUALIZERS) as StructureKind[]).map((kind) => [kind, VISUALIZERS[kind].operations]),
) as Record<StructureKind, OperationDefinition[]>;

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
    case 'stack':
      return { values: Array.from({ length: 4 }, pick) };
    case 'queue':
      return { values: Array.from({ length: 5 }, pick) };
    case 'bst': {
      let model: TreeModel = { nextId: 1 };
      Array.from({ length: 6 }, pick).forEach((value) => {
        model = insertBstModel(model, value).model as TreeModel;
      });
      return model;
    }
    case 'avl': {
      let model: TreeModel = { nextId: 1 };
      Array.from({ length: 7 }, pick).forEach((value) => {
        model = insertAvlModel(model, value).model as TreeModel;
      });
      return model;
    }
    case 'heap':
      return { values: heapify(Array.from({ length: 7 }, pick)) };
    case 'graph': {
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
    case 'big-o':
      // Keep the plotted point count small enough that the combined compare
      // frame stays under the 40-node hard limit (4 * 8 = 32).
      return { n: Math.floor(Math.random() * 5) + 4 };
  }
}
