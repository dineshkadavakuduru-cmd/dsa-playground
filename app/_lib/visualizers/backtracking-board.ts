import { MANIFEST } from "./manifest";
import { heldFrame, makeFrame, parseStrictInt, type ArrayModel } from "./shared";
import type { SceneNode, StepFrame, Visualizer } from "./types";

const DEFAULT_SIZE = 4;
const MAX_SIZE = 8;
const FULL_TRACE_MAX_SIZE = 4;
const SAMPLE_EVENTS = 20;
const SEARCH_COMPLEXITY = "O(n · n!) time upper bound; O(n) working space";

function boardSize(model: ArrayModel): number {
  const size = model.values[0];
  return Number.isInteger(size) && size >= 1 && size <= MAX_SIZE ? size : DEFAULT_SIZE;
}

function boardNodes(n: number, queens: number[], activeId?: string, rejected = false): SceneNode[] {
  const gap = Math.min(1.42, 5.1 / Math.max(1, n - 1));
  const middle = (n - 1) / 2;
  const scale = { x: gap * 0.74, y: gap * 0.74, z: gap * 0.17 };
  return Array.from({ length: n * n }, (_, i) => {
    const row = Math.floor(i / n);
    const col = i % n;
    const id = `square-${row}-${col}`;
    const active = activeId === id;
    const queen = queens[row] === col;
    return {
      id, active, shape: "box", scale,
      label: queen ? "Q" : active && rejected ? "×" : "",
      position: { x: (col - middle) * gap, y: (middle - row) * gap, z: 0 },
      opacity: queen || active || (row + col) % 2 === 0 ? 1 : 0.45,
    };
  });
}

function queensFrames(n: number): StepFrame[] {
  const frames: StepFrame[] = [];
  const queens: number[] = [];
  const columns = new Set<number>();
  const descending = new Set<number>();
  const ascending = new Set<number>();
  let checks = 0;
  let prunes = 0;
  let solutions = 0;
  const sampled = n > FULL_TRACE_MAX_SIZE;
  const countNote = "Checks count tried squares; prunes count squares rejected for a conflict.";

  function record(
    title: string, narration: string, pseudocode: string,
    row?: number, col?: number,
  ) {
    const activeId = row === undefined ? undefined : `square-${row}-${col}`;
    frames.push(makeFrame(`n-queens-${frames.length}`, `N-Queens / ${title}`, narration, pseudocode,
      SEARCH_COMPLEXITY, boardNodes(n, queens, activeId, title === "prune"), [],
      { activeId, array: queens.map((column) => String(column + 1)), counts: { checks, prunes, solutions } }));
  }

  function event(title: string, narration: string, pseudocode: string, row?: number, col?: number) {
    if (!sampled || frames.length - 1 < SAMPLE_EVENTS || (title === "solution" && solutions === 1)) {
      record(title, narration, pseudocode, row, col);
    }
  }

  function search(row: number) {
    if (row === n) {
      solutions += 1;
      event("solution", `All ${n} queens are safe; count this board once.`, "if row == n: solutions += 1; return");
      return;
    }
    for (let col = 0; col < n; col += 1) {
      checks += 1;
      const down = row - col;
      const up = row + col;
      const conflict = columns.has(col) ? "column" : descending.has(down) || ascending.has(up) ? "diagonal" : null;
      if (conflict) {
        prunes += 1;
        event("prune", `Reject R${row + 1}C${col + 1}: a queen already occupies its ${conflict}.`,
          "if col or either diagonal is occupied: continue", row, col);
        continue;
      }
      columns.add(col);
      descending.add(down);
      ascending.add(up);
      queens.push(col);
      event("place", `Place a queen at R${row + 1}C${col + 1}, then try the next row.`,
        "mark column and diagonals; place queen; search(row + 1)", row, col);
      search(row + 1);
      queens.pop();
      columns.delete(col);
      descending.delete(down);
      ascending.delete(up);
      event("undo", `Remove the queen at R${row + 1}C${col + 1} and release its constraints.`,
        "remove queen; unmark column and diagonals", row, col);
    }
  }

  record("start", sampled
    ? `Sample: the first ${SAMPLE_EVENTS} search events and the first solution are shown for this ${n}×${n} board; the count still covers the complete search. ${countNote}`
    : `Try columns left to right, placing one queen per row. ${countNote}`, "search(0)");
  search(0);
  record("done",
    `The complete ${n}×${n} search found ${solutions} ${solutions === 1 ? "solution" : "solutions"}.${sampled ? " Intermediate search events were omitted from playback." : ""}`,
    "return solutions");
  return frames;
}

export const backtrackingBoardVisualizer: Visualizer<ArrayModel> = {
  id: "backtracking-board",
  ...MANIFEST["backtracking-board"],
  initialModel() {
    return { values: [DEFAULT_SIZE] };
  },
  initialFrames(model) {
    return [makeFrame("n-queens-ready", "N-Queens / ready",
      `Trace every search event through ${FULL_TRACE_MAX_SIZE}×${FULL_TRACE_MAX_SIZE}. Larger boards through ${MAX_SIZE}×${MAX_SIZE} show a labeled sample and still count every solution.`,
      "choose a board size", SEARCH_COMPLEXITY, boardNodes(boardSize(model), []))];
  },
  run(model, op, input, randomize = false) {
    const current = boardSize(model);
    const parsed = parseStrictInt(input.trim() || String(current));
    const n = randomize ? Math.floor(Math.random() * MAX_SIZE) + 1 : parsed.ok ? parsed.value : 0;
    if (op !== "n-queens" || n < 1 || n > MAX_SIZE) {
      const reason = op === "n-queens" ? `Enter a board size from 1 to ${MAX_SIZE}.` : "Choose the N-Queens operation.";
      return { model, frames: [heldFrame("n-queens-held", "N-Queens / held", reason, "validate input", boardNodes(current, []))] };
    }
    return { model: { values: [n] }, frames: queensFrames(n) };
  },
};
