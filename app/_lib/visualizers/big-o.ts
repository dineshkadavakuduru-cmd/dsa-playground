import type { OperationDefinition, OperationResult, SceneNode, StepFrame, Visualizer } from "./types";
import { makeFrame, type BigOModel } from "./shared";

// Big-O growth visualizer. Every operation is read-only: the model is just the
// current input size `n`, and the frames plot the same four formulas so a later
// operation (for example `double`) can never push the node count past the
// per-frame hard limit of 40.

type GrowthKey = "constant" | "log" | "linear" | "quadratic";

type GrowthFunction = {
  key: GrowthKey;
  label: string;
  title: string;
  pseudocode: string;
  fn: (n: number) => number;
};

const GROWTH_FUNCTIONS: GrowthFunction[] = [
  { key: "constant", label: "O(1)", title: "O(1) / constant", pseudocode: "work <- 1", fn: () => 1 },
  {
    key: "log",
    label: "O(log n)",
    title: "O(log n) / logarithmic",
    pseudocode: "work <- log2(n + 1)",
    fn: (n) => Math.max(1, Math.ceil(Math.log2(n + 1))),
  },
  { key: "linear", label: "O(n)", title: "O(n) / linear", pseudocode: "work <- n", fn: (n) => n },
  { key: "quadratic", label: "O(n^2)", title: "O(n^2) / quadratic", pseudocode: "work <- n * n", fn: (n) => n * n },
];

const X_SPAN = 7;
const Y_SPAN = 4;
const Y_MIN = -2;

function xFor(n: number, maxN: number): number {
  if (maxN <= 1) return 0;
  return ((n - (maxN + 1) / 2) / (maxN - 1)) * X_SPAN;
}

function yFor(value: number, maxValue: number): number {
  if (maxValue <= 0) return Y_MIN;
  return (value / maxValue) * Y_SPAN + Y_MIN;
}

function describeGrowth(key: GrowthKey): string {
  switch (key) {
    case "constant":
      return "the same amount of work no matter how large n gets";
    case "log":
      return "only a little more work each time n doubles";
    case "linear":
      return "work that grows in step with n";
    case "quadratic":
      return "work that grows with n squared";
  }
}

// One sphere per input size n = 1..maxN. The numeric value lives in `detail`,
// the input size in `label`, and the first point is marked active.
function curveNodes(fn: GrowthFunction, maxN: number, maxValue: number): SceneNode[] {
  const nodes: SceneNode[] = [];
  for (let n = 1; n <= maxN; n += 1) {
    const value = fn.fn(n);
    nodes.push({
      id: `big-o-${fn.key}-${n}`,
      label: `n=${n}`,
      detail: String(value),
      position: { x: xFor(n, maxN), y: yFor(value, maxValue), z: 0 },
      shape: "sphere",
      active: n === 1,
    });
  }
  return nodes;
}

function comparisonNodes(model: BigOModel): SceneNode[] {
  const maxValue = model.n * model.n;
  return GROWTH_FUNCTIONS.flatMap((fn) => curveNodes(fn, model.n, maxValue));
}

function compareFrames(model: BigOModel): StepFrame[] {
  const maxValue = model.n * model.n;
  const frames = GROWTH_FUNCTIONS.map((fn) =>
    makeFrame(
      `big-o-compare-${fn.key}`,
      fn.title,
      `${fn.label} does ${describeGrowth(fn.key)}. Each sphere marks the work at one input size n.`,
      fn.pseudocode,
      fn.label,
      curveNodes(fn, model.n, maxValue),
    ),
  );
  frames.push(
    makeFrame(
      "big-o-compare-all",
      "All functions / compare",
      "Plotted together, the four curves separate quickly as n grows. The quadratic curve dwarfs the rest.",
      "compare growth(1), growth(log n), growth(n), growth(n^2)",
      "O(1) < O(log n) < O(n) < O(n^2)",
      comparisonNodes(model),
      [],
      { camera: "graph" },
    ),
  );
  return frames;
}

// A four-node summary of the work each formula performs at a given n, placed in
// a row. The detail is the numeric result; the label is the function.
function workNodes(n: number, maxValue: number): SceneNode[] {
  return GROWTH_FUNCTIONS.map((fn, index) => {
    const value = fn.fn(n);
    return {
      id: `big-o-work-${fn.key}`,
      label: fn.label,
      detail: String(value),
      position: { x: (index - (GROWTH_FUNCTIONS.length - 1) / 2) * 2.2, y: yFor(value, maxValue), z: 0 },
      shape: "sphere" as const,
      active: index === 0,
    };
  });
}

function doubleFrames(model: BigOModel): StepFrame[] {
  const before = model.n;
  const after = model.n * 2;
  const maxValue = after * after;
  return [
    makeFrame(
      "big-o-double-before",
      "Double n / before",
      `At n = ${before}, linear work is ${before} and quadratic work is ${before * before}.`,
      "record work(n)",
      `n = ${before}`,
      workNodes(before, maxValue),
    ),
    makeFrame(
      "big-o-double-after",
      "Double n / after",
      `Doubling n to ${after} doubles linear work to ${after} but quadruples quadratic work to ${after * after}.`,
      "record work(2n)",
      `n = ${after}`,
      workNodes(after, maxValue),
    ),
  ];
}

const operations: OperationDefinition[] = [
  {
    value: "compare",
    label: "Compare",
    description: "Plot O(1), O(log n), O(n), and O(n^2) side by side.",
    inputLabel: "Value",
    placeholder: "no input needed",
  },
  {
    value: "double",
    label: "Double n",
    description: "Show how doubling the input size changes the work for each function.",
    inputLabel: "Value",
    placeholder: "no input needed",
  },
];

export const bigOVisualizer: Visualizer<BigOModel> = {
  id: "big-o",
  label: "Big-O",
  short: "Big-O",
  description: "Compare how the work of an algorithm grows as the input size n increases.",
  complexity: "O(1) < O(log n) < O(n) < O(n^2)",
  initialModel() {
    return { n: 6 };
  },
  initialFrames(model): StepFrame[] {
    return [
      makeFrame(
        "big-o-overview",
        "Big-O / growth curves",
        "Each curve shows how the work grows with the input size n. Higher curves grow faster as n increases.",
        "plot growth(n) for each function",
        bigOVisualizer.complexity,
        comparisonNodes(model),
        [],
        { camera: "graph" },
      ),
    ];
  },
  operations,
  run(model, operation): OperationResult {
    if (operation === "double") return { model, frames: doubleFrames(model) };
    return { model, frames: compareFrames(model) };
  },
};
