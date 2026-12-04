import type { OperationDefinition, OperationResult, SceneEdge, SceneNode, StepFrame, Visualizer } from "./types";
import {
  heldFrame,
  isMinHeap,
  makeFrame,
  nodeId,
  parseStrictInt,
  randomValue,
  type HeapModel,
  type ParsedInt,
} from "./shared";

export function heapify(values: number[]): number[] {
  const result = [...values];
  const siftDown = (index: number) => {
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      let smallest = index;
      if (left < result.length && result[left] < result[smallest]) smallest = left;
      if (right < result.length && result[right] < result[smallest]) smallest = right;
      if (smallest === index) return;
      [result[index], result[smallest]] = [result[smallest], result[index]];
      index = smallest;
    }
  };
  for (let index = Math.floor(result.length / 2) - 1; index >= 0; index -= 1) siftDown(index);
  return result;
}

function prepareHeap(model: HeapModel): { values: number[]; normalized: boolean } {
  const values = [...model.values];
  return isMinHeap(values) ? { values, normalized: false } : { values: heapify(values), normalized: true };
}

function heapScene(values: number[], activeIndices: number[] = []): [SceneNode[], SceneEdge[]] {
  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];
  values.forEach((value, index) => {
    const depth = Math.floor(Math.log2(index + 1));
    const levelStart = 2 ** depth;
    const levelCount = 2 ** depth;
    const spacing = 6.8 / levelCount;
    const x = (index - (levelStart - 1) - (levelCount - 1) / 2) * spacing;
    nodes.push({
      id: nodeId(index),
      label: String(value),
      detail: `i=${index}`,
      position: { x, y: -depth * 2.15, z: 0 },
      shape: index === 0 ? 'sphere' : 'box',
      active: activeIndices.includes(index),
    });
    if (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      edges.push({ id: `edge-${parent}-${index}`, from: nodeId(parent), to: nodeId(index) });
    }
  });
  return [nodes, edges];
}

function executeHeap(model: HeapModel, operation: string, rawInput?: string, randomize = false): OperationResult {
  const prepared = prepareHeap(model);
  const source: HeapModel = { values: prepared.values };
  let result: OperationResult;
  if (operation === 'insert') {
    const parsed: ParsedInt = randomize ? { ok: true, value: randomValue() } : parseStrictInt(rawInput);
    if (!parsed.ok) {
      const [nodes, edges] = heapScene(source.values);
      return { model, frames: [heldFrame('heap-insert-invalid', 'Heap / held', `Invalid input. ${parsed.reason}`, 'require integer in ±100000', nodes, edges, { array: source.values.map(String) })] };
    }
    result = heapInsert(source, parsed.value);
  } else if (operation === 'extract') {
    result = heapExtract(source);
  } else if (operation === 'peek') {
    result = heapPeek(source);
  } else if (operation === 'delete') {
    const parsed: ParsedInt = randomize ? { ok: true, value: randomValue() } : parseStrictInt(rawInput);
    if (!parsed.ok) {
      const [nodes, edges] = heapScene(source.values);
      return { model, frames: [heldFrame('heap-delete-invalid', 'Heap / held', `Invalid input. ${parsed.reason}`, 'require integer in ±100000', nodes, edges, { array: source.values.map(String) })] };
    }
    result = heapDeleteValue(source, parsed.value);
  } else if (operation === 'sift-up') {
    result = heapSiftUp(source);
  } else {
    result = heapSiftDown(source);
  }
  if (!prepared.normalized) return result;
  return {
    model: result.model,
    frames: [
      makeFrame('heap-normalize', 'Heap / normalize', 'The loaded array violated the min-heap property, so it is heapified first. Later steps run on the repaired heap.', 'heapify(array)', 'O(n)', ...heapScene(prepared.values), { array: prepared.values.map(String) }),
      ...result.frames,
    ],
  };
}

