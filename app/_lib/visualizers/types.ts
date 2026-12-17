import type { StructureModel } from "./shared";

export type StructureKind =
  | 'stack'
  | 'queue'
  | 'bst'
  | 'avl'
  | 'heap'
  | 'graph'
  | 'big-o'
  | 'array'
  | 'call-stack'
  | 'linked-list'
  | 'circular-queue'
  | 'deque'
  | 'monotonic-stack'
  | 'hash-table'
  | 'recursion-tree'
  | 'backtracking-board'
  | 'sorting'
  | 'counting-array'
  | 'tree-traversal'
  | 'trie'
  | 'avl-rotations'
  | 'heap-dual';

export type Shape = 'box' | 'sphere';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SceneNode {
  id: string;
  label: string;
  detail?: string;
  position: Vec3;
  shape: Shape;
  active?: boolean;
  visited?: boolean;
  path?: boolean;
  ghost?: boolean;
  opacity?: number;
  scale?: Vec3;
  motion?: 'arc' | 'pulse';
  sortState?: 'sorted' | 'pivot';
}

export interface SceneEdge {
  id: string;
  from: string;
  to: string;
  weight?: number;
  label?: string;
  direction?: "next" | "prev";
  arc?: boolean;
  active?: boolean;
  path?: boolean;
}

export interface FramePanel {
  label: string;
  values: string[];
  activeIndices?: number[];
}

export type CameraPreset = 'default' | 'graph' | 'rotate-left' | 'rotate-right';

// Optional, additive lesson affordances attached to a frame (ADR-0004 course
// work). Frames produced by the engine omit this; lessons layer it on with
// withLesson(). Existing frames remain valid.
export interface LessonHooks {
  predict?: { prompt: string; options: string[]; answer: number; explain: string };
  checkpoint?: { id: string; label: string };
  highlightLines?: { pseudocode?: number[]; code?: Partial<Record<'cpp' | 'java' | 'python', number[]>> };
}

export interface StepFrame {
  id: string;
  title: string;
  narration: string;
  pseudocode: string;
  complexity: string;
  nodes: SceneNode[];
  edges: SceneEdge[];
  activeId?: string | number;
  activeIndices?: number[];
  array?: string[];
  arrayLabel?: string;
  panels?: FramePanel[];
  pathEdges?: string[];
  camera?: CameraPreset;
  lesson?: LessonHooks;
  counts?: Record<string, number>;
}

export interface OperationDefinition {
  value: string;
  label: string;
  description: string;
  inputLabel: string;
  placeholder: string;
}

export interface OperationResult {
  model: StructureModel;
  frames: StepFrame[];
}

export interface Visualizer<M> {
  id: StructureKind;
  label: string;
  short: string;
  description: string;
  complexity: string;
  initialModel(): M;
  initialFrames(model: M): StepFrame[];
  operations: OperationDefinition[];
  run(model: M, op: string, input: string, randomize?: boolean): OperationResult;
}
