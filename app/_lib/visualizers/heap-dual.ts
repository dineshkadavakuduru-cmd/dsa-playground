import type { OperationResult, StepFrame, Visualizer } from "./types";
import {
  heldFrame,
  isMinHeap,
  makeFrame,
  parseStrictInt,
  randomValue,
  type HeapModel,
} from "./shared";
import { MANIFEST } from "./manifest";
import { heapScene } from "./heap-scene";

const { label, short, description, complexity, operations } = MANIFEST["heap-dual"];

export const MAX_HEAP_DUAL_VALUES = 15;
export const MAX_HEAP_STREAM_VALUES = 16;

// 0-based indexing everywhere in this module:
//   parent(i) = floor((i - 1) / 2)
//   left(i)   = 2 * i + 1
//   right(i)  = 2 * i + 2
// A min-heap is partially ordered (parent <= children), never fully sorted.

type DualOptions = {
  extraPanels?: Array<{ label: string; values: string[]; activeIndices?: number[] }>;
  comparisons?: number;
  swaps?: number;
};

function heapFrame(
  values: number[],
  activeIndices: number[],
  id: string,
  title: string,
  narration: string,
  pseudocode: string,
  complexityText: string,
  options: DualOptions = {},
): StepFrame {
  const [nodes, edges] = heapScene(values, activeIndices);
  return makeFrame(id, title, narration, pseudocode, complexityText, nodes, edges, {
    array: values.map(String),
    activeIndices,
    panels: options.extraPanels,
    counts: { comparisons: options.comparisons ?? 0, swaps: options.swaps ?? 0 },
  });
}

function parseNumberList(
  raw: string,
  max: number,
  labelText: string,
): { ok: true; values: number[] } | { ok: false; reason: string } {
  const tokens = raw.trim().split(/[\s,]+/).filter(Boolean);
  if (tokens.length === 0) return { ok: false, reason: `Enter at least one integer for ${labelText}.` };
  if (tokens.length > max) return { ok: false, reason: `Provide at most ${max} ${labelText} values for this stage.` };
  const values: number[] = [];
  for (const token of tokens) {
    const parsed = parseStrictInt(token);
    if (!parsed.ok) return { ok: false, reason: parsed.reason };
    values.push(parsed.value);
  }
  return { ok: true, values };
}

function parseLeadingInt(raw: string): { ok: true; value: number } | { ok: false; reason: string } {
  return parseStrictInt(raw);
}

function heapInsert(values: number[], value: number, prefix: string): { model: HeapModel; frames: StepFrame[]; comparisons: number; swaps: number } {
  const frames: StepFrame[] = [];
  const working = [...values, value];
  let comparisons = 0;
  let swaps = 0;
  let sequence = 0;
  const push = (active: number[], title: string, narration: string, pseudocode: string, complexityText: string) => {
    sequence += 1;
    frames.push(
      heapFrame(working, active, `${prefix}-${sequence}`, title, narration, pseudocode, complexityText, {
        comparisons,
        swaps,
      }),
    );
  };
  push(
    [working.length - 1],
    "Insert / append",
    `${value} is appended at index ${working.length - 1}, the next complete-tree position. The array and tree stay in lockstep.`,
    `heap[${working.length - 1}] <- ${value}`,
    "O(log n) insert",
  );
  let index = working.length - 1;
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2);
    comparisons += 1;
    if (working[parent] <= working[index]) break;
    const moved = working[index];
    [working[parent], working[index]] = [working[index], working[parent]];
    swaps += 1;
    push(
      [index, parent],
      "Insert / sift up",
      `${moved} at index ${index} is smaller than its parent ${working[index]} at index ${parent}; swap them. Parent formula: floor((i - 1) / 2).`,
      `swap(${index}, ${parent})`,
      "O(log n) insert",
    );
    index = parent;
  }
  push(
    [],
    "Insert / settled",
    `The min-heap property holds after ${comparisons} comparison${comparisons === 1 ? "" : "s"} and ${swaps} swap${swaps === 1 ? "" : "s"}: every parent is ≤ its children. The root ${working[0]} is the minimum, though the array is only partially ordered.`,
    "while key < parent: swap",
    "O(log n) insert",
  );
  return { model: { values: working }, frames, comparisons, swaps };
}

