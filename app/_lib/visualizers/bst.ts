import type { OperationDefinition, OperationResult, StepFrame, Visualizer } from "./types";
import {
  cloneTree,
  heldFrame,
  makeFrame,
  minValueNode,
  parseStrictInt,
  randomValue,
  treeScene,
  type ParsedInt,
  type TreeModel,
  type TreeNode,
} from "./shared";

function executeBst(model: TreeModel, operation: string, rawInput?: string, randomize = false): OperationResult {
  if (operation === 'traverse') {
    return traverseBstModel(model);
  }
  const parsed: ParsedInt = randomize ? { ok: true, value: randomValue() } : parseStrictInt(rawInput);
  if (!parsed.ok) {
    const [nodes, edges] = treeScene(model.root);
    return { model, frames: [heldFrame(`bst-${operation}-invalid`, 'BST / held', `Invalid input. ${parsed.reason}`, 'require integer in ±100000', nodes, edges)] };
  }
  if (operation === 'insert') {
    return insertBstModel(model, parsed.value);
  }
  if (operation === 'search') {
    return searchBstModel(model, parsed.value);
  }
  return deleteBstModel(model, parsed.value);
}

export function insertBstModel(model: TreeModel, value: number): OperationResult {
  const frames: StepFrame[] = [];
  let sequence = 0;
  let liveRoot = cloneTree(model.root);
  let nextId = model.nextId;
  let attachedId: number | undefined;
  let duplicate = false;
  const snapshot = (title: string, narration: string, pseudocode: string, activeId?: number) => {
    sequence += 1;
    frames.push(makeFrame(`bst-insert-${sequence}`, title, narration, pseudocode, 'O(h)', ...treeScene(liveRoot, { activeId })));
  };
  snapshot('Insert / begin', `Descend from the root to place ${value}. Duplicates are rejected.`, 'node <- root');
  const rec = (node?: TreeNode): TreeNode => {
    if (!node) {
      const created: TreeNode = { id: nextId, value };
      nextId += 1;
      attachedId = created.id;
      return created;
    }
    snapshot('Insert / compare', `${value} is compared with ${node.value}.`, `if key < ${node.value}: go left`, node.id);
    if (value < node.value) {
      node.left = rec(node.left);
    } else if (value > node.value) {
      node.right = rec(node.right);
    } else {
      duplicate = true;
      snapshot('Insert / duplicate', `${value} already exists; the tree is unchanged.`, 'return root (no change)', node.id);
    }
    return node;
  };
  if (!liveRoot) {
    liveRoot = rec(undefined);
  } else {
    rec(liveRoot);
  }
  if (duplicate) {
    return { model, frames };
  }
  snapshot('Insert / attach', `${value} attaches as a new leaf. In-order order is preserved.`, 'attach leaf; ancestors unchanged', attachedId);
  return { model: { root: liveRoot, nextId }, frames };
}

function searchBstModel(model: TreeModel, value: number): OperationResult {
  const frames: StepFrame[] = [];
  let sequence = 0;
  const snapshot = (title: string, narration: string, pseudocode: string, activeId?: number) => {
    sequence += 1;
    frames.push(makeFrame(`bst-search-${sequence}`, title, narration, pseudocode, 'O(h)', ...treeScene(model.root, { activeId })));
  };
  let current = model.root;
  snapshot('Search / begin', `Start at the root and compare ${value}. The tree is not modified.`, 'node <- root', current?.id);
  while (current) {
    if (value === current.value) {
      snapshot('Search / found', `${value} is present at this node. The tree is unchanged.`, 'return node', current.id);
      return { model, frames };
    }
    const direction = value < current.value ? 'left' : 'right';
    snapshot('Search / compare', `${value} is compared with ${current.value}; move ${direction}.`, `node <- node.${direction}`, current.id);
    current = value < current.value ? current.left : current.right;
  }
  snapshot('Search / absent', `${value} is not present; the search reached an empty branch. The tree is unchanged.`, 'return null', undefined);
  return { model, frames };
}

function deleteBstModel(model: TreeModel, value: number): OperationResult {
  const frames: StepFrame[] = [];
  let sequence = 0;
  let liveRoot = cloneTree(model.root);
  const snapshot = (title: string, narration: string, pseudocode: string, activeId?: number) => {
    sequence += 1;
    frames.push(makeFrame(`bst-delete-${sequence}`, title, narration, pseudocode, 'O(h)', ...treeScene(liveRoot, { activeId })));
  };
  snapshot('Delete / locate', `Find the node containing ${value}.`, 'node <- root');
  let current = liveRoot;
  let found = false;
  while (current) {
    if (current.value === value) {
      found = true;
      break;
    }
    snapshot('Delete / compare', `${value} is compared with ${current.value}.`, value < current.value ? 'node <- node.left' : 'node <- node.right', current.id);
    current = value < current.value ? current.left : current.right;
  }
  if (!found) {
    snapshot('Delete / absent', `${value} is not in the tree; no links change.`, 'return root (no change)');
    return { model, frames };
  }
  const childCount = (current?.left ? 1 : 0) + (current?.right ? 1 : 0);
  const caseName = childCount === 0 ? 'leaf: remove the link from its parent' : childCount === 1 ? 'one child: splice the child into place' : 'two children: copy the in-order successor, then delete the successor';
  snapshot('Delete / case', `Node ${value} has ${childCount === 0 ? 'no children' : childCount === 1 ? 'one child' : 'two children'} — ${caseName}.`, 'classify case', current?.id);
  liveRoot = deleteNode(liveRoot, value);
  snapshot('Delete / reconnect', `${value} is removed and links are reconnected. In-order order is preserved.`, 'splice node; relink children');
  return { model: { root: liveRoot, nextId: model.nextId }, frames };
}

