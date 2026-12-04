import type { CameraPreset, OperationDefinition, OperationResult, StepFrame, Visualizer } from "./types";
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
  type ParsedInt,
  type TreeModel,
  type TreeNode,
} from "./shared";

function executeAvl(model: TreeModel, operation: string, rawInput?: string, randomize = false): OperationResult {
  if (operation === 'rotate-left' || operation === 'rotate-right') return rotateAvlModel(model, operation);
  const parsed: ParsedInt = randomize ? { ok: true, value: randomValue() } : parseStrictInt(rawInput);
  if (!parsed.ok) {
    const [nodes, edges] = treeScene(model.root, { avl: true });
    return { model, frames: [heldFrame(`avl-${operation}-invalid`, 'AVL / held', `Invalid input. ${parsed.reason}`, 'require integer in ±100000', nodes, edges)] };
  }
  if (operation === 'insert') return insertAvlModel(model, parsed.value);
  if (operation === 'search') return searchAvlModel(model, parsed.value);
  return deleteAvlModel(model, parsed.value);
}

export function insertAvlModel(model: TreeModel, value: number): OperationResult {
  const frames: StepFrame[] = [];
  let sequence = 0;
  let liveRoot = cloneTree(model.root);
  let nextId = model.nextId;
  let attachedId: number | undefined;
  let duplicate = false;
  const rotations: Array<{ kind: string; at: number; caseName: string; camera: CameraPreset }> = [];
  const snapshot = (title: string, narration: string, pseudocode: string, activeId?: number, camera?: CameraPreset) => {
    sequence += 1;
    frames.push(makeFrame(`avl-insert-${sequence}`, title, narration, pseudocode, 'O(log n)', ...treeScene(liveRoot, { avl: true, activeId }), { camera }));
  };
  snapshot('AVL / begin', `Insert ${value}, then check balance factors on the return path. Duplicates are rejected.`, 'node <- root');
  const insert = (node?: TreeNode): TreeNode => {
    if (!node) {
      const created: TreeNode = { id: nextId, value, height: 1 };
      nextId += 1;
      attachedId = created.id;
      return created;
    }
    snapshot('AVL / compare', `${value} is compared with ${node.value}.`, value < node.value ? 'go left' : 'go right', node.id);
    if (value < node.value) node.left = insert(node.left);
    else if (value > node.value) node.right = insert(node.right);
    else {
      duplicate = true;
      snapshot('AVL / duplicate', `${value} already exists; no rotation is needed and nothing changes.`, 'return root (no change)', node.id);
      return node;
    }
    if (duplicate) return node; // subtree reported a duplicate: heights below are untouched, unwind without new frames
    node.height = nodeHeight(node);
    const balance = getBalance(node);
    snapshot('AVL / measure', `Node ${node.value} now has balance factor ${balance} (left height minus right height).`, 'balance <- height(left) - height(right)', node.id);
    if (balance > 1) {
      if (getBalance(node.left) >= 0) {
        snapshot('AVL / case LL', `Left-left heavy at ${node.value}: a single right rotation fixes it.`, 'case LL: rotateRight(node)', node.id);
        rotations.push({ kind: 'rotate right', at: node.value, caseName: 'LL', camera: 'rotate-right' });
        return rotateRight(node);
      }
      snapshot('AVL / case LR', `Left-right heavy at ${node.value}: rotate the left child left first, then rotate right.`, 'case LR: rotateLeft(left); rotateRight(node)', node.id);
      node.left = rotateLeft(node.left as TreeNode);
      rotations.push({ kind: 'left-right double rotation', at: node.value, caseName: 'LR', camera: 'rotate-right' });
      return rotateRight(node);
    }
    if (balance < -1) {
      if (getBalance(node.right) <= 0) {
        snapshot('AVL / case RR', `Right-right heavy at ${node.value}: a single left rotation fixes it.`, 'case RR: rotateLeft(node)', node.id);
        rotations.push({ kind: 'rotate left', at: node.value, caseName: 'RR', camera: 'rotate-left' });
        return rotateLeft(node);
      }
      snapshot('AVL / case RL', `Right-left heavy at ${node.value}: rotate the right child right first, then rotate left.`, 'case RL: rotateRight(right); rotateLeft(node)', node.id);
      node.right = rotateRight(node.right as TreeNode);
      rotations.push({ kind: 'right-left double rotation', at: node.value, caseName: 'RL', camera: 'rotate-left' });
      return rotateLeft(node);
    }
    return node;
  };
  if (!liveRoot) {
    liveRoot = insert(undefined);
    snapshot('AVL / attach', `${value} becomes the root with height 1.`, 'root <- newNode', attachedId);
  } else {
    liveRoot = insert(liveRoot);
    if (duplicate) {
      return { model, frames };
    }
    snapshot('AVL / attach', `${value} attaches as a new leaf with height 1.`, 'height(node) <- 1', attachedId);
  }
  rotations.forEach((rotation) => {
    snapshot(
      `AVL / ${rotation.kind}`,
      `A ${rotation.kind} at ${rotation.at} restores balance (${rotation.caseName} case).`,
      rotation.caseName === 'LL' || rotation.caseName === 'LR' ? 'rotateRight(node)' : 'rotateLeft(node)',
      undefined,
      rotation.camera,
    );
  });
  const audit = avlAudit(liveRoot);
  snapshot(
    'AVL / settled',
    audit.ok
      ? `Insertion complete: every balance factor satisfies |bf| ≤ 1 (worst ${audit.worst}).`
      : `Imbalance remains at [${audit.violations.join(', ')}]; the invariant is violated.`,
    'verify |balance| <= 1 everywhere',
    attachedId,
  );
  return { model: { root: liveRoot, nextId }, frames };
}

