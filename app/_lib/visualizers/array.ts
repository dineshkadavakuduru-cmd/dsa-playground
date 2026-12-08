import type { OperationResult, SceneNode, StepFrame, Visualizer } from "./types";
import {
  makeFrame,
  nodeId,
  parseStrictInt,
  randomValue,
  type ArrayModel,
  type ParsedInt,
} from "./shared";
import { MANIFEST } from "./manifest";

const { label, short, description, complexity, operations } = MANIFEST.array;

// Indexed array visualizer. Cells sit in one horizontal row on the X axis: the
// value is the label, the index is the detail. Every operation is pure and
// deterministic, so the same model and input always produce the same frames.

const ROW_SPACING = 1.6;
const WINDOW_SIZE = 3;

function arrayNodes(
  values: number[],
  activeIndices: number[] = [],
  visitedIndices: number[] = [],
): SceneNode[] {
  const center = (values.length - 1) / 2;
  return values.map((value, index) => ({
    id: nodeId(index),
    label: String(value),
    detail: String(index),
    position: { x: (index - center) * ROW_SPACING, y: 0, z: 0 },
    shape: "box" as const,
    active: activeIndices.includes(index),
    visited: visitedIndices.includes(index),
  }));
}

function range(count: number, from = 0): number[] {
  return Array.from({ length: count }, (_, offset) => from + offset);
}

// Narration is capped at two sentences, so an input error is reported with only
// the first sentence of the shared parser's reason.
function firstSentence(text: string): string {
  return text.split(/[.!?]/)[0].trim();
}

function accessFrames(model: ArrayModel, rawInput: string | undefined, randomize: boolean, direct: boolean): OperationResult {
  const values = model.values;
  const parsed: ParsedInt = randomize
    ? { ok: true, value: values.length ? Math.floor(Math.random() * values.length) : 0 }
    : parseStrictInt(rawInput);
  if (!parsed.ok) {
    return {
      model,
      frames: [
        makeFrame(
          "array-access-invalid",
          "Access / held",
          `Invalid input. ${firstSentence(parsed.reason)}`,
          "require an index in [0, n - 1]",
          "O(1)",
          arrayNodes(values),
        ),
      ],
    };
  }
  const target = parsed.value;
  if (target < 0 || target >= values.length) {
    return {
      model,
      frames: [
        makeFrame(
          "array-access-out-of-range",
          "Access / held",
          `Index ${target} is outside the valid range 0 to ${values.length - 1}. The array is unchanged.`,
          "require 0 <= index < n",
          "O(1)",
          arrayNodes(values),
        ),
      ],
    };
  }
  if (direct) {
    return {
      model,
      frames: [
        makeFrame(
          "array-index-address",
          "Direct index / address",
          `Compute the address of slot ${target} from the base and slot width. No array elements have been read.`,
          `address <- base + ${target} * cellSize`,
          "O(1)",
          arrayNodes(values),
        ),
        makeFrame(
          "array-index-read",
          "Direct index / read",
          `Read slot ${target} at the computed address to get ${values[target]}. Only the highlighted element slot is read.`,
          "return memory[address]",
          "O(1)",
          arrayNodes(values, [target]),
        ),
      ],
    };
  }
  const frames: StepFrame[] = [];
  for (let step = 0; step <= target; step += 1) {
    const found = step === target;
    frames.push(
      makeFrame(
        `array-access-${step}`,
        found ? `Access / found [${target}]` : `Access / step ${step}`,
        found
          ? `Index ${target} holds ${values[target]}. A linear walk from the start took ${target + 1} steps.`
          : `Walk from the start: index ${step} holds ${values[step]}, which is not the target ${target} yet.`,
        found ? `return array[${target}]` : `i <- ${step}`,
        "O(n) linear walk",
        arrayNodes(values, [step], range(step)),
      ),
    );
  }
  return { model, frames };
}

function appendFrames(model: ArrayModel, rawInput: string | undefined, randomize: boolean): OperationResult {
  const parsed: ParsedInt = randomize ? { ok: true, value: randomValue() } : parseStrictInt(rawInput);
  if (!parsed.ok) {
    return {
      model,
      frames: [
        makeFrame(
          "array-append-invalid",
          "Append / held",
          `Invalid input. ${firstSentence(parsed.reason)}`,
          "require an integer in ±100000",
          "O(1)",
          arrayNodes(model.values),
        ),
      ],
    };
  }
  const values = [...model.values, parsed.value];
  const lastIndex = values.length - 1;
  const approach =
    model.values.length === 0
      ? "The array is empty, so the new cell becomes index 0."
      : `The array currently ends at index ${model.values.length - 1}. A new cell is placed after it.`;
  return {
    model: { values },
    frames: [
      makeFrame(
        "array-append-approach",
        "Append / approach",
        approach,
        "n <- length(array)",
        "O(1) amortized",
        arrayNodes(model.values),
      ),
      makeFrame(
        "array-append-settle",
        "Append / settle",
        `${parsed.value} is written into the new last cell at index ${lastIndex}. Reading it later is a direct index access.`,
        `array[${lastIndex}] <- ${parsed.value}`,
        "O(1) amortized",
        arrayNodes(values, [lastIndex]),
      ),
    ],
  };
}

