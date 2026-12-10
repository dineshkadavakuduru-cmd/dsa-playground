import type { OperationResult, SceneNode, StepFrame, Visualizer } from "./types";
import { makeFrame, nodeId, parseStrictInt, type ArrayModel } from "./shared";
import { heapScene } from "./heap-scene";

const sortInfo = {
  bubble: { label: "Bubble sort", complexity: "O(n²) worst case, O(n) best case" },
  selection: { label: "Selection sort", complexity: "O(n²) time" },
  insertion: { label: "Insertion sort", complexity: "O(n²) worst case, O(n) best case" },
  merge: { label: "Merge sort", complexity: "O(n log n) time, O(n) extra space" },
  quick: { label: "Quick sort", complexity: "O(n log n) average, O(n²) worst case" },
  heap: { label: "Heap sort", complexity: "O(n log n) time, O(1) extra space" },
  counting: { label: "Counting sort", complexity: "O(n + k) time and space" },
};

export type SortAlgorithm = keyof typeof sortInfo;

export const MAX_SORT_INPUT_LENGTH = 16;
export const MAX_COUNTING_RANGE = 16;

type Item = { id: string; value: number };

function recordTag(id: string): string {
  const originalIndex = Number(id.slice("item-".length));
  return originalIndex < 26 ? String.fromCharCode(97 + originalIndex) : `#${originalIndex}`;
}

function barSpacing(length: number): number {
  return Math.min(1.55, 10 / Math.max(1, length));
}

function barX(index: number, length: number): number {
  return (index - (length - 1) / 2) * barSpacing(length);
}

function auxiliaryCell(
  index: number,
  length: number,
  y: number,
  cell: Pick<SceneNode, "id" | "label" | "detail" | "active" | "ghost">,
): SceneNode {
  return {
    ...cell,
    position: { x: barX(index, length), y, z: 0 },
    scale: { x: barSpacing(length) * 0.76, y: 0.55, z: 0.55 },
    shape: "box",
    motion: cell.active ? "pulse" : undefined,
  };
}

function sortFrame(
  algorithm: SortAlgorithm,
  items: Item[],
  sequence: number,
  counts: Record<string, number>,
  step: SortStep,
): StepFrame {
  const { phase, narration, pseudocode, activeIndices = [], motion, extraNodes = [], fixed, pivot, barsOnly } = step;
  const { label, complexity } = sortInfo[algorithm];
  if (algorithm === "heap" && !barsOnly) {
    const [tree, edges] = heapScene(items.map(({ value }) => value), activeIndices);
    const recordIds = new Map(tree.map((node, index) => [node.id, items[index].id]));
    const nodes = tree.map((node, index): SceneNode => {
      const sorted = phase === "sorted" || fixed?.has(index);
      const id = items[index].id;
      return {
        ...node, id, detail: `${recordTag(id)} · ${index}`,
        path: sorted, sortState: sorted ? "sorted" : undefined, motion: node.active ? motion : undefined,
      };
    });
    const connected = new Set(tree.filter((_, index) => !nodes[index].path).map(({ id }) => id));
    return makeFrame(`sort-${algorithm}-${sequence}`, `${label} / ${phase}`, narration, pseudocode, complexity,
      nodes, edges.filter(({ to }) => connected.has(to)).map((edge) => ({
        ...edge, from: recordIds.get(edge.from)!, to: recordIds.get(edge.to)!,
      })),
      { array: items.map(({ value }) => String(value)), arrayLabel: "Heap prefix and sorted suffix", activeIndices, counts: { ...counts } });
  }
  const largest = items.reduce((max, { value }) => Number.isFinite(value) ? Math.max(max, Math.abs(value)) : max, 1);
  const marked = new Set(activeIndices);
  const activeSlots = new Map(activeIndices.map((index) => [items[index].id, index]));
  const seen = new Set<string>();
  const nodes = items.map(({ id, value }, index): SceneNode => {
    const active = marked.has(index);
    // Shifts and copy-back can briefly leave a stale copy in the source slot.
    // The emphasized destination keeps the original record's animation identity.
    const ghost = activeSlots.has(id) ? activeSlots.get(id) !== index : seen.has(id);
    seen.add(id);
    const height = Math.max(0.16, Number.isFinite(value) ? Math.abs(value) / largest * 1.9 : 0);
    const sorted = phase === "sorted" || fixed?.has(index);
    return {
      id: ghost ? `copy-${index}-${id}` : id,
      label: String(value),
      detail: `${recordTag(id)} · ${index}`,
      position: { x: barX(index, items.length), y: Number.isFinite(value) ? Math.sign(value) * height / 2 : 0, z: 0 },
      scale: { x: barSpacing(items.length) * 0.76, y: height, z: 0.65 },
      shape: "box",
      active,
      path: sorted,
      sortState: id === pivot ? "pivot" : sorted ? "sorted" : undefined,
      ghost,
      motion: active ? motion : undefined,
    };
  });
  const [left, right] = [...new Set(activeIndices)];
  const edges = phase === "compare" && right !== undefined
    ? [{ id: "compare", from: nodes[left].id, to: nodes[right].id, active: true, arc: true }]
    : [];
  return makeFrame(`sort-${algorithm}-${sequence}`, `${label} / ${phase}`, narration, pseudocode, complexity,
    [...nodes, ...extraNodes], edges, { array: items.map(({ value }) => String(value)), activeIndices, counts: { ...counts } });
}