function searchAvlModel(model: TreeModel, value: number): OperationResult {
  const frames: StepFrame[] = [];
  let sequence = 0;
  const snapshot = (title: string, narration: string, pseudocode: string, activeId?: number) => {
    sequence += 1;
    frames.push(makeFrame(`avl-search-${sequence}`, title, narration, pseudocode, 'O(log n)', ...treeScene(model.root, { avl: true, activeId })));
  };
  let current = model.root;
  snapshot('AVL / begin', `Search for ${value}; balance factors are shown at every node. The tree is not modified.`, 'node <- root', current?.id);
  while (current) {
    if (value === current.value) {
      snapshot('AVL / found', `${value} is present with balance factor ${getBalance(current)}. The tree is unchanged.`, 'return node', current.id);
      return { model, frames };
    }
    const direction = value < current.value ? 'left' : 'right';
    snapshot('AVL / compare', `${value} is compared with ${current.value} (bf ${getBalance(current)}); move ${direction}.`, `node <- node.${direction}`, current.id);
    current = value < current.value ? current.left : current.right;
  }
  snapshot('AVL / absent', `${value} is not present. The tree is unchanged.`, 'return null');
  return { model, frames };
}

function deleteAvlModel(model: TreeModel, value: number): OperationResult {
  const frames: StepFrame[] = [];
  let sequence = 0;
  let liveRoot = cloneTree(model.root);
  const rotations: Array<{ kind: string; at: number; caseName: string; camera: CameraPreset }> = [];
  const snapshot = (title: string, narration: string, pseudocode: string, activeId?: number, camera?: CameraPreset) => {
    sequence += 1;
    frames.push(makeFrame(`avl-delete-${sequence}`, title, narration, pseudocode, 'O(log n)', ...treeScene(liveRoot, { avl: true, activeId }), { camera }));
  };
  snapshot('AVL / locate', `Find ${value} before removing it.`, 'node <- root');
  let current = liveRoot;
  while (current && current.value !== value) {
    snapshot('AVL / compare', `${value} is compared with ${current.value} (bf ${getBalance(current)}).`, value < current.value ? 'go left' : 'go right', current.id);
    current = value < current.value ? current.left : current.right;
  }
  if (!current) {
    snapshot('AVL / absent', `${value} is not present; the AVL is unchanged.`, 'return root (no change)');
    return { model, frames };
  }
  const childCount = (current.left ? 1 : 0) + (current.right ? 1 : 0);
  const caseName = childCount === 0 ? 'leaf' : childCount === 1 ? 'one child' : 'two children';
  snapshot('AVL / case', `Node ${value} has ${caseName} — ${caseName === 'leaf' ? 'remove the link from its parent' : caseName === 'one child' ? 'splice the child into place' : 'copy in-order successor, then delete successor'}.`, 'classify case', current.id);
  liveRoot = deleteAvlNodeWithFrames(liveRoot, value, snapshot, rotations);
  rotations.forEach((rotation) => {
    snapshot(
      `AVL / ${rotation.kind}`,
      `A ${rotation.kind} at ${rotation.at} restores balance (${rotation.caseName} case).`,
      rotation.caseName === 'LL' || rotation.caseName === 'LR' ? 'rotateRight(node)' : 'rotateLeft(node)',
      undefined,
      rotation.camera,
    );
  });
  const audit = avlAudit(liveRoot);
  snapshot(
    'AVL / settled',
    audit.ok
      ? `Deletion complete: ${value} removed and the affected path is rebalanced; every balance factor satisfies |bf| ≤ 1 (worst ${audit.worst}).`
      : `${value} is removed but imbalance remains at [${audit.violations.join(', ')}]; the invariant is violated.`,
    'verify |balance| <= 1 everywhere',
    liveRoot?.id,
  );
  return { model: { root: liveRoot, nextId: model.nextId }, frames };
}

