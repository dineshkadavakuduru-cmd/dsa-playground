import { MANIFEST } from "./manifest";
import { heldFrame, makeFrame, parseStrictInt, type ArrayModel } from "./shared";
import type { StepFrame, Visualizer } from "./types";

const MAX_LIST_SIZE = 8;
const MAX_TRACED_LIST_SIZE = 3;
const MAX_FIBONACCI = 6;
const DEFAULT_FIBONACCI = 5;

interface Call {
  label: string;
  parent?: number;
  depth: number;
  slot: number;
}

interface TraceEvent {
  title: string;
  narration: string;
  pseudocode: string;
  active: number;
  visibleCalls: number;
  counts: Record<string, number>;
  path?: string[];
}

function recursionTrace(op: string, name: string, complexity: string) {
  const calls: Call[] = [];
  const events: TraceEvent[] = [];
  const widths: number[] = [];

  function call(label: string, parent?: number) {
    const depth = parent === undefined ? 0 : calls[parent].depth + 1;
    const slot = widths[depth] ?? 0;
    widths[depth] = slot + 1;
    calls.push({ label, parent, depth, slot });
    return calls.length - 1;
  }

  function record(
    active: number, title: string, narration: string, pseudocode: string,
    counts: Record<string, number>, path?: number[],
  ) {
    events.push({ active, title, narration, pseudocode, visibleCalls: calls.length, counts, path: path?.map(String) });
  }

  function frames(): StepFrame[] {
    const yGap = Math.min(1.6, 5.4 / Math.max(1, widths.length - 1));
    return events.map((event, index) => {
      const ancestors = new Set<number>();
      for (let id = calls[event.active].parent; id !== undefined; id = calls[id].parent) ancestors.add(id);
      const visible = calls.slice(0, event.visibleCalls);
      const nodes = visible.map(({ label, depth, slot }, id) => {
        const xGap = Math.min(1.9, 7.4 / Math.max(1, widths[depth] - 1));
        const size = Math.min(0.68, 0.58 * xGap, 0.68 * yGap);
        return {
          id: `call-${id}`,
          label,
          shape: "sphere" as const,
          position: { x: (slot - (widths[depth] - 1) / 2) * xGap, y: ((widths.length - 1) / 2 - depth) * yGap, z: 0 },
          scale: { x: size, y: size, z: size },
          active: id === event.active,
          path: ancestors.has(id),
          motion: (event.title === "cache hit" && id === event.active) ? "pulse" as const : undefined,
        };
      });
      const edges = visible.flatMap(({ parent }, id) => parent === undefined ? [] : [{
        id: `edge-${id}`,
        from: `call-${parent}`,
        to: `call-${id}`,
        path: ancestors.has(id) || id === event.active,
      }]);
      return makeFrame(`${op}-${index}`, `${name} / ${event.title}`, event.narration, event.pseudocode,
        complexity, nodes, edges, { activeId: `call-${event.active}`, array: event.path,
          arrayLabel: event.path ? "Working path" : undefined, counts: event.counts });
    });
  }

  return { call, record, frames };
}

function listFrames(values: number[], op: "subsets" | "permutations"): StepFrame[] {
  const subsets = op === "subsets";
  const name = subsets ? "Subsets" : "Permutations";
  const complexity = values.length === 0 ? "Θ(1) for the empty input"
    : subsets ? "Θ(n · 2ⁿ) time for full enumeration" : "Θ(n · n!) time for full enumeration";
  if (values.length > MAX_TRACED_LIST_SIZE) {
    const outputs = subsets ? 2 ** values.length : values.reduce((total, _, index) => total * (index + 1), 1);
    return [makeFrame(`${op}-count`, `${name} / count only`,
      `Count only: ${values.length} distinct values have ${outputs} ${op}. The full tree is shown for at most ${MAX_TRACED_LIST_SIZE} values.`,
      subsets ? "2^n binary choice sequences" : "n! orderings of distinct values",
      subsets ? "Θ(1) exponentiation in the capped number range" : "Θ(n) count by multiplying n factors",
      [], [], { array: values.map(String), arrayLabel: "Input", counts: { outputs } })];
  }

  const trace = recursionTrace(op, name, complexity);
  const path: number[] = [];
  let outputs = 0;
  const root = trace.call("start");
  trace.record(root, "enter", `Start with an empty path and the input [${values.join(", ")}].`,
    subsets ? "dfs(0)" : "dfs()", { outputs }, path);

  function emit(id: number, baseCase: string) {
    outputs += 1;
    trace.record(id, "emit", `At the base case, copy [${path.join(", ")}] into the output.`,
      `${baseCase}: output.append(copy(path)); return`, { outputs }, path);
  }

  function visitSubsets(i: number, id: number) {
    if (i === values.length) {
      emit(id, "if i == n");
      return;
    }
    const value = values[i];
    path.push(value);
    const include = trace.call("+", id);
    trace.record(include, "include", `Append ${value} and recurse on the next index.`,
      "path.push(nums[i]); dfs(i + 1)", { outputs }, path);
    visitSubsets(i + 1, include);
    path.pop();
    trace.record(id, "undo", `Remove ${value} to restore this call's original path.`,
      "path.pop()", { outputs }, path);
    const exclude = trace.call("−", id);
    trace.record(exclude, "exclude", `Leave ${value} out and recurse on the next index.`,
      "dfs(i + 1)", { outputs }, path);
    visitSubsets(i + 1, exclude);
  }

  const used = new Set<number>();
  function visitPermutations(id: number) {
    if (path.length === values.length) {
      emit(id, "if length(path) == n");
      return;
    }
    for (const [i, value] of values.entries()) {
      if (used.has(i)) continue;
      used.add(i);
      path.push(value);
      const child = trace.call(`+${i + 1}`, id);
      trace.record(child, "choose", `Append ${value} from position ${i + 1}, mark that position used, and recurse.`,
        "used.add(i); path.push(nums[i]); dfs()", { outputs }, path);
      visitPermutations(child);
      path.pop();
      used.delete(i);
      trace.record(id, "undo", `Remove ${value} and free position ${i + 1} for other orderings.`,
        "path.pop(); used.delete(i)", { outputs }, path);
    }
  }

  if (subsets) visitSubsets(0, root);
  else visitPermutations(root);
  trace.record(root, "done", `Output count: ${outputs}. The working path is empty again.`,
    "return output", { outputs }, path);
  return trace.frames();
}