function traverseBstModel(model: TreeModel): OperationResult {
  const frames: StepFrame[] = [];
  if (!model.root) {
    return { model, frames: [heldFrame('bst-traverse-empty', 'Traverse / empty', 'The tree is empty, so in-order traversal yields nothing.', 'if root = null: return []', ...treeScene(undefined))] };
  }
  const order: TreeNode[] = [];
  const walk = (node?: TreeNode) => {
    if (!node) return;
    walk(node.left);
    order.push(node);
    walk(node.right);
  };
  walk(model.root);
  const seen: number[] = [];
  order.forEach((node, index) => {
    seen.push(node.id);
    frames.push(
      makeFrame(
        `bst-traverse-${index + 1}`,
        'Traverse / visit',
        `In-order visit ${index + 1}/${order.length}: ${node.value}. Output so far: [${order.slice(0, index + 1).map((item) => item.value).join(', ')}].`,
        'visit left; emit; visit right',
        'O(n)',
        ...treeScene(model.root, { activeId: node.id, visitedIds: seen.slice(0, -1), pathIds: seen }),
      ),
    );
  });
  const values = order.map((node) => node.value);
  const sorted = values.every((item, index) => index === 0 || values[index - 1] < item);
  frames.push(
    makeFrame(
      'bst-traverse-done',
      'Traverse / complete',
      `In-order output [${values.join(', ')}] ${sorted ? 'is sorted, confirming the BST invariant' : 'is NOT sorted — the BST invariant is violated'}. The tree is unchanged.`,
      'in-order = sorted <=> BST valid',
      'O(n)',
      ...treeScene(model.root, { visitedIds: seen }),
    ),
  );
  return { model, frames };
}

function deleteNode(node: TreeNode | undefined, value: number): TreeNode | undefined {
  if (!node) return undefined;
  if (value < node.value) {
    node.left = deleteNode(node.left, value);
  } else if (value > node.value) {
    node.right = deleteNode(node.right, value);
  } else {
    if (!node.left) return node.right;
    if (!node.right) return node.left;
    const successor = minValueNode(node.right);
    node.value = successor.value;
    node.right = deleteMinNode(node.right);
  }
  return node;
}

function deleteMinNode(node: TreeNode): TreeNode | undefined {
  if (!node.left) return node.right;
  node.left = deleteMinNode(node.left as TreeNode);
  return node;
}

const operations: OperationDefinition[] = [
  {
    value: 'insert',
    label: 'Insert',
    description: 'Compare, descend, and attach a new node.',
    inputLabel: 'Value',
    placeholder: '12',
  },
  {
    value: 'search',
    label: 'Search',
    description: 'Follow comparisons until the value is found.',
    inputLabel: 'Value',
    placeholder: '12',
  },
  {
    value: 'delete',
    label: 'Delete',
    description: 'Remove a node and reconnect its neighbors.',
    inputLabel: 'Value',
    placeholder: '12',
  },
  {
    value: 'traverse',
    label: 'Traverse',
    description: 'Walk the tree in-order; output must be sorted.',
    inputLabel: 'Value',
    placeholder: 'no input needed',
  },
];

export const bstVisualizer: Visualizer<TreeModel> = {
  id: 'bst',
  label: 'Binary search tree',
  short: 'BST',
  description: 'Ordered branching with comparisons guiding every move.',
  complexity: 'O(h) average',
  initialModel() {
    let model: TreeModel = { nextId: 1 };
    [8, 3, 10, 1, 6, 14].forEach((value) => {
      model = insertBstModel(model, value).model as TreeModel;
    });
    return model;
  },
  initialFrames(model): StepFrame[] {
    const root = model.root;
    return [
      makeFrame(
        'bst-overview',
        'BST / ready',
        'Left branches hold smaller values; right branches hold larger values.',
        'if key < node: go left',
        'O(h)',
        ...treeScene(root),
      ),
    ];
  },
  operations,
  run(model, operation, input, randomize = false): OperationResult {
    return executeBst(model, operation, input, randomize);
  },
};