function deleteAvlNodeWithFrames(node: TreeNode | undefined, value: number, snapshot: (title: string, narration: string, pseudocode: string, activeId?: number, camera?: CameraPreset) => void, rotations: Array<{ kind: string; at: number; caseName: string; camera: CameraPreset }>): TreeNode | undefined {
  if (!node) return undefined;
  if (value < node.value) {
    node.left = deleteAvlNodeWithFrames(node.left, value, snapshot, rotations);
  } else if (value > node.value) {
    node.right = deleteAvlNodeWithFrames(node.right, value, snapshot, rotations);
  } else {
    if (!node.left) {
      snapshot('AVL / remove leaf', `Node ${value} is a leaf; removing its link from parent.`, 'return right (which is null)', node.id);
      return node.right;
    }
    if (!node.right) {
      snapshot('AVL / splice', `Node ${value} has one child; splicing the child into place.`, 'return left', node.id);
      return node.left;
    }
    const successor = minValueNode(node.right);
    snapshot('AVL / successor', `Node ${value} has two children; copying in-order successor ${successor.value}.`, 'node.value <- successor.value', node.id);
    node.value = successor.value;
    node.right = deleteAvlNodeWithFrames(node.right, successor.value, snapshot, rotations);
  }
  node.height = nodeHeight(node);
  return rebalanceAvlWithFrames(node, snapshot, rotations);
}

function rebalanceAvlWithFrames(node: TreeNode, snapshot: (title: string, narration: string, pseudocode: string, activeId?: number, camera?: CameraPreset) => void, rotations: Array<{ kind: string; at: number; caseName: string; camera: CameraPreset }>): TreeNode {
  node.height = nodeHeight(node);
  const balance = getBalance(node);
  if (balance > 1) {
    if (getBalance(node.left) >= 0) {
      rotations.push({ kind: 'rotate right', at: node.value, caseName: 'LL', camera: 'rotate-right' });
      return rotateRight(node);
    }
    rotations.push({ kind: 'left-right double rotation', at: node.value, caseName: 'LR', camera: 'rotate-right' });
    node.left = rotateLeft(node.left as TreeNode);
    return rotateRight(node);
  }
  if (balance < -1) {
    if (getBalance(node.right) <= 0) {
      rotations.push({ kind: 'rotate left', at: node.value, caseName: 'RR', camera: 'rotate-left' });
      return rotateLeft(node);
    }
    rotations.push({ kind: 'right-left double rotation', at: node.value, caseName: 'RL', camera: 'rotate-left' });
    node.right = rotateRight(node.right as TreeNode);
    return rotateLeft(node);
  }
  return node;
}

