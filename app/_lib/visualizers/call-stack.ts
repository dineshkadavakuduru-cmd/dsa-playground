import type { OperationResult, SceneNode, StepFrame, Visualizer } from "./types";
import { makeFrame, parseStrictInt, type CallStackModel, type ParsedInt } from "./shared";
import { MANIFEST } from "./manifest";

const { label, short, description, complexity, operations } = MANIFEST["call-stack"];

// Call-stack visualizer. Recursive factorial is the worked example: each
// pending call is a frame, pushed from factorial(n) down to the base case and
// then popped as return values flow back up. Frames are stacked vertically so
// index 0 (the original call) sits highest and deeper calls hang below it.

const MAX_DEPTH = 6;
const FRAME_GAP = 1.55;

function clampDepth(value: number): number {
  return Math.max(0, Math.min(MAX_DEPTH, value));
}

function factorialValue(n: number): number {
  let result = 1;
  for (let index = 2; index <= n; index += 1) result *= index;
  return result;
}

function firstSentence(text: string): string {
  return text.split(/[.!?]/)[0].trim();
}

// One node per live frame, from factorial(n) at the top down to the current
// deepest call. `detail` is the return value once that frame has computed one.
function stackNodes(n: number, deepest: number, returnValues: Map<number, number>): SceneNode[] {
  const nodes: SceneNode[] = [];
  let index = 0;
  for (let frame = n; frame >= deepest; frame -= 1) {
    const value = returnValues.get(frame);
    nodes.push({
      id: `frame-${frame}`,
      label: `factorial(${frame})`,
      detail: value === undefined ? undefined : String(value),
      position: { x: 0, y: -index * FRAME_GAP, z: 0 },
      shape: "box" as const,
      active: frame === deepest,
    });
    index += 1;
  }
  return nodes;
}

function factorialFrames(n: number): StepFrame[] {
  const frames: StepFrame[] = [];
  const returnValues = new Map<number, number>();

  for (let frame = n; frame >= 0; frame -= 1) {
    const depth = n - frame + 1;
    frames.push(
      makeFrame(
        `call-stack-push-${frame}`,
        `factorial / push factorial(${frame})`,
        `Call factorial(${frame}), pushing a frame that is now ${depth} level${depth === 1 ? "" : "s"} deep.`,
        `push factorial(${frame})`,
        "O(n) frames",
        stackNodes(n, frame, returnValues),
      ),
    );
  }

  returnValues.set(0, 1);
  frames.push(
    makeFrame(
      "call-stack-base",
      "factorial / base case",
      "factorial(0) is the base case and returns 1 without any further calls.",
      "if n == 0: return 1",
      "O(1)",
      stackNodes(n, 0, returnValues),
    ),
  );

  for (let frame = 1; frame <= n; frame += 1) {
    const value = factorialValue(frame);
    returnValues.set(frame, value);
    const final = frame === n;
    frames.push(
      makeFrame(
        `call-stack-return-${frame}`,
        `factorial / return factorial(${frame})`,
        final
          ? `factorial(${frame}) returns ${value}, the final result of the whole call stack.`
          : `factorial(${frame}) returns ${value} and its frame pops, handing ${value} back to factorial(${frame + 1}).`,
        final ? `return ${value}` : `return ${value} to factorial(${frame + 1})`,
        frame === 1 ? "O(1)" : "O(n) unwind",
        stackNodes(n, frame, returnValues),
      ),
    );
  }

  return frames;
}

function emptyStackNodes(n: number): SceneNode[] {
  return stackNodes(n, n, new Map<number, number>());
}

export const callStackVisualizer: Visualizer<CallStackModel> = {
  id: "call-stack",
  label,
  short,
  description,
  complexity,
  initialModel() {
    return { fn: "factorial", n: 5 };
  },
  initialFrames(model): StepFrame[] {
    const n = clampDepth(model.n);
    return [
      makeFrame(
        "call-stack-overview",
        "Call stack / ready",
        `Evaluating factorial(${n}) pushes one frame per pending call until it reaches the base case at factorial(0).`,
        "push factorial(n) ... factorial(0)",
        callStackVisualizer.complexity,
        stackNodes(n, n, new Map<number, number>()),
      ),
    ];
  },
  operations,
  run(model, operation, input, randomize = false): OperationResult {
    if (operation !== "factorial") return { model, frames: factorialFrames(clampDepth(model.n)) };
    const parsed: ParsedInt = randomize
      ? { ok: true, value: Math.floor(Math.random() * (MAX_DEPTH + 1)) }
      : parseStrictInt(input);
    if (!parsed.ok) {
      return {
        model,
        frames: [
          makeFrame(
            "call-stack-factorial-invalid",
            "factorial / held",
            `Invalid input. ${firstSentence(parsed.reason)}`,
            `require an integer in 0 to ${MAX_DEPTH}`,
            "O(1)",
            emptyStackNodes(clampDepth(model.n)),
          ),
        ],
      };
    }
    const n = clampDepth(parsed.value);
    return { model: { fn: "factorial", n }, frames: factorialFrames(n) };
  },
};
