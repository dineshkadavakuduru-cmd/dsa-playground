import { MANIFEST } from "./manifest";
import { makeFrame, nodeId, parseStrictInt, type ArrayModel } from "./shared";
import type { SceneEdge, StepFrame, Visualizer } from "./types";

const { label, short, description, complexity, operations } = MANIFEST["linked-list"];
type Link = number | null;
type PointerLabels = Record<string, Link>;
type Layout = "row" | "ring" | "doubly";

function linearLinks(length: number): Link[] {
  return Array.from({ length }, (_, i) => i + 1 < length ? i + 1 : null);
}

function frame(
  values: number[],
  next: Link[],
  id: string,
  narration: string,
  pseudocode: string,
  pointers: PointerLabels = {},
  { layout = "row", highlightOutgoing = true, algorithm = "O(n) traversal" }:
    { layout?: Layout; highlightOutgoing?: boolean; algorithm?: string } = {},
): StepFrame {
  const labels = Object.entries(pointers);
  const nodes = values.map((value, index) => {
    const roles = labels.filter(([, target]) => target === index).map(([role]) => role);
    const angle = index * 2 * Math.PI / values.length;
    return {
      id: nodeId(index),
      label: String(value),
      detail: roles.join(" · ") || `node ${index}`,
      position: layout === "ring"
        ? { x: 2.4 * Math.sin(angle), y: 2.4 * Math.cos(angle), z: 0 }
        : { x: (index - (values.length - 1) / 2) * 1.8, y: 0, z: 0 },
      shape: "box" as const,
      active: roles.length > 0,
    };
  });
  const edges = next.flatMap((target, index): SceneEdge[] => {
    if (target === null) return [];
    const outgoing: SceneEdge = {
      id: `next-${index}-${target}`, from: nodeId(index), to: nodeId(target), direction: "next",
      active: highlightOutgoing && labels.some(([, node]) => node === index) && layout !== "doubly",
    };
    if (layout !== "doubly") return [outgoing];
    return [
      outgoing,
      {
        id: `prev-${target}-${index}`, from: nodeId(target), to: nodeId(index), direction: "prev",
        active: labels.some(([, node]) => node === target),
      },
    ];
  });
  return makeFrame(`list-${id}`, `Linked list / ${id.replaceAll("-", " ")}`, narration, pseudocode, algorithm, nodes, edges);
}

function traverse(values: number[], op: "singly" | "doubly" | "circular"): StepFrame[] {
  const backwards = op === "doubly";
  const circular = op === "circular";
  const next = linearLinks(values.length);
  if (circular) next[next.length - 1] = 0;
  const layout = circular ? "ring" : backwards ? "doubly" : "row";
  const frames = values.map((_, step) => {
    const index = backwards ? values.length - 1 - step : step;
    const target = backwards ? (index > 0 ? index - 1 : null) : next[index];
    const field = backwards ? "prev" : "next";
    const narration = target === null
      ? `Visit ${values[index]}. Its ${field} is null, so the walk stops here.`
      : `Visit ${values[index]}. Follow its ${field} arrow to advance the cursor.`;
    return frame(values, next, `${op}-${step}`, narration, `node <- node.${field}`, { cursor: index }, { layout, algorithm: "Θ(n) time, O(1) extra space" });
  });
  if (circular) {
    frames.push(frame(values, next, "circular-stop", "The cursor is back at the starting node. One lap is complete.", "stop when cursor is head", { head: 0 }, { layout, highlightOutgoing: false, algorithm: "Θ(n) time, O(1) extra space" }));
  }
  return frames;
}

function reverse(values: number[]) {
  const next = linearLinks(values.length);
  const options = { algorithm: "Θ(n) reversal time, O(1) extra space" };
  const frames = [
    frame(values, next, "reverse-start", "The reversed prefix is empty. Save the current node's successor before changing its link.", "prev <- null; current <- head", { current: 0 }, options),
  ];
  let current: Link = 0;
  let prev: Link = null;
  while (current !== null) {
    const saved: Link = next[current];
    next[current] = prev;
    const target = prev === null ? "null" : `node ${prev}`;
    prev = current;
    current = saved;
    frames.push(frame(
      values, next, `reverse-${prev}`,
      `Point node ${prev}'s next link at ${target}. ${current === null ? `Node ${prev} is the new head.` : `Continue from saved node ${current}.`}`,
      "saved <- current.next; current.next <- prev; advance",
      current === null ? { head: prev } : { prev, current },
      options,
    ));
  }
  return frames;
}

function walkers(values: number[], next: Link[], detectCycle: boolean) {
  const options = { algorithm: detectCycle ? "O(n) detection time, O(1) extra space" : "Θ(n) midpoint time, O(1) extra space" };
  const instruction = detectCycle ? "Move before checking whether both cursors refer to the same node." : "Move slow once for every two hops made by fast.";
  const frames = [
    frame(values, next, "walkers-start", `Both cursors start at head. ${instruction}`, "slow <- head; fast <- head", { slow: 0, fast: 0 }, options),
  ];
  let slow = 0;
  let fast: Link = 0;
  while (fast !== null && next[fast] !== null) {
    slow = next[slow]!;
    fast = next[next[fast]!];
    const meet = detectCycle && slow === fast;
    frames.push(frame(
      values, next, `walkers-${frames.length}`,
      meet
        ? `The cursors meet at node ${slow}. A reachable cycle exists.`
        : `Slow moves to node ${slow}. Fast moves to ${fast === null ? "null" : `node ${fast}`}.`,
      meet ? "if slow is fast: return true" : "slow <- slow.next; fast <- fast.next.next",
      { slow, fast },
      options,
    ));
    if (meet) return frames;
  }
  frames.push(frame(
    values, next, "walkers-stop",
    detectCycle ? "Fast cannot take two more hops. There is no cycle." : `Fast cannot take two more hops. The middle is node ${slow}, holding ${values[slow]}.`,
    detectCycle ? "return false" : "return slow",
    { slow, fast },
    options,
  ));
  return frames;
}

export const linkedListVisualizer: Visualizer<ArrayModel> = {
  id: "linked-list", label, short, description, complexity, operations,
  initialModel() {
    return { values: [12, 7, 19, 4, 9] };
  },
  initialFrames({ values }) {
    return [frame(values, linearLinks(values.length), "ready", "Each next arrow references the successor of one node.", "node <- head", { head: values.length ? 0 : null })];
  },
  run(model, operation, input) {
    const { values } = model;
    if (!values.length) {
      return { model, frames: [frame(values, [], "empty", "The list is empty, so there are no links to follow.", "head <- null")] };
    }
    if (operation === "singly" || operation === "doubly" || operation === "circular") {
      return { model, frames: traverse(values, operation) };
    }
    if (operation === "reverse") return { model: { values: [...values].reverse() }, frames: reverse(values) };
    const next = linearLinks(values.length);
    if (operation === "cycle") {
      const entry = input?.trim() ? parseStrictInt(input) : { ok: true as const, value: Math.min(2, values.length - 1) };
      if (!entry.ok || entry.value < -1 || entry.value >= values.length) {
        return {
          model,
          frames: [frame(values, next, "invalid-cycle-entry", "Invalid cycle entry. Use −1 for no cycle or enter a valid node index.", "require -1 <= entry < n")],
        };
      }
      next[next.length - 1] = entry.value === -1 ? null : entry.value;
    }
    return { model, frames: walkers(values, next, operation === "cycle") };
  },
};