function extractMin(values: number[], prefix: string): { model: HeapModel; frames: StepFrame[] } {
  if (values.length === 0) {
    return {
      model: { values },
      frames: [
        heldFrame(
          `${prefix}-empty`,
          "Extract / empty",
          "There is no minimum to extract; the heap is empty. The code snippets return -1 as a sentinel, which assumes nonnegative keys.",
          "if n = 0: return -1",
          ...heapScene([]),
          { array: [], activeIndices: [], counts: { comparisons: 0, swaps: 0 } },
        ),
      ],
    };
  }
  const frames: StepFrame[] = [];
  const working = [...values];
  let comparisons = 0;
  let swaps = 0;
  let sequence = 0;
  const push = (active: number[], title: string, narration: string, pseudocode: string, complexityText: string) => {
    sequence += 1;
    frames.push(
      heapFrame(working, active, `${prefix}-${sequence}`, title, narration, pseudocode, complexityText, {
        comparisons,
        swaps,
      }),
    );
  };
  const minimum = working[0];
  push(
    [0],
    "Extract / release root",
    `${minimum} at index 0 is the minimum. Remove it and move the last array element into the root slot.`,
    "min <- heap[0]; heap[0] <- heap[n - 1]; n <- n - 1",
    "O(log n) extract",
  );
  const last = working.pop() as number;
  if (working.length > 0) {
    working[0] = last;
    push(
      [0],
      "Extract / move last",
      `The last leaf ${last} moves to index 0. It is likely larger than its children, so sift down: compare with the smaller child and swap while needed.`,
      "i <- 0; compare children 2i+1 and 2i+2",
      "O(log n) extract",
    );
  }
  let index = 0;
  while (working.length > 0) {
    const left = index * 2 + 1;
    const right = left + 1;
    if (left >= working.length) break;
    let smallest = index;
    comparisons += 1;
    if (working[left] < working[smallest]) smallest = left;
    if (right < working.length) {
      comparisons += 1;
      if (working[right] < working[smallest]) smallest = right;
    }
    if (smallest === index) break;
    const moving = working[index];
    [working[index], working[smallest]] = [working[smallest], working[index]];
    swaps += 1;
    push(
      [index, smallest],
      "Extract / sift down",
      `${moving} at index ${index} is larger than the smaller child ${working[index]} at index ${smallest}; swap them.`,
      `swap(${index}, ${smallest})`,
      "O(log n) extract",
    );
    index = smallest;
  }
  push(
    [],
    "Extract / settled",
    working.length
      ? `${minimum} extracted after ${comparisons} comparison${comparisons === 1 ? "" : "s"} and ${swaps} swap${swaps === 1 ? "" : "s"}. The root is now the next minimum ${working[0]}, and every parent is ≤ its children.`
      : `${minimum} extracted; the heap is empty.`,
    "restore heap property",
    "O(log n) extract",
  );
  return { model: { values: working }, frames };
}

function peekMin(values: number[]): OperationResult {
  if (values.length === 0) {
    return {
      model: { values },
      frames: [
        heldFrame(
          "heap-dual-peek-empty",
          "Peek / empty",
          "There is no minimum to inspect; the heap is empty.",
          "if n = 0: return null",
          ...heapScene([]),
          { array: [], activeIndices: [], counts: { comparisons: 0, swaps: 0 } },
        ),
      ],
    };
  }
  return {
    model: { values },
    frames: [
      heapFrame(
        values,
        [0],
        "heap-dual-peek",
        "Peek / root",
        `${values[0]} is the minimum at index 0, in both the array view and the tree root. Peek reads only the root: O(1) time and no swaps.`,
        "return heap[0]",
        "O(1) peek",
        { comparisons: 0, swaps: 0 },
      ),
    ],
  };
}

