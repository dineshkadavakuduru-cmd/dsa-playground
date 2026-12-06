import { ringVisualizer } from "./ring-buffer";

export const circularQueueVisualizer = ringVisualizer("circular-queue", {
  slots: [null, null, 12, 7, 19], head: 2, size: 3,
});
