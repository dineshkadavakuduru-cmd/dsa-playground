import type { CameraPreset, OperationResult, SceneEdge, SceneNode, StepFrame, Visualizer } from "./types";
import {
  avlAudit,
  cloneTree,
  getBalance,
  heldFrame,
  makeFrame,
  minValueNode,
  nodeHeight,
  parseStrictInt,
  randomValue,
  treeScene,
  type TreeModel,
  type TreeNode,
} from "./shared";
import { MANIFEST } from "./manifest";

const { label, short, description, complexity, operations } = MANIFEST["avl-rotations"];

export const MAX_AVL_DEMO_NODES = 15;

// Balance factor convention (identical to the AVL lab and every lesson):
// bf = height(left) - height(right), with empty height 0 and leaf height 1.
// Every node carries its balance factor detail in every frame.

type RotateCtx = {
  liveRoot?: TreeNode;
  frames: StepFrame[];
  sequence: number;
  cases: number;
  opKey: string;
  nextId: number;
};

function countNodes(node?: TreeNode): number {
  if (!node) return 0;
  return 1 + countNodes(node.left) + countNodes(node.right);
}

function rotateLeft(node: TreeNode): TreeNode {
  const pivot = node.right;
  if (!pivot) return node;
  node.right = pivot.left;
  pivot.left = node;
  node.height = nodeHeight(node);
  pivot.height = nodeHeight(pivot);
  return pivot;
}

function rotateRight(node: TreeNode): TreeNode {
  const pivot = node.left;
  if (!pivot) return node;
  node.left = pivot.right;
  pivot.right = node;
  node.height = nodeHeight(node);
  pivot.height = nodeHeight(pivot);
  return pivot;
}

function quietInsert(node: TreeNode | undefined, value: number, nextId: { current: number }): TreeNode {
  if (!node) {
    const created: TreeNode = { id: nextId.current, value, height: 1 };
    nextId.current += 1;
    return created;
  }
  if (value < node.value) node.left = quietInsert(node.left, value, nextId);
  else if (value > node.value) node.right = quietInsert(node.right, value, nextId);
  else return node;
  node.height = nodeHeight(node);
  const balance = getBalance(node);
  if (balance > 1) {
    if (getBalance(node.left) < 0) node.left = rotateLeft(node.left as TreeNode);
    return rotateRight(node);
  }
  if (balance < -1) {
    if (getBalance(node.right) > 0) node.right = rotateRight(node.right as TreeNode);
    return rotateLeft(node);
  }
  return node;
}

function initialTree(): TreeModel {
  const nextId = { current: 1 };
  let root: TreeNode | undefined;
  for (const value of [10, 5, 15, 3, 7, 12, 18]) {
    root = quietInsert(root, value, nextId);
  }
  return { root, nextId: nextId.current };
}

function stylePathEdges(edges: SceneEdge[], pathIds: number[]): SceneEdge[] {
  const path = new Set(pathIds.map((id) => `node-${id}`));
  return edges.map((edge) =>
    path.has(edge.from) && path.has(edge.to) ? { ...edge, path: true } : edge,
  );
}

function emitFrame(
  ctx: RotateCtx,
  title: string,
  narration: string,
  pseudocode: string,
  options: {
    activeId?: number;
    pathIds?: number[];
    pulseId?: number;
    arcIds?: number[];
    camera?: CameraPreset;
    newEdgeIds?: Set<string>;
  } = {},
) {
  ctx.sequence += 1;
  const pathIds = options.pathIds ?? [];
  const [nodes, edges] = treeScene(ctx.liveRoot, {
    avl: true,
    activeId: options.activeId,
    pathIds,
  });
  const pulse = options.pulseId;
  const arc = new Set((options.arcIds ?? []).map((id) => `node-${id}`));
  const styledNodes: SceneNode[] = nodes.map((node) => {
    if (pulse !== undefined && node.id === `node-${pulse}`) return { ...node, motion: "pulse" as const };
    if (arc.has(node.id)) return { ...node, motion: "arc" as const };
    return node;
  });
  const styledEdges = stylePathEdges(edges, pathIds).map((edge) =>
    options.newEdgeIds?.has(edge.id) ? { ...edge, arc: true, path: true } : edge,
  );
  ctx.frames.push(
    makeFrame(
      `avl-rot-${ctx.opKey}-${ctx.sequence}`,
      title,
      narration,
      pseudocode,
      "O(log n) · balance factor = height(left) − height(right)",
      styledNodes,
      styledEdges,
      {
        camera: options.camera,
        counts: { rotations: ctx.cases, height: nodeHeight(ctx.liveRoot) },
      },
    ),
  );
}