function buildHeap(rawValues: number[], prefix: string): OperationResult {
  const working = [...rawValues];
  const frames: StepFrame[] = [];
  let comparisons = 0;
  let swaps = 0;
  let sequence = 0;
  const push = (active: number[], title: string, narration: string, pseudocode: string, complexityText: string) => {
    sequence += 1;
    frames.push(
      heapFrame(working, active, `${prefix}-${sequence}`, title, narration, pseudocode, complexityText, {
        comparisons,
        swaps,
      }),
    );
  };
  push(
    [],
    "Build-heap / input",
    `Input array [${working.join(", ")}] in 0-based layout. It is not yet a min-heap. Bottom-up build starts at the last parent index floor(n/2) - 1 = ${Math.floor(working.length / 2) - 1} and sifts down toward index 0.`,
    "for i from floor(n / 2) - 1 down to 0: siftDown(i)",
    "O(n) build-heap",
  );
  for (let start = Math.floor(working.length / 2) - 1; start >= 0; start -= 1) {
    push(
      [start],
      "Build-heap / inspect parent",
      `Sift down from index ${start} (${working[start]}). Its children are indices ${start * 2 + 1} and ${start * 2 + 2}.`,
      `siftDown(${start})`,
      "O(n) build-heap · each sift O(log n) worst case",
    );
    let index = start;
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      if (left >= working.length) break;
      let smallest = index;
      comparisons += 1;
      if (working[left] < working[smallest]) smallest = left;
      if (right < working.length) {
        comparisons += 1;
        if (working[right] < working[smallest]) smallest = right;
      }
      if (smallest === index) break;
      const moving = working[index];
      [working[index], working[smallest]] = [working[smallest], working[index]];
      swaps += 1;
      push(
        [index, smallest],
        "Build-heap / sift down",
        `${moving} at index ${index} is larger than the smaller child ${working[index]} at index ${smallest}; swap them and continue from index ${smallest}.`,
        `swap(${index}, ${smallest}); i <- ${smallest}`,
        "O(n) build-heap · each sift O(log n) worst case",
      );
      index = smallest;
    }
  }
  push(
    [],
    "Build-heap / complete",
    `Min-heap built in O(n) using ${comparisons} comparison${comparisons === 1 ? "" : "s"} and ${swaps} swap${swaps === 1 ? "" : "s"}. Why not O(n log n): half the nodes are leaves and need no sift; summing each node's sift height over the levels gives n/2·0 + n/4·1 + n/8·2 + … < 2n, whereas n separate inserts would each climb up to log n levels. The array is partially ordered, not sorted.`,
    "verify parent(i) <= children; build-heap is O(n) by the level sum",
    "O(n) build-heap",
  );
  return { model: { values: working }, frames };
}

function siftUpCounted(heap: number[], index: number, isBetter: (a: number, b: number) => boolean): { comparisons: number; swaps: number; finalIndex: number } {
  let comparisons = 0;
  let swaps = 0;
  let current = index;
  while (current > 0) {
    const parent = Math.floor((current - 1) / 2);
    comparisons += 1;
    if (!isBetter(heap[current], heap[parent])) break;
    [heap[parent], heap[current]] = [heap[current], heap[parent]];
    swaps += 1;
    current = parent;
  }
  return { comparisons, swaps, finalIndex: current };
}

function siftDownCounted(heap: number[], index: number, isBetter: (a: number, b: number) => boolean): { comparisons: number; swaps: number; finalIndex: number } {
  let comparisons = 0;
  let swaps = 0;
  let current = index;
  while (true) {
    const left = current * 2 + 1;
    const right = left + 1;
    if (left >= heap.length) break;
    let best = current;
    comparisons += 1;
    if (isBetter(heap[left], heap[best])) best = left;
    if (right < heap.length) {
      comparisons += 1;
      if (isBetter(heap[right], heap[best])) best = right;
    }
    if (best === current) break;
    [heap[current], heap[best]] = [heap[best], heap[current]];
    swaps += 1;
    current = best;
  }
  return { comparisons, swaps, finalIndex: current };
}

