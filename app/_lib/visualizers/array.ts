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
  return starts.map((start, step) => {
    const inWindow = range(WINDOW_SIZE, start);
    const sum = inWindow.reduce((total, index) => total + values[index], 0);
    const last = step === starts.length - 1;
    return makeFrame(
      `array-window-${step}`,
      `Window / start ${start}`,
      last
        ? `The window covers indices ${start} to ${start + WINDOW_SIZE - 1}, whose values sum to ${sum}. This is the final window position.`
        : `The window covers indices ${start} to ${start + WINDOW_SIZE - 1}, whose values sum to ${sum}. Sliding right drops index ${start} and adds index ${start + WINDOW_SIZE}.`,
      `window <- [${start}, ${start + WINDOW_SIZE})`,
      "O(n)",
      arrayNodes(values, inWindow, range(start)),
    );
  });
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
    if (operation === "access" || operation === "index") {
      return accessFrames(model, input, randomize, operation === "index");
    }
    if (operation === "append") return appendFrames(model, input, randomize);
    if (operation === "two-pointers") return { model, frames: twoPointersFrames(model) };
    return { model, frames: windowFrames(model) };
  },
};