function applyRotation(
  ctx: RotateCtx,
  direction: "left" | "right",
  node: TreeNode,
  attach: (replacement: TreeNode) => void,
  pathIds: number[],
  caseName: string,
  stepNote: string,
) {
  const [beforeNodes, beforeEdges] = treeScene(ctx.liveRoot, { avl: true });
  const beforePosition = new Map(beforeNodes.map((item) => [item.id, item.position]));
  const beforeEdgeIds = new Set(beforeEdges.map((edge) => edge.id));
  const pivot = direction === "left" ? node.right : node.left;
  const pivotValue = pivot?.value;
  const nextRoot = direction === "left" ? rotateLeft(node) : rotateRight(node);
  attach(nextRoot);
  const [afterNodes, afterEdges] = treeScene(ctx.liveRoot, { avl: true });
  const arcIds = afterNodes
    .filter((item) => {
      const previous = beforePosition.get(item.id);
      if (!previous) return true;
      return Math.abs(previous.x - item.position.x) > 0.01 || Math.abs(previous.y - item.position.y) > 0.01;
    })
    .map((item) => Number(item.id.replace("node-", "")));
  const newEdgeIds = new Set(
    afterEdges.filter((edge) => !beforeEdgeIds.has(edge.id)).map((edge) => edge.id),
  );
  const camera: CameraPreset = direction === "left" ? "rotate-left" : "rotate-right";
  const verb = direction === "left" ? "left" : "right";
  emitFrame(
    ctx,
    `Rotation / ${verb} (${caseName})`,
    `${stepNote} Rotate ${verb} around ${node.value} with pivot ${pivotValue}: ${pivotValue} becomes the subtree root and ${node.value} becomes its ${direction === "left" ? "left" : "right"} child. Re-parented links are drawn as arcs.`,
    direction === "left" ? "pivot <- node.right; node.right <- pivot.left; pivot.left <- node" : "pivot <- node.left; node.left <- pivot.right; pivot.right <- node",
    {
      activeId: nextRoot.id,
      pathIds,
      arcIds,
      camera,
      newEdgeIds,
    },
  );
}

function executeInsert(ctx: RotateCtx, value: number) {
  let duplicate = false;
  const insert = (attach: (replacement: TreeNode | undefined) => void, node: TreeNode | undefined, pathIds: number[]) => {
    if (!node) {
      const created: TreeNode = { id: ctx.nextId, value, height: 1 };
      ctx.nextId += 1;
      attach(created);
      return;
    }
    const path = [...pathIds, node.id];
    emitFrame(
      ctx,
      "Insert / compare",
      `${value} is compared with ${node.value}${value === node.value ? "" : `; descend ${value < node.value ? "left" : "right"}.`} The path stays highlighted in cyan.`,
      value < node.value ? "node <- node.left" : value > node.value ? "node <- node.right" : "return (duplicate rejected)",
      { activeId: node.id, pathIds: path },
    );
    if (value === node.value) {
      duplicate = true;
      emitFrame(
        ctx,
        "Insert / duplicate",
        `${value} already exists; duplicates are rejected and no rotation is needed. The tree is unchanged.`,
        "return root (unchanged)",
        { activeId: node.id, pathIds: path },
      );
      return;
    }
    if (value < node.value) {
      insert((replacement) => { node.left = replacement; }, node.left, path);
    } else {
      insert((replacement) => { node.right = replacement; }, node.right, path);
    }
    if (duplicate) return;
    node.height = nodeHeight(node);
    const balance = getBalance(node);
    emitFrame(
      ctx,
      "Insert / measure",
      `Back at node ${node.value}: balance factor = left height ${nodeHeight(node.left)} − right height ${nodeHeight(node.right)} = ${balance}.`,
      "node.height <- 1 + max(height(left), height(right)); bf <- height(left) - height(right)",
      { activeId: node.id, pathIds: path },
    );
    if (balance > 1 || balance < -1) {
      emitFrame(
        ctx,
        "Insert / unbalanced",
        `Node ${node.value} has |bf| = ${Math.abs(balance)} > 1. Its subtree needs a rotation case; the pulsing node is the unbalanced root.`,
        "if |bf| > 1: classify LL / LR / RR / RL",
        { activeId: node.id, pathIds: path, pulseId: node.id },
      );
      ctx.cases += 1;
      if (balance > 1 && getBalance(node.left) >= 0) {
        applyRotation(ctx, "right", node, attach, path, "LL", "Left-left heavy: one right rotation restores balance.");
      } else if (balance > 1) {
        const leftChild = node.left as TreeNode;
        const insertNote = "Left-right heavy: rotate the left child left first.";
        applyRotation(ctx, "left", leftChild, (replacement) => { node.left = replacement; }, path, "LR", insertNote);
        applyRotation(ctx, "right", node, attach, path, "LR", "Then rotate the unbalanced node right.");
      } else if (getBalance(node.right) <= 0) {
        applyRotation(ctx, "left", node, attach, path, "RR", "Right-right heavy: one left rotation restores balance.");
      } else {
        const rightChild = node.right as TreeNode;
        const insertNote = "Right-left heavy: rotate the right child right first.";
        applyRotation(ctx, "right", rightChild, (replacement) => { node.right = replacement; }, path, "RL", insertNote);
        applyRotation(ctx, "left", node, attach, path, "RL", "Then rotate the unbalanced node left.");
      }
    }
  };
  emitFrame(
    ctx,
    "Insert / begin",
    `Insert ${value}. Descend like a BST, then check balance factors on the way back up. Duplicates are rejected.`,
    "node <- root",
    { activeId: ctx.liveRoot?.id, pathIds: ctx.liveRoot ? [ctx.liveRoot.id] : [] },
  );
  insert((replacement) => { ctx.liveRoot = replacement; }, ctx.liveRoot, []);
  if (duplicate) return;
  const audit = avlAudit(ctx.liveRoot);
  emitFrame(
    ctx,
    "Insert / settled",
    audit.ok
      ? `${value} inserted. Every node satisfies |bf| ≤ 1 (worst ${audit.worst}); height is ${nodeHeight(ctx.liveRoot)}. Insertion needed ${ctx.cases} rotation case${ctx.cases === 1 ? "" : "s"} (at most one).`
      : `Insertion finished, but imbalance remains at [${audit.violations.join(", ")}].`,
    "verify |bf| <= 1 everywhere",
    { activeId: ctx.liveRoot?.id, pathIds: ctx.liveRoot ? [ctx.liveRoot.id] : [] },
  );
}