function parseTopK(raw: string): { k: number; values: number[] } | { error: string } {
  const parts = raw.split("|");
  if (parts.length !== 2) return { error: "Use the form: K | comma-separated values, for example 3 | 5, 1, 9, 3, 7." };
  const kParsed = parseLeadingInt(parts[0]);
  if (!kParsed.ok) return { error: kParsed.reason };
  if (kParsed.value < 1) return { error: "K must be a positive integer." };
  const list = parseNumberList(parts[1], MAX_HEAP_STREAM_VALUES, "stream");
  if (!list.ok) return { error: list.reason };
  if (kParsed.value > list.values.length) return { error: `K = ${kParsed.value} is larger than the ${list.values.length} streamed values.` };
  return { k: kParsed.value, values: list.values };
}

function topKRun(model: HeapModel, raw: string): OperationResult {
  const parsed = parseTopK(raw);
  if ("error" in parsed) {
    return {
      model,
      frames: [
        heldFrame(
          "heap-dual-topk-invalid",
          "Top-K / held",
          `Invalid input. ${parsed.error}`,
          "require K | values (up to 16 values)",
          ...heapScene(model.values),
          { array: model.values.map(String), counts: { comparisons: 0, swaps: 0 } },
        ),
      ],
    };
  }
  const { k, values: stream } = parsed;
  const heap: number[] = [];
  const frames: StepFrame[] = [];
  let comparisons = 0;
  let swaps = 0;
  let sequence = 0;
  const streamPanel = (activeIndex: number) => ({
    label: "Stream (incoming highlighted)",
    values: stream.map(String),
    activeIndices: [activeIndex],
  });
  const resultPanel = (): { label: string; values: string[] } => ({
    label: "Top k (largest, final sorted)",
    values: heap.length === k ? [...heap].sort((a, b) => b - a).map(String) : [],
  });
  frames.push(
    heapFrame(heap, [], "topk-0", "Top-K / begin", `Maintain a min-heap of the ${k} largest values seen so far. Its root is the smallest of the kept values, so a new value only enters if it beats that root.`, "for each x in stream: keep K largest", "O(n log k) time · O(k) space", {
      comparisons,
      swaps,
      extraPanels: [streamPanel(0), resultPanel()],
    }),
  );
  stream.forEach((value, index) => {
    if (heap.length < k) {
      heap.push(value);
      const stats = siftUpCounted(heap, heap.length - 1, (a, b) => a < b);
      comparisons += stats.comparisons;
      swaps += stats.swaps;
      sequence += 1;
      const payloadFrames = frames;
      const frame = heapFrame(heap, [stats.finalIndex], `topk-${sequence}`, "Top-K / fill heap", `${value} fills slot ${heap.length - 1} of ${k}; sift up keeps the min-heap order (${stats.comparisons} comparison${stats.comparisons === 1 ? "" : "s"}, ${stats.swaps} swap${stats.swaps === 1 ? "" : "s"}).`, "heap.push(x); siftUp()", "O(log k) for this value", {
        comparisons,
        swaps,
        extraPanels: [streamPanel(index), resultPanel()],
      });
      payloadFrames.push(frame);
      return;
    }
    comparisons += 1;
    if (value <= heap[0]) {
      sequence += 1;
      frames.push(
        heapFrame(heap, [0], `topk-${sequence}`, "Top-K / discard", `${value} ≤ the smallest kept value ${heap[0]}, so it cannot be among the ${k} largest; discard it.`, "if x <= heap[0]: skip", "O(1) for this value", {
          comparisons,
          swaps,
          extraPanels: [streamPanel(index), resultPanel()],
        }),
      );
      return;
    }
    const previousRoot = heap[0];
    heap[0] = value;
    const stats = siftDownCounted(heap, 0, (a, b) => a < b);
    comparisons += stats.comparisons;
    swaps += stats.swaps;
    sequence += 1;
    const placedAt = stats.finalIndex;
    frames.push(
      heapFrame(heap, [placedAt], `topk-${sequence}`, "Top-K / replace root", `${value} > ${previousRoot}, so it replaces the root and ${previousRoot} is evicted. Sift down used ${stats.comparisons} comparison${stats.comparisons === 1 ? "" : "s"} and ${stats.swaps} swap${stats.swaps === 1 ? "" : "s"} to restore the min-heap. The root is now the cutoff ${heap[0]}.`, "heap[0] <- x; siftDown(0)", "O(log k) for this value", {
        comparisons,
        swaps,
        extraPanels: [streamPanel(index), resultPanel()],
      }),
    );
  });
  const sorted = [...heap].sort((a, b) => b - a);
  sequence += 1;
  frames.push(
    heapFrame(heap, [0], `topk-${sequence}`, "Top-K / complete", `Top ${k} largest in descending order: [${sorted.join(", ")}]. The final min-heap root ${heap.length ? heap[0] : "-"} is the cutoff (k-th largest). Total work is O(n log k) with O(k) space; the playground heap is unchanged because this demo streamed its own input.`, "return sorted(top heap values)", "O(n log k) time · O(k) space", {
      comparisons,
      swaps,
      extraPanels: [streamPanel(stream.length - 1), resultPanel()],
    }),
  );
  return { model, frames };
}