// The pairs of (left, right) pointer positions the two-pointer sweep visits.
// Exported logic stays local; the reference implementation lives in the tests.
function twoPointerPairs(length: number): Array<[number, number]> {
  const pairs: Array<[number, number]> = [];
  let left = 0;
  let right = length - 1;
  while (left <= right) {
    pairs.push([left, right]);
    left += 1;
    right -= 1;
  }
  return pairs;
}

function twoPointersFrames(model: ArrayModel): StepFrame[] {
  const values = model.values;
  if (!values.length) {
    return [
      makeFrame(
        "array-two-pointers-empty",
        "Two pointers / empty",
        "The array is empty, so there is nothing for the pointers to walk.",
        "left <- 0    right <- n - 1",
        "O(n)",
        arrayNodes(values),
      ),
    ];
  }
  return twoPointerPairs(values.length).map(([left, right], step) => {
    const meeting = left === right;
    const visited = [...range(left), ...range(values.length - right - 1, right + 1)];
    return makeFrame(
      `array-two-pointers-${step}`,
      meeting ? `Two pointers / meet [${left}]` : `Two pointers / step ${step}`,
      meeting
        ? `Both pointers meet at index ${left}, holding ${values[left]}. Every cell has now been reached from one side.`
        : `Left points at index ${left} (${values[left]}) and right points at index ${right} (${values[right]}). Each pointer moves one step inward.`,
      meeting ? `left == right == ${left}` : `left <- ${left}    right <- ${right}`,
      "O(n)",
      arrayNodes(values, meeting ? [left] : [left, right], visited),
    );
  });
}

// The start index of every window position for a fixed window size.
function windowStarts(length: number, size: number): number[] {
  if (length < size) return [];
  const starts: number[] = [];
  for (let start = 0; start + size <= length; start += 1) starts.push(start);
  return starts;
}

function windowFrames(model: ArrayModel): StepFrame[] {
  const values = model.values;
  const starts = windowStarts(values.length, WINDOW_SIZE);
  if (!starts.length) {
    return [
      makeFrame(
        "array-window-small",
        "Window / too small",
        `A window of size ${WINDOW_SIZE} needs at least ${WINDOW_SIZE} cells, but this array has only ${values.length}.`,
        `require n >= ${WINDOW_SIZE}`,
        "O(n)",
        arrayNodes(values),
      ),
    ];
  }
  let sum = values.slice(0, WINDOW_SIZE).reduce((total, value) => total + value, 0);
  let best = sum;
  return starts.map((start, step) => {
    const inWindow = range(WINDOW_SIZE, start);
    const incoming = start + WINDOW_SIZE - 1;
    if (start > 0) sum += values[incoming] - values[start - 1];
    best = Math.max(best, sum);
    return makeFrame(
      `array-window-${step}`,
      `Window / start ${start}`,
      start === 0
        ? `The first ${WINDOW_SIZE} values sum to ${sum}. The best so far is ${best}.`
        : `Drop ${values[start - 1]} and add ${values[incoming]} to get ${sum}. The best so far is ${best}.`,
      start === 0 ? `sum <- a[0] + a[1] + a[2]` : `sum <- sum - a[${start - 1}] + a[${incoming}]`,
      "O(n)",
      arrayNodes(values, inWindow, range(start)),
    );
  });
}