function executeDelete(ctx: RotateCtx, value: number) {
  let found = false;
  let absentEmitted = false;
  const del = (
    attach: (replacement: TreeNode | undefined) => void,
    node: TreeNode | undefined,
    target: number,
    pathIds: number[],
  ) => {
    if (!node) {
      if (!found && !absentEmitted) {
        absentEmitted = true;
        emitFrame(
          ctx,
          "Delete / absent",
          `${target} is not in the tree; no links change and no rotation occurs.`,
          "return root (unchanged)",
          { pathIds },
        );
      }
      attach(undefined);
      return;
    }
    const path = [...pathIds, node.id];
    if (target < node.value) {
      emitFrame(
        ctx,
        "Delete / compare",
        `${target} is compared with ${node.value} (bf ${getBalance(node)}); descend left.`,
        "node <- node.left",
        { activeId: node.id, pathIds: path },
      );
      del((replacement) => { node.left = replacement; }, node.left, target, path);
    } else if (target > node.value) {
      emitFrame(
        ctx,
        "Delete / compare",
        `${target} is compared with ${node.value} (bf ${getBalance(node)}); descend right.`,
        "node <- node.right",
        { activeId: node.id, pathIds: path },
      );
      del((replacement) => { node.right = replacement; }, node.right, target, path);
    } else {
      found = true;
      const childCount = (node.left ? 1 : 0) + (node.right ? 1 : 0);
      emitFrame(
        ctx,
        "Delete / case",
        `Node ${target} has ${childCount === 0 ? "no children: remove its link" : childCount === 1 ? "one child: splice the child into place" : "two children: copy the in-order successor, then delete the successor"}.`,
        "classify deletion case",
        { activeId: node.id, pathIds: path },
      );
      if (!node.left) {
        attach(node.right);
        return;
      }
      if (!node.right) {
        attach(node.left);
        return;
      }
      const successor = minValueNode(node.right);
      emitFrame(
        ctx,
        "Delete / successor",
        `${target} has two children; its in-order successor is ${successor.value}. Copy the successor value into this node, then delete the successor from the right subtree.`,
        "node.value <- successor.value",
        { activeId: node.id, pathIds: [...path, successor.id] },
      );
      node.value = successor.value;
      del((replacement) => { node.right = replacement; }, node.right, successor.value, path);
    }
    node.height = nodeHeight(node);
    const balance = getBalance(node);
    emitFrame(
      ctx,
      "Delete / measure",
      `On the way back at node ${node.value}: balance factor = ${nodeHeight(node.left)} − ${nodeHeight(node.right)} = ${balance}.`,
      "update height; bf <- height(left) - height(right)",
      { activeId: node.id, pathIds: path },
    );
    if (balance > 1 || balance < -1) {
      emitFrame(
        ctx,
        "Delete / unbalanced",
        `Node ${node.value} now has |bf| = ${Math.abs(balance)} > 1. Deletion can trigger a rotation at this node and still leave an ancestor unbalanced, so rotations can cascade up the path.`,
        "if |bf| > 1: rotate; continue up the path",
        { activeId: node.id, pathIds: path, pulseId: node.id },
      );
      ctx.cases += 1;
      if (balance > 1 && getBalance(node.left) >= 0) {
        applyRotation(ctx, "right", node, attach, path, "LL", "Left-left heavy: one right rotation restores balance here.");
      } else if (balance > 1) {
        const leftChild = node.left as TreeNode;
        applyRotation(ctx, "left", leftChild, (replacement) => { node.left = replacement; }, path, "LR", "Left-right heavy: rotate the left child left first.");
        applyRotation(ctx, "right", node, attach, path, "LR", "Then rotate the unbalanced node right.");
      } else if (getBalance(node.right) <= 0) {
        applyRotation(ctx, "left", node, attach, path, "RR", "Right-right heavy: one left rotation restores balance here.");
      } else {
        const rightChild = node.right as TreeNode;
        applyRotation(ctx, "right", rightChild, (replacement) => { node.right = replacement; }, path, "RL", "Right-left heavy: rotate the right child right first.");
        applyRotation(ctx, "left", node, attach, path, "RL", "Then rotate the unbalanced node left.");
      }
    }
  };
  emitFrame(
    ctx,
    "Delete / locate",
    `Find ${value}, then rebalance every ancestor while unwinding. Unlike insertion, one delete can cause rotations at more than one level.`,
    "node <- root",
    { activeId: ctx.liveRoot?.id, pathIds: ctx.liveRoot ? [ctx.liveRoot.id] : [] },
  );
  del((replacement) => { ctx.liveRoot = replacement; }, ctx.liveRoot, value, []);
  const audit = avlAudit(ctx.liveRoot);
  emitFrame(
    ctx,
    found ? "Delete / settled" : "Delete / settled",
    found
      ? audit.ok
        ? `${value} removed. Every node satisfies |bf| ≤ 1 (worst ${audit.worst}); height is ${nodeHeight(ctx.liveRoot)}. Delete used ${ctx.cases} rotation case${ctx.cases === 1 ? "" : "s"}.`
        : `${value} removed, but imbalance remains at [${audit.violations.join(", ")}].`
      : `${value} was not present; the tree is unchanged and every |bf| ≤ 1.`,
    "verify |bf| <= 1 everywhere",
    { activeId: ctx.liveRoot?.id, pathIds: ctx.liveRoot ? [ctx.liveRoot.id] : [] },
  );
}