function medianRun(model: HeapModel, raw: string): OperationResult {
  const list = parseNumberList(raw, MAX_HEAP_STREAM_VALUES, "median");
  if (!list.ok) {
    return {
      model,
      frames: [
        heldFrame(
          "heap-dual-median-invalid",
          "Running median / held",
          `Invalid input. ${list.reason}`,
          "require 1–16 integer values",
          ...heapScene(model.values),
          { array: model.values.map(String), counts: { comparisons: 0, swaps: 0 } },
        ),
      ],
    };
  }
  const values = list.values;
  // lower is a max-heap (stored directly, heapScene works for any ordering),
  // upper is a min-heap. Invariants after every insert:
  //   1. lower.length === upper.length or lower.length === upper.length + 1
  //   2. every lower value <= every upper value (max(lower) <= min(upper))
  const lower: number[] = [];
  const upper: number[] = [];
  const frames: StepFrame[] = [];
  let comparisons = 0;
  let swaps = 0;
  let sequence = 0;
  const medianValue = (): string => {
    if (lower.length === 0) return "-";
    if (lower.length > upper.length) return String(lower[0]);
    const sum = lower[0] + upper[0];
    return sum % 2 === 0 ? String(sum / 2) : (sum / 2).toFixed(1);
  };
  const panels = (): Array<{ label: string; values: string[]; activeIndices?: number[] }> => [
    { label: "Lower max-heap", values: lower.map(String), activeIndices: lower.length ? [0] : [] },
    { label: "Upper min-heap", values: upper.map(String), activeIndices: upper.length ? [0] : [] },
    { label: "Running median", values: medianValue() === "-" ? [] : [medianValue()] },
  ];
  const headingPanel = (activeIndex: number) => ({
    label: "Stream (incoming highlighted)",
    values: values.map(String),
    activeIndices: [activeIndex],
  });
  const push = (active: number[], title: string, narration: string, pseudocode: string) => {
    sequence += 1;
    frames.push(
      heapFrame(lower, active, `median-${sequence}`, title, narration, pseudocode, "O(log n) per insertion · O(n) space", {
        comparisons,
        swaps,
        extraPanels: [headingPanel(Math.min(sequence - 1, values.length - 1)), ...panels()],
      }),
    );
  };
  frames.push(
    heapFrame(lower, [], "median-0", "Running median / begin", "Keep the lower half in a max-heap and the upper half in a min-heap. After every insert: sizes differ by at most one (lower holds the extra element when n is odd), and max(lower) ≤ min(upper). The median is lower's root when n is odd, or the average of both roots when n is even.", "lower = max-heap; upper = min-heap", "O(log n) per insertion · O(n) space", {
      comparisons,
      swaps,
      extraPanels: [headingPanel(0), ...panels()],
    }),
  );
  values.forEach((value, index) => {
    let side: "lower" | "upper";
    if (lower.length === 0) {
      side = "lower";
      comparisons += 0;
    } else {
      comparisons += 1;
      side = value <= lower[0] ? "lower" : "upper";
    }
    if (side === "lower") {
      lower.push(value);
      const stats = siftUpCounted(lower, lower.length - 1, (a, b) => a > b);
      comparisons += stats.comparisons;
      swaps += stats.swaps;
    } else {
      upper.push(value);
      const stats = siftUpCounted(upper, upper.length - 1, (a, b) => a < b);
      comparisons += stats.comparisons;
      swaps += stats.swaps;
    }
    let rebalanced = "";
    if (lower.length > upper.length + 1) {
      const moved = lower[0];
      lower[0] = lower[lower.length - 1];
      lower.pop();
      const down = siftDownCounted(lower, 0, (a, b) => a > b);
      comparisons += down.comparisons;
      swaps += down.swaps;
      upper.push(moved);
      const up = siftUpCounted(upper, upper.length - 1, (a, b) => a < b);
      comparisons += up.comparisons;
      swaps += up.swaps;
      rebalanced = ` Moved ${moved} from lower to upper to restore the size invariant.`;
    } else if (upper.length > lower.length) {
      const moved = upper[0];
      upper[0] = upper[upper.length - 1];
      upper.pop();
      const down = siftDownCounted(upper, 0, (a, b) => a < b);
      comparisons += down.comparisons;
      swaps += down.swaps;
      lower.push(moved);
      const up = siftUpCounted(lower, lower.length - 1, (a, b) => a > b);
      comparisons += up.comparisons;
      swaps += up.swaps;
      rebalanced = ` Moved ${moved} from upper to lower to restore the size invariant.`;
    }
    push(
      [0],
      "Running median / insert",
      `Insert ${value} into ${side === "lower" ? "the lower max-heap" : "the upper min-heap"}.${rebalanced} Sizes: lower ${lower.length}, upper ${upper.length}; ordering holds: max(lower)=${lower[0]} ≤ min(upper)=${upper.length ? upper[0] : "-"}. Median after ${index + 1} value${index + 1 === 1 ? "" : "s"}: ${medianValue()}.`,
      "push; rebalance sizes; median = root(lower) or average of roots",
    );
  });
  const sorted = [...values].sort((a, b) => a - b);
  const finalMedian = values.length % 2 === 1 ? sorted[(values.length - 1) / 2] : (sorted[values.length / 2 - 1] + sorted[values.length / 2]) / 2;
  sequence += 1;
  frames.push(
    heapFrame(lower, [], `median-${sequence}`, "Running median / complete", `Final median of [${values.join(", ")}] is ${finalMedian}; check against the sorted list [${sorted.join(", ")}]. Both invariants held after every insert. Total ${comparisons} comparison${comparisons === 1 ? "" : "s"} and ${swaps} swap${swaps === 1 ? "" : "s"}; the playground heap is unchanged because this demo streamed its own input.`, "verify sizes and max(lower) <= min(upper)", "O(n log n) total · O(n) space", {
      comparisons,
      swaps,
      extraPanels: [headingPanel(values.length - 1), ...panels()],
    }),
  );
  return { model, frames };
}