type SortStep = {
  phase: string;
  narration: string;
  pseudocode: string;
  activeIndices?: number[];
  motion?: SceneNode["motion"];
  extraNodes?: SceneNode[];
  fixed?: ReadonlySet<number>;
  pivot?: string;
  barsOnly?: boolean;
};

function tagged(values: readonly number[]): Item[] {
  return values.map((value, index) => ({ id: nodeId(index), value }));
}

function emptyCounts() {
  return { Comparisons: 0, Swaps: 0, Writes: 0 };
}

export function initialSortFrame(values: readonly number[], algorithm: SortAlgorithm): StepFrame {
  return sortFrame(algorithm, tagged(values), 0, emptyCounts(), {
    phase: "ready",
    narration: "This is the starting order. Equal keys keep distinct identities so their order can be tracked.",
    pseudocode: "a <- input",
  });
}

/** Count ordering comparisons, distinct-slot swaps and array writes (including auxiliaries, excluding initialization). */
export function runSort(algorithm: SortAlgorithm, values: readonly number[]): { frames: StepFrame[]; values: number[] } {
  const { frames, values: sorted } = traceSort(algorithm, values);
  return { frames, values: sorted };
}

export function runSortRace(algorithm: SortAlgorithm, values: readonly number[]): StepFrame[] {
  const { frames, values: sorted } = traceSort(algorithm, values, true);
  const result = frames.slice(1, -1);
  const last = result.at(-1);
  if (last) last.array = sorted.map(String);
  return result;
}