function canonicalCase(kind: string): { root: TreeNode; nextId: number } {
  let root: TreeNode;
  if (kind === "case-ll") {
    root = { id: 1, value: 30, height: 1, left: { id: 2, value: 20, height: 1, left: { id: 3, value: 10, height: 1 } } };
  } else if (kind === "case-lr") {
    root = { id: 1, value: 30, height: 1, left: { id: 2, value: 10, height: 1, right: { id: 3, value: 20, height: 1 } } };
  } else if (kind === "case-rr") {
    root = { id: 1, value: 10, height: 1, right: { id: 2, value: 20, height: 1, right: { id: 3, value: 30, height: 1 } } };
  } else {
    root = { id: 1, value: 10, height: 1, right: { id: 2, value: 30, height: 1, left: { id: 3, value: 20, height: 1 } } };
  }
  return { root, nextId: 4 };
}

function executeCasePreset(kind: string): OperationResult {
  const built = canonicalCase(kind);
  const ctx: RotateCtx = {
    liveRoot: built.root,
    frames: [],
    sequence: 0,
    cases: 0,
    opKey: kind,
    nextId: built.nextId,
  };
  const names: Record<string, string> = { "case-ll": "LL", "case-lr": "LR", "case-rr": "RR", "case-rl": "RL" };
  const caseName = names[kind];
  const root = built.root;
  emitFrame(
    ctx,
    `${caseName} case / before`,
    `Canonical ${caseName} case: root ${root.value} has balance factor ${getBalance(root)} (left height ${nodeHeight(root.left)} − right height ${nodeHeight(root.right)}). The pulsing node is unbalanced.`,
    "classify by bf and heavy child's bf",
    { activeId: root.id, pathIds: [root.id], pulseId: root.id },
  );
  ctx.cases = 1;
  if (kind === "case-ll") {
    applyRotation(ctx, "right", root, (replacement) => { ctx.liveRoot = replacement; }, [root.id], "LL", "Left-left heavy: one right rotation.");
  } else if (kind === "case-rr") {
    applyRotation(ctx, "left", root, (replacement) => { ctx.liveRoot = replacement; }, [root.id], "RR", "Right-right heavy: one left rotation.");
  } else if (kind === "case-lr") {
    const leftChild = root.left as TreeNode;
    applyRotation(ctx, "left", leftChild, (replacement) => { root.left = replacement; }, [root.id, leftChild.id], "LR", "Left-right heavy: rotate the left child left first.");
    applyRotation(ctx, "right", root, (replacement) => { ctx.liveRoot = replacement; }, [root.id], "LR", "Then rotate the unbalanced root right.");
  } else {
    const rightChild = root.right as TreeNode;
    applyRotation(ctx, "right", rightChild, (replacement) => { root.right = replacement; }, [root.id, rightChild.id], "RL", "Right-left heavy: rotate the right child right first.");
    applyRotation(ctx, "left", root, (replacement) => { ctx.liveRoot = replacement; }, [root.id], "RL", "Then rotate the unbalanced root left.");
  }
  const audit = avlAudit(ctx.liveRoot);
  emitFrame(
    ctx,
    `${caseName} case / settled`,
    `After the ${caseName} rotation case, root ${ctx.liveRoot?.value} has balance factor ${ctx.liveRoot ? getBalance(ctx.liveRoot) : 0}; every |bf| ≤ 1 (worst ${audit.worst}).`,
    "verify |bf| <= 1 everywhere",
    { activeId: ctx.liveRoot?.id, pathIds: ctx.liveRoot ? [ctx.liveRoot.id] : [] },
  );
  return { model: { root: ctx.liveRoot, nextId: built.nextId }, frames: ctx.frames };
}