function heapInsert(model: HeapModel, value: number): OperationResult {
  const values = [...model.values, value];
  const frames: StepFrame[] = [makeFrame('heap-insert-start', 'Heap / append', `${value} is appended at the next complete-tree position (duplicates are allowed).`, 'heap[n] <- key', 'O(log n)', ...heapScene(values, [values.length - 1]), { array: values.map(String) })];
  let index = values.length - 1;
  let sequence = 1;
  let moved = value;
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2);
    if (values[parent] <= values[index]) break;
    moved = values[index];
    [values[parent], values[index]] = [values[index], values[parent]];
    sequence += 1;
    frames.push(makeFrame(`heap-insert-swap-${sequence}`, 'Heap / sift up', `${moved} is smaller than its parent ${values[index]}, so they swap.`, 'swap(i, parent(i))', 'O(log n)', ...heapScene(values, [index, parent]), { array: values.map(String), activeIndices: [index, parent] }));
    index = parent;
  }
  frames.push(makeFrame('heap-insert-end', 'Heap / settled', `The min-heap property holds: every parent is ≤ its children. Minimum is ${values[0]}.`, 'while key < parent: swap', 'O(log n)', ...heapScene(values), { array: values.map(String) }));
  return { model: { values }, frames };
}

function heapExtract(model: HeapModel): OperationResult {
  if (!model.values.length) {
    return { model, frames: [heldFrame('heap-extract-empty', 'Heap / empty', 'There is no minimum to extract; the heap is empty.', 'if n = 0: return null', ...heapScene([]), { array: [] })] };
  }
  const values = [...model.values];
  const minimum = values[0];
  const frames: StepFrame[] = [makeFrame('heap-extract-start', 'Heap / release', `${minimum} (the minimum) is removed from the root.`, 'min <- heap[0]', 'O(log n)', ...heapScene(values, [0]), { array: values.map(String) })];
  const last = values.pop();
  if (last !== undefined && values.length) values[0] = last;
  let index = 0;
  let sequence = 1;
  while (true) {
    const left = index * 2 + 1;
    const right = left + 1;
    let smallest = index;
    if (left < values.length && values[left] < values[smallest]) smallest = left;
    if (right < values.length && values[right] < values[smallest]) smallest = right;
    if (smallest === index) break;
    const moving = values[index];
    [values[index], values[smallest]] = [values[smallest], values[index]];
    sequence += 1;
    frames.push(makeFrame(`heap-extract-swap-${sequence}`, 'Heap / sift down', `${moving} is larger than child ${values[smallest]}, so they swap.`, 'swap(i, smallestChild)', 'O(log n)', ...heapScene(values, [index, smallest]), { array: values.map(String), activeIndices: [index, smallest] }));
    index = smallest;
  }
  frames.push(makeFrame('heap-extract-end', 'Heap / settled', values.length ? `Extraction complete: ${minimum} removed; new minimum is ${values[0]} and the min-heap property holds.` : `Extraction complete: ${minimum} removed; the heap is now empty.`, 'restore heap property', 'O(log n)', ...heapScene(values), { array: values.map(String) }));
  return { model: { values }, frames };
}

function heapPeek(model: HeapModel): OperationResult {
  if (!model.values.length) {
    return { model, frames: [heldFrame('heap-peek-empty', 'Heap / empty', 'There is no minimum to inspect; the heap is empty.', 'if n = 0: return null', ...heapScene([]), { array: [] })] };
  }
  return {
    model,
    frames: [
      makeFrame('heap-peek', 'Heap / inspect', `${model.values[0]} is the minimum at the root. Peek only reads it; the heap is unchanged.`, 'return heap[0]', 'O(1)', ...heapScene(model.values, [0]), { array: model.values.map(String), activeIndices: [0] }),
    ],
  };
}