function traceSort(algorithm: SortAlgorithm, values: readonly number[], race = false): { frames: StepFrame[]; values: number[]; error?: string } {
  let items = tagged(values);
  const counts = emptyCounts();
  const fixed = new Set<number>();
  let pivotId: string | undefined;
  const frames = [initialSortFrame(values, algorithm)];
  const record = (step: SortStep) => {
    if (race && ["split", "pivot", "buckets"].includes(step.phase)) return;
    frames.push(sortFrame(algorithm, items, frames.length, counts, { ...step, fixed, pivot: pivotId, barsOnly: race }));
  };

  const hold = (error: string) => {
    record({ phase: "held", narration: error, pseudocode: "return input unchanged" });
    return { frames, values: [...values], error };
  };
  if (!values.every(Number.isFinite)) return hold("Provide finite values before sorting.");

  function compare(left: Item, right: Item, indices: number[], pseudocode: string, extraNodes?: SceneNode[]): number {
    counts.Comparisons += 1;
    record({ phase: "compare", narration: `Compare ${left.value} and ${right.value}.`, pseudocode,
      activeIndices: indices, extraNodes, motion: "pulse" });
    return left.value - right.value;
  }

  function swap(left: number, right: number, pseudocode: string) {
    if (left === right) return;
    const first = items[left].value;
    const second = items[right].value;
    const held = items[left];
    items[left] = items[right];
    if (race) {
      counts.Writes += 1;
      record({ phase: "swap write", narration: `Write ${second} at index ${left}.`, pseudocode, activeIndices: [left] });
    }
    items[right] = held;
    counts.Swaps += 1;
    counts.Writes += race ? 1 : 2;
    record({ phase: "swap", narration: `Exchange ${first} at index ${left} with ${second} at index ${right}.`,
      pseudocode, activeIndices: [left, right], motion: "arc" });
  }

  function write(index: number, item: Item, phase: string, narration: string, pseudocode: string, extraNodes?: SceneNode[]) {
    items[index] = item;
    counts.Writes += 1;
    record({ phase, narration, pseudocode, activeIndices: [index], extraNodes, motion: "arc" });
  }

  switch (algorithm) {
    case "bubble": {
      for (let end = items.length - 1; end > 0; end -= 1) {
        let changed = false;
        for (let index = 0; index < end; index += 1) {
          if (compare(items[index], items[index + 1], [index, index + 1], "a[j] > a[j + 1]") > 0) {
            swap(index, index + 1, "swap(a[j], a[j + 1])");
            changed = true;
          }
        }
        if (!changed) break;
        fixed.add(end);
      }
      break;
    }
    case "selection": {
      for (let start = 0; start < items.length - 1; start += 1) {
        let minimum = start;
        for (let index = start + 1; index < items.length; index += 1) {
          if (compare(items[index], items[minimum], [index, minimum], "a[j] < a[min]") < 0) minimum = index;
        }
        swap(start, minimum, "swap(a[start], a[min])");
        fixed.add(start);
      }
      break;
    }
    case "insertion": {
      for (let index = 1; index < items.length; index += 1) {
        const key = items[index];
        let slot = index;
        while (slot > 0) {
          const lifted = slot < index;
          const keyNode = auxiliaryCell(slot, items.length, -2.5, {
            id: `key-${key.id}`, label: String(key.value), detail: "held key", active: true,
          });
          const indices = lifted ? [slot - 1] : [slot - 1, slot];
          if (compare(items[slot - 1], key, indices, "a[slot - 1] > key", lifted ? [keyNode] : []) <= 0) break;
          const item = items[slot - 1];
          write(slot, item, "shift", `Shift ${item.value} right to make room for ${key.value}.`, "a[slot] <- a[slot - 1]", [keyNode]);
          slot -= 1;
        }
        write(slot, key, "insert", `Write ${key.value} at index ${slot}.`, "a[slot] <- key");
      }
      break;
    }
    case "merge": {
      const buffer = new Array<Item>(items.length);
      function mergeSort(start: number, end: number) {
        if (end - start < 2) return;
        const middle = start + Math.floor((end - start) / 2);
        record({ phase: "split", narration: `Divide indices [${start}, ${end}) at ${middle}.`,
          pseudocode: "mid <- lo + floor((hi - lo) / 2)", activeIndices: [middle - 1, middle] });
        mergeSort(start, middle);
        mergeSort(middle, end);
        let left = start;
        let right = middle;
        const bufferCells = (filled: number, active = -1) =>
          Array.from({ length: end - start }, (_, offset) => {
            const slot = start + offset;
            const item = slot < filled ? buffer[slot] : undefined;
            return auxiliaryCell(slot, items.length, -2.5, {
              id: `buffer-${item?.id ?? slot}`,
              label: item ? String(item.value) : "·",
              detail: item ? `${recordTag(item.id)} · B${slot}` : `B${slot}`,
              active: slot === active,
              ghost: !item,
            });
          });
        for (let target = start; target < end; target += 1) {
          const bothPresent = left < middle && right < end;
          const takeLeft = right === end || (bothPresent &&
            compare(items[left], items[right], [left, right], "compare the two fronts", bufferCells(target)) <= 0);
          const source = takeLeft ? left++ : right++;
          const item = items[source];
          buffer[target] = item;
          counts.Writes += 1;
          record({ phase: "buffer", narration: `Take ${item.value} from the ${takeLeft ? "left" : "right"} run into buffer index ${target}.`,
            pseudocode: bothPresent ? "buffer[k] <- smaller front (left on a tie)" : "buffer[k] <- remaining front",
            activeIndices: [source],
            extraNodes: bufferCells(target + 1, target), motion: "pulse" });
        }
        for (let target = start; target < end; target += 1) {
          const item = buffer[target];
          write(target, item, "copy back", `Copy ${item.value} from the buffer back to index ${target}.`,
            "a[k] <- buffer[k]", bufferCells(end, target));
        }
      }
      mergeSort(0, items.length);
      break;
    }
    case "quick": {
      const ranges: [number, number][] = [[0, items.length - 1]];
      while (ranges.length) {
        const [start, end] = ranges.pop()!;
        if (start >= end) continue;
        const pivot = items[end];
        pivotId = pivot.id;
        let boundary = start;
        record({ phase: "pivot", narration: `Use the last element, ${pivot.value}, as this partition's pivot.`,
          pseudocode: "pivot <- a[hi]", activeIndices: [end], motion: "pulse" });
        for (let index = start; index < end; index += 1) {
          if (compare(items[index], pivot, [index, end], "a[j] <= pivot") <= 0) {
            swap(boundary, index, "swap(a[boundary], a[j])");
            boundary += 1;
          }
        }
        swap(boundary, end, "swap(a[boundary], a[hi])");
        pivotId = undefined;
        fixed.add(boundary);
        if (boundary + 1 < end) ranges.push([boundary + 1, end]);
        if (start < boundary - 1) ranges.push([start, boundary - 1]);
      }
      break;
    }
    case "heap": {
      function siftDown(root: number, end: number) {
        while (root * 2 + 1 < end) {
          const left = root * 2 + 1;
          const right = left + 1;
          let largest = root;
          if (compare(items[left], items[largest], [left, largest], "a[left] > a[largest]") > 0) largest = left;
          if (right < end && compare(items[right], items[largest], [right, largest], "a[right] > a[largest]") > 0) largest = right;
          if (largest === root) break;
          swap(root, largest, "swap(a[root], a[largest])");
          root = largest;
        }
      }
      for (let root = Math.floor(items.length / 2) - 1; root >= 0; root -= 1) siftDown(root, items.length);
      for (let end = items.length - 1; end > 0; end -= 1) {
        fixed.add(end);
        swap(0, end, "swap(a[0], a[end]); shrink the heap");
        siftDown(0, end);
      }
      break;
    }
    case "counting": {
      if (items.length === 0) break;
      if (!values.every(Number.isSafeInteger)) return hold("Counting sort requires safe integers.");
      const [min, max] = values.reduce(([low, high], value) => [Math.min(low, value), Math.max(high, value)], [values[0], values[0]]);
      const range = max - min + 1;
      if (range > MAX_COUNTING_RANGE) return hold(`Counting sort needs a key range of at most ${MAX_COUNTING_RANGE} consecutive integers.`);
      const buckets = new Array<number>(range).fill(0);
      const output = new Array<Item>(items.length);
      const countingStep = (phase: string, narration: string, pseudocode: string, bucket = -1, index = -1) => {
        const extraNodes = buckets.map((count, offset) => auxiliaryCell(offset, range, -2.5, {
          id: `bucket-${offset}`,
          label: String(offset + min),
          detail: String(count),
          active: offset === bucket,
        }));
        for (let slot = 0; slot < output.length; slot += 1) {
          const item = output[slot];
          extraNodes.push(auxiliaryCell(slot, output.length, -3.65, {
            id: `output-${item?.id ?? slot}`,
            label: item ? String(item.value) : "·",
            detail: item ? `${recordTag(item.id)} · ${slot}` : String(slot),
            ghost: !item,
            active: item !== undefined && item.id === items[index]?.id,
          }));
        }
        record({ phase, narration, pseudocode, extraNodes, activeIndices: index < 0 ? [] : [index], motion: "pulse" });
      };
      countingStep("buckets", `The smallest key is ${min}. Subtract it from each key to get a zero-based bucket index.`, "bucket <- key - min");
      for (let index = 0; index < items.length; index += 1) {
        const { value } = items[index];
        const offset = value - min;
        buckets[offset] += 1;
        counts.Writes += 1;
        countingStep("tally", `Count key ${value} in bucket ${offset}.`, "count[key - min] += 1", offset, index);
      }
      for (let offset = 1; offset < range; offset += 1) {
        buckets[offset] += buckets[offset - 1];
        counts.Writes += 1;
        countingStep("prefix", `${buckets[offset]} keys are at most ${offset + min}.`, "count[b] += count[b - 1]", offset);
      }
      for (let index = items.length - 1; index >= 0; index -= 1) {
        const item = items[index];
        const offset = item.value - min;
        const slot = --buckets[offset];
        if (race) {
          counts.Writes += 1;
          countingStep("reserve output slot", `Decrement the bucket for ${item.value}.`, "--count[key - min]", offset, index);
        }
        output[slot] = item;
        counts.Writes += race ? 1 : 2;
        countingStep("place", `Scan right to left and place ${item.value} in its last available slot, ${slot}.`,
          "output[--count[key - min]] <- item", offset, index);
      }
      items = output;
      break;
    }
  }

  record({ phase: "sorted", narration: "The values are now in ascending order.", pseudocode: "return sorted values" });
  return { frames, values: items.map(({ value }) => value) };
}