function makeRun(model: HeapModel, operation: string, rawInput?: string, randomize = false): OperationResult {
  const values = model.values;
  if (operation === "insert") {
    if (values.length >= MAX_HEAP_DUAL_VALUES) {
      return {
        model,
        frames: [
          heldFrame(
            "heap-dual-insert-cap",
            "Insert / held",
            `This dual-view stage shows at most ${MAX_HEAP_DUAL_VALUES} values; the heap is already full, so the insert was not applied.`,
            `if n = ${MAX_HEAP_DUAL_VALUES}: hold`,
            ...heapScene(values),
            { array: values.map(String), counts: { comparisons: 0, swaps: 0 } },
          ),
        ],
      };
    }
    const parsed = randomize ? { ok: true as const, value: randomValue() } : parseStrictInt(rawInput);
    if (!parsed.ok) {
      return {
        model,
        frames: [
          heldFrame(
            "heap-dual-insert-invalid",
            "Insert / held",
            `Invalid input. ${parsed.reason}`,
            "require integer in ±100000",
            ...heapScene(values),
            { array: values.map(String), counts: { comparisons: 0, swaps: 0 } },
          ),
        ],
      };
    }
    const source = isMinHeap(values) ? values : (buildHeap(values, "heap-dual-normalize").model as HeapModel).values;
    const result = heapInsert(source, parsed.value, "heap-dual-insert");
    return { model: result.model, frames: result.frames };
  }
  if (operation === "extract") {
    const source = isMinHeap(values) ? values : (buildHeap(values, "heap-dual-normalize").model as HeapModel).values;
    return extractMin(source, "heap-dual-extract");
  }
  if (operation === "peek") return peekMin(values);
  if (operation === "build-heap") {
    if (rawInput && rawInput.trim()) {
      const parsed = parseNumberList(rawInput, MAX_HEAP_DUAL_VALUES, "array");
      if (!parsed.ok) {
        return {
          model,
          frames: [
            heldFrame(
              "heap-dual-build-invalid",
              "Build-heap / held",
              `Invalid input. ${parsed.reason}`,
              "provide up to 15 integers",
              ...heapScene(values),
              { array: values.map(String), counts: { comparisons: 0, swaps: 0 } },
            ),
          ],
        };
      }
      return buildHeap(parsed.values, "heap-dual-build");
    }
    if (values.length === 0) {
      return {
        model,
        frames: [
          heldFrame(
            "heap-dual-build-empty",
            "Build-heap / held",
            "Enter comma-separated integers (up to 15) to build a heap, or load a non-empty heap first.",
            "provide values",
            ...heapScene(values),
            { array: [], counts: { comparisons: 0, swaps: 0 } },
          ),
        ],
      };
    }
    return buildHeap(values, "heap-dual-build");
  }
  if (operation === "top-k") return topKRun(model, rawInput ?? "");
  return medianRun(model, rawInput ?? "");
}

