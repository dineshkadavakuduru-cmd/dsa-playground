import type { OperationResult, SceneEdge, SceneNode, StepFrame, Visualizer } from "./types";
import {
  makeFrame,
  treeScene,
  type TreeModel,
  type TreeNode,
} from "./shared";
import { MANIFEST } from "./manifest";

const { label, short, description, complexity, operations } = MANIFEST["tree-traversal"];

// Fixed teaching fixture: a 9-node binary search tree, height 3 in edges
// (4 levels; root depth 0, leaf depth up to 3). Recursion is simulated with an
// explicit call stack so the live stack panel matches the frames exactly;
// level order uses a FIFO queue.

function insertNode(root: TreeNode | undefined, value: number, nextId: number): [TreeNode, number] {
  if (!root) return [{ id: nextId, value }, nextId + 1];
  if (value < root.value) {
    const [child, id] = insertNode(root.left, value, nextId);
    root.left = child;
    return [root, id];
  }
  const [child, id] = insertNode(root.right, value, nextId);
  root.right = child;
  return [root, id];
}

function fixtureModel(): TreeModel {
  let root: TreeNode | undefined;
  let nextId = 1;
  for (const value of [8, 3, 10, 1, 6, 14, 4, 7, 13]) {
    [root, nextId] = insertNode(root, value, nextId);
  }
  return { root, nextId };
}

function markPathEdges(edges: SceneEdge[], pathIds: number[]): SceneEdge[] {
  const path = new Set(pathIds.map((id) => `node-${id}`));
  return edges.map((edge) =>
    path.has(edge.from) && path.has(edge.to) ? { ...edge, path: true } : edge,
  );
}

function withDetails(
  root: TreeNode | undefined,
  options: {
    activeId?: number;
    visitedIds?: number[];
    pathIds?: number[];
    arcIds?: number[];
    pulseId?: number;
  },
): [SceneNode[], SceneEdge[]] {
  const [nodes, edges] = treeScene(root, {
    activeId: options.activeId,
    visitedIds: options.visitedIds,
    pathIds: options.pathIds,
  });
  const arc = new Set((options.arcIds ?? []).map((id) => `node-${id}`));
  const styledNodes = nodes.map((node) => {
    if (node.id === `node-${options.pulseId}`) return { ...node, motion: "pulse" as const };
    if (arc.has(node.id)) return { ...node, motion: "arc" as const };
    return node;
  });
  return [styledNodes, markPathEdges(edges, options.pathIds ?? [])];
}

function orderLine(order: string): string {
  if (order === "preorder") return "visit(node); traverse(node.left); traverse(node.right)";
  if (order === "inorder") return "traverse(node.left); visit(node); traverse(node.right)";
  return "traverse(node.left); traverse(node.right); visit(node)";
}

function traceDfs(root: TreeNode | undefined, order: string): StepFrame[] {
  const frames: StepFrame[] = [];
  const stack: TreeNode[] = [];
  const output: number[] = [];
  const outputIds: number[] = [];
  let sequence = 0;
  const complexityLabel = "O(n) time · O(h) call-stack space";

  const emit = (title: string, narration: string, pseudocode: string, activeId?: number) => {
    sequence += 1;
    const pathIds = stack.map((node) => node.id);
    frames.push(
      makeFrame(
        `traversal-${order}-${sequence}`,
        title,
        narration,
        pseudocode,
        complexityLabel,
        ...withDetails(root, { activeId, visitedIds: [...outputIds], pathIds }),
        {
          panels: [
            {
              label: "Call stack",
              values: stack.map((node) => String(node.value)),
              activeIndices: stack.length ? [stack.length - 1] : [],
            },
            { label: "Output", values: output.map(String) },
          ],
          counts: { visited: output.length, stack: stack.length },
        },
      ),
    );
  };

  emit(
    "Traversal / begin",
    `${order[0].toUpperCase()}${order.slice(1)} starts at the root with an empty call stack and empty output. Every node is emitted exactly once.`,
    orderLine(order),
  );

  const visit = (node: TreeNode) => {
    output.push(node.value);
    outputIds.push(node.id);
    emit(
      "Traversal / emit",
      `${node.value} is emitted to the output (${output.length} of 9). Output so far: [${output.join(", ")}].`,
      "visit(node)",
      node.id,
    );
  };

  const walk = (node?: TreeNode) => {
    if (!node) return;
    stack.push(node);
    emit(
      "Traversal / enter",
      `Recursive call enters ${node.value}; it is pushed onto the call stack (stack depth ${stack.length}).`,
      "push(node) onto call stack",
      node.id,
    );
    if (order === "preorder") visit(node);
    walk(node.left);
    if (order === "inorder") visit(node);
    walk(node.right);
    if (order === "postorder") visit(node);
    stack.pop();
    const parent = stack[stack.length - 1];
    emit(
      "Traversal / return",
      `Call for ${node.value} returns and pops off the stack${parent ? `; control resumes at ${parent.value}` : "; the stack is empty"}.`,
      "pop() from call stack",
      parent?.id,
    );
  };

  walk(root);
  emit(
    "Traversal / complete",
    `${order[0].toUpperCase()}${order.slice(1)} output: [${output.join(", ")}]. Every one of the 9 nodes was emitted once in Θ(n) time; the call stack peaked at 4 frames (height 3 in edges plus the root).`,
    `return output [${output.join(", ")}]`,
  );
  return frames;
}

