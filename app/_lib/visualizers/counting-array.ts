import type { Visualizer } from "./types";
import type { ArrayModel } from "./shared";
import { initialSortFrame, MAX_COUNTING_RANGE, runSortOperation } from "./sorting";

export const countingArrayVisualizer: Visualizer<ArrayModel> = {
  id: "counting-array",
  label: "Counting sort",
  short: "Count",
  description: `Tally a range of at most ${MAX_COUNTING_RANGE} consecutive integer keys, then place records in stable order.`,
  complexity: "O(n + k) time and space for n items and k possible keys",
  initialModel: () => ({ values: [3, -2, 0, -2, 1, 3] }),
  initialFrames: ({ values }) => [initialSortFrame(values, "counting")],
  operations: [{
    value: "counting",
    label: "Counting sort",
    description: "Tally keys, accumulate prefix counts, then place items from right to left.",
    inputLabel: "Integer list",
    placeholder: "3, -2, 0, -2, 1, 3",
  }],
  run: (model, _operation, input, randomize) => runSortOperation(model, "counting", input, randomize),
};