function fixtureValues(): number[] {
  return [4, 10, 3, 1, 8, 7];
}

export const heapDualVisualizer: Visualizer<HeapModel> = {
  id: "heap-dual",
  label,
  short,
  description,
  complexity,
  initialModel() {
    let values = fixtureValues();
    // Quietly heapify with the same bottom-up loop so the fixture is a min-heap.
    const build = buildHeap(values, "quiet").model as HeapModel;
    values = build.values;
    return { values };
  },
  initialFrames(model): StepFrame[] {
    return [
      makeFrame(
        "heap-dual-overview",
        "Heap dual view / ready",
        "0-based min-heap: parent(i) = floor((i - 1) / 2), left child = 2i + 1, right child = 2i + 2. The same values appear in the array strip and the complete tree; the root is the minimum, but the heap is only partially ordered, not sorted.",
        "parent(i) = floor((i - 1) / 2); children 2i + 1, 2i + 2",
        "peek O(1) · insert/extract O(log n) · build-heap O(n)",
        ...heapScene(model.values),
        { array: model.values.map(String), activeIndices: [], counts: { comparisons: 0, swaps: 0 } },
      ),
    ];
  },
  operations,
  run(model, operation, input, randomize = false): OperationResult {
    return makeRun(model, operation, input, randomize);
  },
};