function makeRun(model: TreeModel, operation: string, rawInput?: string, randomize = false): OperationResult {
  if (operation.startsWith("case-")) return executeCasePreset(operation);
  const parsed = randomize ? { ok: true as const, value: randomValue() } : parseStrictInt(rawInput);
  if (!parsed.ok) {
    const [nodes, edges] = treeScene(model.root, { avl: true });
    return {
      model,
      frames: [
        heldFrame(
          `avl-rot-${operation}-invalid`,
          "AVL rotations / held",
          `Invalid input. ${parsed.reason}`,
          "require integer in ±100000",
          nodes,
          edges,
        ),
      ],
    };
  }
  if (operation === "insert" && countNodes(model.root) >= MAX_AVL_DEMO_NODES) {
    const [nodes, edges] = treeScene(model.root, { avl: true });
    return {
      model,
      frames: [
        heldFrame(
          "avl-rot-cap",
          "AVL rotations / held",
          `This stage shows at most ${MAX_AVL_DEMO_NODES} nodes; the tree already has ${MAX_AVL_DEMO_NODES}, so the insert was not applied.`,
          `if nodes = ${MAX_AVL_DEMO_NODES}: hold`,
          nodes,
          edges,
        ),
      ],
    };
  }
  const ctx: RotateCtx = {
    liveRoot: cloneTree(model.root),
    frames: [],
    sequence: 0,
    cases: 0,
    opKey: operation,
    nextId: model.nextId,
  };
  if (operation === "delete") executeDelete(ctx, parsed.value);
  else executeInsert(ctx, parsed.value);
  return { model: { root: ctx.liveRoot, nextId: ctx.nextId }, frames: ctx.frames };
}

export const avlRotationsVisualizer: Visualizer<TreeModel> = {
  id: "avl-rotations",
  label,
  short,
  description,
  complexity,
  initialModel() {
    return initialTree();
  },
  initialFrames(model): StepFrame[] {
    return [
      makeFrame(
        "avl-rot-overview",
        "AVL rotations / ready",
        "Balance factor = height(left) − height(right); every node here satisfies |bf| ≤ 1. Operations track the return path, pulse an unbalanced node, and arc re-parented links during rotations.",
        "balance = height(left) - height(right)",
        "O(log n) height",
        ...treeScene(model.root, { avl: true }),
      ),
    ];
  },
  operations,
  run(model, operation, input, randomize = false): OperationResult {
    return makeRun(model, operation, input, randomize);
  },
};
