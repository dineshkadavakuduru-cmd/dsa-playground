import { MANIFEST } from "./manifest";
import { makeFrame, nodeId, type ArrayModel } from "./shared";
import type { Visualizer } from "./types";

const meta = MANIFEST["monotonic-stack"];

function temperatureFrame(
  values: number[],
  waits: Array<number | undefined>,
  pending: number[],
  index: number | null,
  phase: string,
  narration: string,
  pseudocode: string,
) {
  const pendingIndices = new Set(pending);
  const top = pending.at(-1);
  const nodes = values.map((value, position) => ({
    id: nodeId(position), label: String(value),
    detail: waits[position] !== undefined ? `wait ${waits[position]}`
      : top === position ? "pending · top"
        : pendingIndices.has(position) ? "pending" : `day ${position}`,
    position: { x: (position - (values.length - 1) / 2) * 1.75, y: 0, z: 0 },
    shape: "box" as const, active: index === position, visited: pendingIndices.has(position),
  }));
  return makeFrame(`warmer-${phase}`, `Next warmer day / ${phase}`, narration, pseudocode, meta.complexity, nodes);
}

function overview(values: number[]) {
  return [temperatureFrame(values, [], [], null, "ready",
    "The stack will hold indices whose next strictly warmer day has not yet appeared.", "stack <- empty")];
}

export const monotonicStackVisualizer: Visualizer<ArrayModel> = {
  id: "monotonic-stack", ...meta,
  initialModel() {
    return { values: [73, 74, 72, 72, 76] };
  },
  initialFrames({ values }) {
    return overview(values);
  },
  run(model) {
    const { values } = model;
    const frames = overview(values);
    if (!values.length) return { model, frames };
    const waits: Array<number | undefined> = [];
    const pending: number[] = [];
    values.forEach((value, index) => {
      const resolved: number[] = [];
      while (pending.length && values[pending[pending.length - 1]] < value) {
        const previous = pending.pop()!;
        waits[previous] = index - previous;
        resolved.push(previous);
      }
      pending.push(index);
      frames.push(temperatureFrame(
        values, waits, pending, index, `day ${index}`,
        resolved.length
          ? `Day ${index} reaches ${value} and resolves ${resolved.length === 1 ? "day" : "days"} ${resolved.join(", ")}. Push day ${index} onto the remaining stack.`
          : `Day ${index} reaches ${value} without resolving a pending day. Push its index onto the stack.`,
        "while top is cooler: wait[pop()] <- distance; push today",
      ));
    });
    for (const index of pending) waits[index] = 0;
    frames.push(temperatureFrame(values, waits, [], null, "finish",
      "The scan is complete. Days still in the stack have no later warmer day, so their wait is zero.", "return wait"));
    return { model, frames };
  },
};
