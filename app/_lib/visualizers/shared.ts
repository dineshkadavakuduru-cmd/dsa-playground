import type {
  SceneEdge,
  SceneNode,
  StepFrame,
} from "./types";
import type { HashTableModel } from "./hash-table";

export interface TreeNode {
  id: number;
  value: number;
  left?: TreeNode;
  right?: TreeNode;
  height?: number;
}

export interface StackModel {
  values: number[];
}

export interface QueueModel {
  values: number[];
}

export interface TreeModel {
  root?: TreeNode;
  nextId: number;
}

export interface HeapModel {
  values: number[];
}

export interface TrieNode {
  id: number;
  prefix: string;
  char: string;
  terminal: boolean;
  children: Record<string, number>;
}

export interface TrieModel {
  nodes: TrieNode[];
  words: string[];
  nextId: number;
}

export interface GraphEdge {
  from: number;
  to: number;
  weight: number;
}

export interface GraphModel {
  vertices: number[];
  edges: GraphEdge[];
  nextId: number;
}

export interface BigOModel {
  n: number;
}

export interface ArrayModel {
  values: number[];
}

export interface CallStackModel {
  fn: 'factorial';
  n: number;
}

export interface RingBufferModel {
  slots: Array<number | null>;
  head: number;
  size: number;
}

export type StructureModel =
  | StackModel
  | QueueModel
  | TreeModel
  | HeapModel
  | TrieModel
  | GraphModel
  | BigOModel
  | ArrayModel
  | CallStackModel
  | HashTableModel
  | RingBufferModel;

export const MAX_INPUT_VALUE = 100000;

export type ParsedInt = { ok: true; value: number } | { ok: false; reason: string };

export function parseStrictInt(raw: string | undefined): ParsedInt {
  if (raw === undefined || raw === null) return { ok: false, reason: 'No value was entered. Type an integer or pick RANDOM.' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, reason: 'The input is empty. Type an integer before running the operation.' };
  if (!/^-?\d+$/.test(trimmed)) {
    return { ok: false, reason: `"${trimmed}" is not an integer. Use digits only (optional leading "-").` };
  }
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value)) {
    return { ok: false, reason: `"${trimmed}" is not a safe integer. Keep values within ±${MAX_INPUT_VALUE}.` };
  }
  if (Math.abs(value) > MAX_INPUT_VALUE) {
    return { ok: false, reason: `${value} is too large. Keep values within ±${MAX_INPUT_VALUE} so the stage stays legible.` };
  }
  return { ok: true, value };
}

export function randomValue(): number {
  return Math.floor(Math.random() * 89) + 10;
}

export function makeFrame(
  id: string,
  title: string,
  narration: string,
  pseudocode: string,
  complexity: string,
  nodes: SceneNode[],
  edges?: SceneEdge[],
  options: Partial<StepFrame> = {},
): StepFrame {
  return {
    id,
    title,
    narration,
    pseudocode,
    complexity,
    nodes,
    edges: edges ?? [],
    ...options,
  };
}

export function heldFrame(
  id: string,
  title: string,
  narration: string,
  pseudocode: string,
  nodes: SceneNode[],
  edges: SceneEdge[] = [],
  extra: Partial<StepFrame> = {},
): StepFrame {
  return makeFrame(id, title, `${narration} The structure is unchanged.`, pseudocode, 'O(1)', nodes, edges, extra);
}

export function nodeId(index: number): string {
  return `item-${index}`;
}

export function treeScene(
  root?: TreeNode,
  options: { avl?: boolean; activeId?: string | number; visitedIds?: number[]; pathIds?: number[] } = {},
): [SceneNode[], SceneEdge[]] {
  const points: Array<{ node: TreeNode; depth: number; parent?: TreeNode }> = [];
  const walk = (node?: TreeNode, depth = 0, parent?: TreeNode) => {
    if (!node) return;
    walk(node.left, depth + 1, node);
    points.push({ node, depth, parent });
    walk(node.right, depth + 1, node);
  };
  walk(root);
  const nodes: SceneNode[] = points.map(({ node, depth }, index) => ({
    id: `node-${node.id}`,
    label: String(node.value),
    detail: options.avl ? `bf ${getBalance(node)}` : undefined,
    position: {
      x: (index - (points.length - 1) / 2) * 2.65,
      y: -depth * 2.35,
      z: 0,
    },
    shape: 'sphere' as const,
    active: node.id === options.activeId,
    visited: options.visitedIds?.includes(node.id),
    path: options.pathIds?.includes(node.id),
  }));
  const edges: SceneEdge[] = points.flatMap(({ node, parent }) =>
    parent ? [{ id: `edge-${parent.id}-${node.id}`, from: `node-${parent.id}`, to: `node-${node.id}` }] : [],
  );
  return [nodes, edges];
}

export function isMinHeap(values: number[]): boolean {
  for (let index = 1; index < values.length; index += 1) {
    if (values[Math.floor((index - 1) / 2)] > values[index]) return false;
  }
  return true;
}

export function isBstOrdered(root?: TreeNode): boolean {
  let prev = -Number.MAX_SAFE_INTEGER;
  let ordered = true;
  const walk = (node?: TreeNode) => {
    if (!node || !ordered) return;
    walk(node.left);
    if (node.value <= prev) ordered = false;
    prev = node.value;
    walk(node.right);
  };
  walk(root);
  return ordered;
}

export function avlAudit(root?: TreeNode): { ok: boolean; worst: number; violations: number[] } {
  let worst = 0;
  const violations: number[] = [];
  const walk = (node?: TreeNode) => {
    if (!node) return;
    const balance = getBalance(node);
    if (Math.abs(balance) > worst) worst = Math.abs(balance);
    if (Math.abs(balance) > 1) violations.push(node.value);
    walk(node.left);
    walk(node.right);
  };
  walk(root);
  return { ok: violations.length === 0, worst, violations };
}

export function cloneTree(node?: TreeNode): TreeNode | undefined {
  if (!node) return undefined;
  return {
    id: node.id,
    value: node.value,
    left: cloneTree(node.left),
    right: cloneTree(node.right),
    height: node.height,
  };
}

export function minValueNode(node?: TreeNode): TreeNode {
  let current = node;
  while (current?.left) current = current.left;
  if (!current) throw new Error('Missing successor');
  return current;
}

export function nodeHeight(node?: TreeNode): number {
  return node ? 1 + Math.max(nodeHeight(node.left), nodeHeight(node.right)) : 0;
}

export function getBalance(node?: TreeNode): number {
  return node ? nodeHeight(node.left) - nodeHeight(node.right) : 0;
}