function heapDeleteValue(model: HeapModel, value: number): OperationResult {
  const target = model.values.indexOf(value);
  if (target === -1) {
    const [nodes, edges] = heapScene(model.values);
    return { model, frames: [heldFrame('heap-delete-absent', 'Heap / absent', `${value} is not in the heap; nothing is removed.`, 'if key not in heap: return', nodes, edges, { array: model.values.map(String) })] };
  }
  const values = [...model.values];
  const frames: StepFrame[] = [
    makeFrame('heap-delete-start', 'Heap / locate', `One occurrence of ${value} is at index ${target}; it is replaced by the last element.`, 'heap[i] <- heap[n-1]; n <- n-1', 'O(log n)', ...heapScene(values, [target]), { array: values.map(String), activeIndices: [target] }),
  ];
  const last = values.pop() as number;
  let swapped = false;
  let sequence = 1;
  const removedLast = target >= values.length;
  if (target < values.length) {
    values[target] = last;
    // Sift up first (in case last is smaller than the parent), then sift down.
    let index = target;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (values[parent] <= values[index]) break;
      const moving = values[index];
      [values[parent], values[index]] = [values[index], values[parent]];
      swapped = true;
      sequence += 1;
      frames.push(makeFrame(`heap-delete-swap-${sequence}`, 'Heap / repair', `${moving} moves up past its larger parent.`, 'swap(i, parent(i))', 'O(log n)', ...heapScene(values, [index, parent]), { array: values.map(String), activeIndices: [index, parent] }));
      index = parent;
    }
    let down = index;
    while (true) {
      const left = down * 2 + 1;
      const right = left + 1;
      let smallest = down;
      if (left < values.length && values[left] < values[smallest]) smallest = left;
      if (right < values.length && values[right] < values[smallest]) smallest = right;
      if (smallest === down) break;
      const moving = values[down];
      [values[down], values[smallest]] = [values[smallest], values[down]];
      swapped = true;
      sequence += 1;
      frames.push(makeFrame(`heap-delete-swap-${sequence}`, 'Heap / repair', `${moving} moves down past its smaller child.`, 'swap(i, smallestChild)', 'O(log n)', ...heapScene(values, [down, smallest]), { array: values.map(String), activeIndices: [down, smallest] }));
      down = smallest;
    }
  } else {
    swapped = true; // removed the last element; shape changed
  }
  frames.push(
    makeFrame(
      'heap-delete-end',
      'Heap / settled',
      swapped
        ? `One occurrence of ${value} is gone and swaps restored the min-heap property${values.length ? `; minimum is ${values[0]}` : '; the heap is now empty'}.`
        : removedLast
          ? `The last element held ${value}; removing it needs no repair and the heap is unchanged otherwise.`
          : `One occurrence of ${value} is removed; the replacement already satisfied the min-heap property, so no swaps were needed.`,
      'restore heap property',
      'O(log n)',
      ...heapScene(values),
      { array: values.map(String) },
    ),
  );
  return { model: { values }, frames };
}

function heapSiftUp(model: HeapModel): OperationResult {
  if (!model.values.length) {
    return { model, frames: [heldFrame('heap-sift-up-empty', 'Heap / empty', 'The heap is empty; there is nothing to sift.', 'if n = 0: return', ...heapScene([]), { array: [] })] };
  }
  const values = [...model.values];
  const frames: StepFrame[] = [makeFrame('heap-sift-up-start', 'Heap / inspect', 'Begin at the last array cell and compare with its parent.', 'i <- n - 1', 'O(log n)', ...heapScene(values, [values.length - 1]), { array: values.map(String), activeIndices: [values.length - 1] })];
  let index = values.length - 1;
  let sequence = 1;
  let swapped = false;
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2);
    if (values[parent] <= values[index]) break;
    const moving = values[index];
    [values[parent], values[index]] = [values[index], values[parent]];
    swapped = true;
    sequence += 1;
    frames.push(makeFrame(`heap-sift-up-${sequence}`, 'Heap / swap', `${moving} is smaller than parent ${values[index]}, so they swap.`, 'swap(i, parent(i))', 'O(log n)', ...heapScene(values, [index, parent]), { array: values.map(String), activeIndices: [index, parent] }));
    index = parent;
  }
  frames.push(makeFrame('heap-sift-up-end', swapped ? 'Heap / repaired' : 'Heap / already valid', swapped ? 'No parent is larger than its child.' : 'No swaps were needed; the min-heap property already held and the array is unchanged.', 'parent(i) <= i', 'O(log n)', ...heapScene(values), { array: values.map(String) }));
  return { model: { values }, frames };
}

