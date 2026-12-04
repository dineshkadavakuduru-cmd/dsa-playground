import type { StructureModel } from "./shared";

export type StructureKind = 'stack' | 'queue' | 'bst' | 'avl' | 'heap' | 'graph';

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
}

export interface SceneEdge {
  id: string;
  from: string;
  to: string;
  weight?: number;
  active?: boolean;
  path?: boolean;
}

export type CameraPreset = 'default' | 'graph' | 'rotate-left' | 'rotate-right';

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
  pathEdges?: string[];
  camera?: CameraPreset;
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