function traceLevelOrder(root: TreeNode | undefined): StepFrame[] {
  const frames: StepFrame[] = [];
  const queue: TreeNode[] = [];
  const output: number[] = [];
  const outputIds: number[] = [];
  let sequence = 0;
  const complexityLabel = "O(n) time · O(w) queue space (worst O(n))";

  const emit = (
    title: string,
    narration: string,
    pseudocode: string,
    activeId?: number,
    pathIds: number[] = [],
  ) => {
    sequence += 1;
    frames.push(
      makeFrame(
        `traversal-level-order-${sequence}`,
        title,
        narration,
        pseudocode,
        complexityLabel,
        ...withDetails(root, { activeId, visitedIds: [...outputIds], pathIds }),
        {
          panels: [
            { label: "Queue (front left)", values: queue.map((node) => String(node.value)), activeIndices: queue.length ? [0] : [] },
            { label: "Output", values: output.map(String) },
          ],
          counts: { visited: output.length, queue: queue.length },
        },
      ),
    );
  };

  emit(
    "Level order / begin",
    "Level order is breadth-first: it uses a FIFO queue, not a call stack. Queue starts empty.",
    "queue <- empty",
  );
  if (root) {
    queue.push(root);
    emit(
      "Level order / enqueue root",
      `Enqueue the root ${root.value} so the queue holds [${queue.map((n) => n.value).join(", ")}].`,
      "enqueue(root)",
      root.id,
      [root.id],
    );
  }
  let maxQueue = queue.length;
  while (queue.length > 0) {
    const node = queue.shift() as TreeNode;
    emit(
      "Level order / dequeue",
      `${node.value} leaves the front of the queue. The queue now holds ${queue.length === 0 ? "no nodes" : `[${queue.map((n) => n.value).join(", ")}]`}.`,
      "node <- dequeue()",
      node.id,
    );
    output.push(node.value);
    outputIds.push(node.id);
    emit(
      "Level order / emit",
      `${node.value} is emitted (${output.length} of 9). Output so far: [${output.join(", ")}].`,
      "visit(node)",
      node.id,
    );
    for (const child of [node.left, node.right]) {
      if (!child) continue;
      queue.push(child);
      maxQueue = Math.max(maxQueue, queue.length);
      emit(
        "Level order / enqueue child",
        `${child.value} is enqueued at the rear${child === node.left ? " (left child)" : " (right child)"}. Queue: [${queue.map((n) => n.value).join(", ")}].`,
        "enqueue(node.left); enqueue(node.right)",
        child.id,
        [node.id, child.id],
      );
    }
  }
  emit(
    "Level order / complete",
    `Level-order output: [${output.join(", ")}]. Each node was enqueued and dequeued once in Θ(n) time; the queue peaked at ${Math.max(1, maxQueue)} nodes, which is O(w) for the widest level w.`,
    `return output [${output.join(", ")}]`,
  );
  return frames;
}

export const treeTraversalVisualizer: Visualizer<TreeModel> = {
  id: "tree-traversal",
  label,
  short,
  description,
  complexity,
  initialModel() {
    return fixtureModel();
  },
  initialFrames(model): StepFrame[] {
    return [
      makeFrame(
        "traversal-overview",
        "Traversal / ready",
        "This 9-node tree supports preorder, inorder, and postorder with a live call stack, plus level order with a live FIFO queue.",
        "choose a traversal operation",
        "O(n) time",
        ...treeScene(model.root),
        {
          panels: [
            { label: "Call stack", values: [] },
            { label: "Output", values: [] },
          ],
        },
      ),
    ];
  },
  operations,
  run(model, operation): OperationResult {
    const root = model.root;
    if (operation === "level-order") {
      return { model, frames: traceLevelOrder(root) };
    }
    const order = operation === "preorder" || operation === "postorder" ? operation : "inorder";
    return { model, frames: traceDfs(root, order) };
  },
};