function prefixSumFrames({ values }: ArrayModel, input = ""): StepFrame[] {
  const prefix = [0];
  const frames = [
    makeFrame(
      "array-prefix-empty",
      "Prefix / empty prefix",
      "The sum of the first zero elements is zero. This first entry lets the same subtraction formula work at the start of the array.",
      "prefix[0] <- 0",
      "O(n) total build",
      arrayNodes(prefix, [0]),
    ),
  ];

  values.forEach((value, index) => {
    const next = prefix[index] + value;
    prefix.push(next);
    frames.push(
      makeFrame(
        `array-prefix-${index + 1}`,
        `Prefix / first ${index + 1} entries`,
        `Add array[${index}] = ${value} to the previous sum ${prefix[index]}. The first ${index + 1} entries now sum to ${next}.`,
        `prefix[${index + 1}] <- prefix[${index}] + array[${index}]`,
        "O(n) total build",
        arrayNodes(prefix, [index + 1]),
      ),
    );
  });
  if (!input.trim()) return frames;
  const boundaries = input.trim().split(/\s+/).map(parseStrictInt);
  const [left, right] = boundaries;
  if (boundaries.length !== 2 || !left.ok || !right.ok || left.value < 0 || left.value > right.value || right.value > values.length) {
    frames.push(makeFrame(
      "array-prefix-invalid", "Prefix / invalid range", `Provide two indices with 0 ≤ left ≤ right ≤ ${values.length}.`,
      "require 0 <= left <= right <= n", "O(1) range check", arrayNodes(prefix),
    ));
    return frames;
  }
  const l = left.value;
  const r = right.value;
  const sum = prefix[r] - prefix[l];
  frames.push(makeFrame(
    "array-prefix-query", "Prefix / range sum", `The range from index ${l} up to but excluding ${r} sums to ${sum}. Subtract the two highlighted boundary totals.`,
    `prefix[${r}] - prefix[${l}] = ${prefix[r]} - ${prefix[l]} = ${sum}`, "O(1) query", arrayNodes(prefix, [l, r]),
  ));
  return frames;
}

function binarySearchFrames(model: ArrayModel, operation: string, input = "", randomize = false): OperationResult {
  const [rawKey, rawValues, ...rest] = input.split("|");
  const target = parseStrictInt(String(randomize ? randomValue() : rawKey));
  const parsed = rawValues === undefined || !rawValues.trim() ? [] : rawValues.trim().split(/\s+/).map(parseStrictInt);
  const values = randomize
    ? Array.from({ length: 6 }, randomValue).sort((a, b) => a - b)
    : rawValues === undefined
      ? model.values
      : parsed.flatMap((entry) => entry.ok ? [entry.value] : []);
  if (!target.ok || rest.length || values.length > 8 || parsed.some((entry) => !entry.ok) ||
      values.some((value, index) => index > 0 && value < values[index - 1])) {
    return { model, frames: [makeFrame(
      "binary-invalid", "Binary search / held",
      "Enter an integer target and up to eight integers in ascending order; use a bar to separate the target from a new array.",
      "require sorted input", "O(n) lab input validation", arrayNodes(model.values),
    )] };
  }
  const frames: StepFrame[] = [];
  const upper = operation === "upper-bound";
  let lo = 0;
  let hi = values.length;
  let comparisons = 0;
  const add = (title: string, narration: string, pseudocode: string, active: number[] = [], final = false) => {
    const nodes = arrayNodes(values, active).map((node, index) => ({
      ...node,
      ghost: !final && (index < lo || index >= hi),
      scale: { x: 0.76, y: 0.85, z: 0.85 },
      position: { ...node.position, x: node.position.x * 0.67 },
    }));
    frames.push(makeFrame(`binary-${frames.length}`, title, narration, pseudocode, "O(log n) worst-case time; O(1) extra space", nodes, [], {
      counts: { Comparisons: comparisons },
    }));
  };
  const query = operation === "binary-search" ? "the first matching index" : upper ? "the upper bound" : "the lower bound";
  add(`Binary search / [${lo}, ${hi})`,
    `Find ${query} for ${target.value}. Start with lo at zero and hi at the array length.`,
    "lo <- 0; hi <- length(a)");
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const goRight = upper ? values[mid] <= target.value : values[mid] < target.value;
    comparisons++;
    add(`Binary search / [${lo}, ${hi})`,
      `Compare index ${mid} (${values[mid]}) with ${target.value}. ${goRight ? "Keep the slots after mid." : "Make mid the exclusive right boundary."}`,
      `mid <- lo + floor((hi - lo) / 2); ${goRight ? "lo <- mid + 1" : "hi <- mid"}`, [mid]);
    if (goRight) lo = mid + 1;
    else hi = mid;
  }
  let result = lo;
  if (operation === "binary-search") {
    if (lo < values.length) {
      comparisons++;
      add("Binary search / confirm equality",
        `The first candidate is at index ${lo}. Compare its value with ${target.value} to confirm a match.`,
        "a[lo] == target", [lo]);
    }
    if (lo === values.length || values[lo] !== target.value) result = -1;
  }
  add("Binary search / result", result < 0 ? "The key is absent, so exact search returns −1."
    : `Return index ${result}${result === values.length ? ", the position just after the last element" : ""}.`,
  `return ${result}`, result >= 0 && result < values.length ? [result] : [], true);
  return { model: { values }, frames };
}