function rotateAvlModel(model: TreeModel, operation: string): OperationResult {
  const root = cloneTree(model.root);
  if (!root) return { model, frames: [heldFrame('avl-rotate-empty', 'AVL / empty', 'There is no node to rotate.', 'if node = null: return', ...treeScene(root, { avl: true }))] };
  if (operation === 'rotate-left' && root.right) {
    const pivotValue = root.right.value;
    const next = rotateLeft(root);
    const audit = avlAudit(next);
    return {
      model: { root: next, nextId: model.nextId },
      frames: [
        makeFrame('avl-rotate-before', 'AVL / pivot', `Prepare a manual left rotation around ${root.value} with pivot ${pivotValue}.`, 'pivot <- node.right', 'O(1)', ...treeScene(root, { avl: true, activeId: root.id })),
        makeFrame(
          'avl-rotate-after',
          'AVL / rotated',
          `The right child becomes the subtree root and ${root.value} becomes its left child. This is a raw single rotation (no automatic rebalancing): worst |bf| is now ${audit.worst}${audit.ok ? ', within AVL limits' : ' — outside AVL limits, insert/delete path would rebalance further'}.`,
          'pivot.left <- node; update heights',
          'O(1)',
          ...treeScene(next, { avl: true, activeId: next.id }),
          { camera: 'rotate-left' },
        ),
      ],
    };
  }
  if (operation === 'rotate-right' && root.left) {
    const pivotValue = root.left.value;
    const next = rotateRight(root);
    const audit = avlAudit(next);
    return {
      model: { root: next, nextId: model.nextId },
      frames: [
        makeFrame('avl-rotate-before', 'AVL / pivot', `Prepare a manual right rotation around ${root.value} with pivot ${pivotValue}.`, 'pivot <- node.left', 'O(1)', ...treeScene(root, { avl: true, activeId: root.id })),
        makeFrame(
          'avl-rotate-after',
          'AVL / rotated',
          `The left child becomes the subtree root and ${root.value} becomes its right child. This is a raw single rotation (no automatic rebalancing): worst |bf| is now ${audit.worst}${audit.ok ? ', within AVL limits' : ' — outside AVL limits, insert/delete path would rebalance further'}.`,
          'pivot.right <- node; update heights',
          'O(1)',
          ...treeScene(next, { avl: true, activeId: next.id }),
          { camera: 'rotate-right' },
        ),
      ],
    };
  }
  return { model, frames: [heldFrame('avl-rotate-held', 'AVL / held', 'The root does not have the child required for that rotation.', 'require pivot child', ...treeScene(root, { avl: true, activeId: root.id }))] };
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

const operations: OperationDefinition[] = [
  {
    value: 'insert',
    label: 'Insert',
    description: 'Insert, measure balance, and rotate when needed.',
    inputLabel: 'Value',
    placeholder: '12',
  },
  {
    value: 'search',
    label: 'Search',
    description: 'Follow comparisons; report balance along the path.',
    inputLabel: 'Value',
    placeholder: '12',
  },
  {
    value: 'delete',
    label: 'Delete',
    description: 'Remove a value and restore AVL balance.',
    inputLabel: 'Value',
    placeholder: '12',
  },
  {
    value: 'rotate-left',
    label: 'Rotate left',
    description: 'Pivot the root around its right child.',
    inputLabel: 'Value',
    placeholder: 'no input needed',
  },
  {
    value: 'rotate-right',
    label: 'Rotate right',
    description: 'Pivot the root around its left child.',
    inputLabel: 'Value',
    placeholder: 'no input needed',
  },
];

export const avlVisualizer: Visualizer<TreeModel> = {
  id: 'avl',
  label: 'AVL tree',
  short: 'AVL',
  description: 'A self-balancing search tree with explicit rotations.',
  complexity: 'O(log n)',
  initialModel() {
    let model: TreeModel = { nextId: 1 };
    [10, 5, 15, 3, 7, 12, 18].forEach((value) => {
      model = insertAvlModel(model, value).model as TreeModel;
    });
    return model;
  },
  initialFrames(model): StepFrame[] {
    const root = model.root;
    return [
      makeFrame(
        'avl-overview',
        'AVL / ready',
        'Every node carries a balance factor between -1 and 1.',
        'balance = height(left) - height(right)',
        'O(log n)',
        ...treeScene(root, { avl: true }),
      ),
    ];
  },
  operations,
  run(model, operation, input, randomize = false): OperationResult {
    return executeAvl(model, operation, input, randomize);
  },
};