export function runSortOperation(model: ArrayModel, algorithm: SortAlgorithm, input: string, randomize = false): OperationResult {
  const held = (narration: string): OperationResult => ({
    model,
    frames: [{
      ...initialSortFrame(model.values, algorithm),
      title: `${sortInfo[algorithm].label} / held`,
      narration,
      pseudocode: "return input unchanged",
    }],
  });
  let values = model.values;
  if (randomize) {
    values = Array.from({ length: 8 }, () => Math.floor(Math.random() * 13) - 6);
  } else if (input.trim()) {
    const tokens = input.trim().split(/[\s,]+/);
    if (tokens.length > MAX_SORT_INPUT_LENGTH) return held(`Provide at most ${MAX_SORT_INPUT_LENGTH} values.`);
    values = [];
    for (const token of tokens) {
      const parsed = parseStrictInt(token);
      if (!parsed.ok) return held(`${parsed.reason.split(/[.!?] /)[0].replace(/[.!?]$/, "")}. The array is unchanged.`);
      values.push(parsed.value);
    }
  }
  if (values.length > MAX_SORT_INPUT_LENGTH) return held(`Provide at most ${MAX_SORT_INPUT_LENGTH} values.`);
  const result = traceSort(algorithm, values);
  return result.error ? held(result.error) : { model: { values: result.values }, frames: result.frames };
}

const comparisonSorts = ["bubble", "selection", "insertion", "merge", "quick", "heap"] as const;

export const sortingVisualizer: Visualizer<ArrayModel> = {
  id: "sorting",
  label: "Sorting",
  short: "Sort",
  description: "Step through comparison sorts and track the order of individual items.",
  complexity: "O(n²) or O(n log n), depending on the algorithm and input order",
  initialModel: () => ({ values: [5, 2, 4, 2, 1, 3] }),
  initialFrames: ({ values }) => [initialSortFrame(values, "bubble")],
  operations: comparisonSorts.map((algorithm) => ({
    value: algorithm,
    label: sortInfo[algorithm].label,
    description: sortInfo[algorithm].complexity,
    inputLabel: "Integer list",
    placeholder: "5, 2, 4, 2, 1, 3",
  })),
  run: (model, operation, input, randomize) =>
    runSortOperation(model, comparisonSorts.find((algorithm) => algorithm === operation) ?? "bubble", input, randomize),
};