function fibonacciFrames(n: number, memoized: boolean): StepFrame[] {
  const op = memoized ? "fibonacci-memo" : "fibonacci-naive";
  const trace = recursionTrace(op, memoized ? "Fibonacci memo" : "Fibonacci naive", memoized ? "Θ(n) time" : "Θ(φⁿ) time");
  const memo = new Map<number, number>();
  let calls = 0;
  let cacheHits = 0;

  function visit(k: number, parent?: number): number {
    const id = trace.call(`F(${k})`, parent);
    calls += 1;
    trace.record(id, "call", `Enter F(${k}).`, "fib(n)", { calls, cacheHits });
    const cached = memo.get(k);
    if (cached !== undefined) {
      cacheHits += 1;
      trace.record(id, "cache hit", `F(${k}) is already cached as ${cached}, so this call has no children.`,
        "if n in memo: return memo[n]", { calls, cacheHits, value: cached });
      return cached;
    }
    if (k < 2) {
      if (memoized) memo.set(k, k);
      trace.record(id, "base case", `F(${k}) returns ${k} at the base case${memoized ? " and caches it" : ""}.`,
        memoized ? "if n < 2: memo[n] = n; return n" : "if n < 2: return n", { calls, cacheHits, value: k });
      return k;
    }
    const left = visit(k - 1, id);
    const right = visit(k - 2, id);
    const result = left + right;
    if (memoized) memo.set(k, result);
    trace.record(id, "return", `F(${k}) returns ${left} + ${right} = ${result}${memoized ? " and caches it" : ""}.`,
      memoized ? "memo[n] = left + right; return memo[n]" : "return left + right", { calls, cacheHits, value: result });
    return result;
  }

  visit(n);
  return trace.frames();
}

export const recursionTreeVisualizer: Visualizer<ArrayModel> = {
  id: "recursion-tree",
  ...MANIFEST["recursion-tree"],
  initialModel() {
    return { values: [1, 2, 3] };
  },
  initialFrames({ values }) {
    return [makeFrame("recursion-tree-ready", "Recursion tree / ready",
      `Trace up to ${MAX_TRACED_LIST_SIZE} distinct list values or Fibonacci from 0 to ${MAX_FIBONACCI}. Lists of ${MAX_TRACED_LIST_SIZE + 1} to ${MAX_LIST_SIZE} values show exact counts only.`,
      "choose an operation", this.complexity, [], [], { array: values.map(String) })];
  },
  run(model, op, input, randomize = false) {
    const held = (reason: string) => ({
      model,
      frames: [heldFrame("recursion-tree-held", "Recursion tree / held", reason, "validate input", [])],
    });
    if (op === "fibonacci-naive" || op === "fibonacci-memo") {
      const parsed = parseStrictInt(input.trim() || String(DEFAULT_FIBONACCI));
      const n = randomize ? Math.floor(Math.random() * (MAX_FIBONACCI + 1)) : parsed.ok ? parsed.value : -1;
      if (n < 0 || n > MAX_FIBONACCI) return held(`Enter a Fibonacci index from 0 to ${MAX_FIBONACCI}.`);
      return { model, frames: fibonacciFrames(n, op === "fibonacci-memo") };
    }
    if (op === "subsets" || op === "permutations") {
      const text = input.trim();
      let values = model.values.slice();
      if (randomize) {
        const start = Math.floor(Math.random() * 90) + 10;
        values = [start, start + 1, start + 2];
      } else if (text === "[]") {
        values = [];
      } else if (text) {
        const entries = text.split(",");
        if (entries.length > MAX_LIST_SIZE) return held(`Enter at most ${MAX_LIST_SIZE} list values.`);
        values = [];
        for (const entry of entries) {
          const parsed = parseStrictInt(entry);
          if (!parsed.ok) return held("Enter comma-separated integers, or [] for the empty list.");
          values.push(parsed.value);
        }
      }
      if (values.length > MAX_LIST_SIZE) return held(`Enter at most ${MAX_LIST_SIZE} list values.`);
      if (new Set(values).size !== values.length) return held("Use distinct values.");
      return { model: { values }, frames: listFrames(values, op) };
    }
    return held("Choose a supported recursion operation.");
  },
};