function heapSiftDown(model: HeapModel): OperationResult {
  if (!model.values.length) {
    return { model, frames: [heldFrame('heap-sift-down-empty', 'Heap / empty', 'The heap is empty; there is nothing to sift.', 'if n = 0: return', ...heapScene([]), { array: [] })] };
  }
  const values = [...model.values];
  const frames: StepFrame[] = [makeFrame('heap-sift-down-start', 'Heap / inspect', 'Begin at the root and compare both children.', 'i <- 0', 'O(log n)', ...heapScene(values, [0]), { array: values.map(String), activeIndices: [0] })];
  let index = 0;
  let sequence = 1;
  let swapped = false;
  while (true) {
    const left = index * 2 + 1;
    const right = left + 1;
    let smallest = index;
    if (left < values.length && values[left] < values[smallest]) smallest = left;
    if (right < values.length && values[right] < values[smallest]) smallest = right;
    if (smallest === index) break;
    const moving = values[index];
    [values[index], values[smallest]] = [values[smallest], values[index]];
    swapped = true;
    sequence += 1;
    frames.push(makeFrame(`heap-sift-down-${sequence}`, 'Heap / swap', `${moving} is larger than child ${values[smallest]}, so they swap.`, 'swap(i, smallestChild)', 'O(log n)', ...heapScene(values, [index, smallest]), { array: values.map(String), activeIndices: [index, smallest] }));
    index = smallest;
  }
  frames.push(makeFrame('heap-sift-down-end', swapped ? 'Heap / repaired' : 'Heap / already valid', swapped ? 'Every parent is no larger than its children.' : 'No swaps were needed; the min-heap property already held and the array is unchanged.', 'heap property restored', 'O(log n)', ...heapScene(values), { array: values.map(String) }));
  return { model: { values }, frames };
}

const operations: OperationDefinition[] = [
  {
    value: 'insert',
    label: 'Insert',
    description: 'Append, then sift the value upward (min-heap).',
    inputLabel: 'Value',
    placeholder: '12',
  },
  {
    value: 'extract',
    label: 'Extract min',
    description: 'Remove the root minimum, then sift downward.',
    inputLabel: 'Value',
    placeholder: 'no input needed',
  },
  {
    value: 'peek',
    label: 'Peek min',
    description: 'Inspect the root minimum without removing it.',
    inputLabel: 'Value',
    placeholder: 'no input needed',
  },
  {
    value: 'delete',
    label: 'Delete value',
    description: 'Remove one occurrence of a value and repair.',
    inputLabel: 'Value',
    placeholder: '12',
  },
  {
    value: 'sift-up',
    label: 'Sift up',
    description: 'Repair the heap from the last array cell.',
    inputLabel: 'Value',
    placeholder: 'no input needed',
  },
  {
    value: 'sift-down',
    label: 'Sift down',
    description: 'Repair the heap from the root.',
    inputLabel: 'Value',
    placeholder: 'no input needed',
  },
];

export const heapVisualizer: Visualizer<HeapModel> = {
  id: 'heap',
  label: 'Heap',
  short: 'Priority',
  description: 'A min-heap: a complete tree where every parent holds a value no larger than its children.',
  complexity: 'O(log n)',
  initialModel() {
    return { values: heapify([4, 10, 3, 1, 8]) };
  },
  initialFrames(model): StepFrame[] {
    const values = model.values;
    return [
      makeFrame(
        'heap-overview',
        'Heap / ready',
        'The array order is the tree order; parent and child indices stay in lockstep.',
        'parent(i) = floor((i - 1) / 2)',
        'O(1) root',
        ...heapScene(values),
        { array: values.map(String), camera: 'default' },
      ),
    ];
  },
  operations,
  run(model, operation, input, randomize = false): OperationResult {
    return executeHeap(model, operation, input, randomize);
  },
};