function answerSearchFrames(model: ArrayModel, input: string, randomize: boolean): OperationResult {
  const [rawHours, rawPiles, ...rest] = input.split("|");
  const hours = parseStrictInt(randomize ? "7" : rawHours);
  const parsed = rawPiles?.trim() ? rawPiles.trim().split(/\s+/).map(parseStrictInt) : [];
  const piles = randomize
    ? Array.from({ length: 4 }, () => Math.max(1, Math.abs(randomValue())))
    : parsed.flatMap((pile) => pile.ok ? [pile.value] : []);
  if (!hours.ok || hours.value < 0 || rest.length || (!randomize &&
      (rawPiles === undefined || parsed.some((pile) => !pile.ok) || piles.length > 8 || piles.some((pile) => pile < 1)))) {
    return { model, frames: [makeFrame("speed-invalid", "Speed search / held",
      "Enter an hour budget and up to eight positive pile sizes, separated by a bar.",
      "validate input", "O(n) lab validation", arrayNodes(model.values))] };
  }
  const frames: StepFrame[] = [];
  const counts = { "Feasibility tests": 0, "Pile reads": 0 };
  const emit = (title: string, narration: string, pseudocode: string, tested = false) => {
    const nodes = arrayNodes(piles).map((node) => ({
      ...node, position: { ...node.position, x: node.position.x * 0.67 },
      scale: { x: 0.76, y: 0.85, z: 0.85 },
    }));
    frames.push(makeFrame(`speed-${frames.length}`, title, narration, pseudocode,
      "O(n log(M+1)) time, where M is the largest pile; O(1) auxiliary space", nodes, [],
      { counts: { ...counts }, array: piles.map(String), arrayLabel: tested ? "Tested piles" : "Piles" }));
  };
  if (!piles.length || hours.value < piles.length) {
    emit("Speed search / no answer", "There is no answer for an empty input or when fewer hours than piles are available.", "return -1");
    return { model, frames };
  }
  let lo = 1;
  let hi = piles.reduce((largest, pile) => Math.max(largest, pile), 1);
  emit(`Speed search / [${lo}, ${hi}]`, `Find the minimum speed that fits ${hours.value} hours. The largest pile sets the feasible upper bound.`, "lo <- 1; hi <- max(piles)");
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const needed = piles.reduce((total, pile) => total + 1 + Math.floor((pile - 1) / mid), 0);
    counts["Feasibility tests"]++;
    counts["Pile reads"] += piles.length;
    const feasible = needed <= hours.value;
    emit(`Speed search / [${lo}, ${hi}]`,
      `Speed ${mid} takes ${needed} hours. ${feasible ? "Keep this feasible speed as the upper bound." : "Exclude this speed and all smaller speeds."}`,
      feasible ? "hi <- mid" : "lo <- mid + 1", true);
    if (feasible) hi = mid;
    else lo = mid + 1;
  }
  emit("Speed search / result", `The smallest feasible speed is ${lo}.`, `return ${lo}`);
  return { model: { values: piles }, frames };
}

export const arrayVisualizer: Visualizer<ArrayModel> = {
  id: "array",
  label,
  short,
  description,
  complexity,
  initialModel() {
    return { values: [5, 2, 9, 4, 7, 1] };
  },
  initialFrames(model): StepFrame[] {
    return [
      makeFrame(
        "array-overview",
        "Array / ready",
        "Each cell holds one value at a fixed index, so any cell can be read directly by position.",
        "array[i] -> value",
        arrayVisualizer.complexity,
        arrayNodes(model.values),
      ),
    ];
  },
  operations,
  run(model, operation, input, randomize = false): OperationResult {
    if (operation === "answer-search") return answerSearchFrames(model, input ?? "", randomize);
    if (["binary-search", "lower-bound", "upper-bound"].includes(operation)) {
      return binarySearchFrames(model, operation, input, randomize);
    }
    if (operation === "access" || operation === "index") {
      return accessFrames(model, input, randomize, operation === "index");
    }
    if (operation === "append") return appendFrames(model, input, randomize);
    if (operation === "two-pointers") return { model, frames: twoPointersFrames(model) };
    if (operation === "prefix-sums") return { model, frames: prefixSumFrames(model, input) };
    return { model, frames: windowFrames(model) };
  },
};
