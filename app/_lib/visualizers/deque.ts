import { ringVisualizer } from "./ring-buffer";

export const dequeVisualizer = ringVisualizer("deque", {
  slots: [12, 7, 19, null, null], head: 0, size: 3,
});
