import type { LessonHooks, StepFrame } from "./visualizers/types";

export type { LessonHooks, StepFrame } from "./visualizers/types";

// Additive lesson affordances for a frame. Returns a NEW frame; the input frame
// is never mutated. A frame that never goes through here stays exactly as the
// engine produced it (asserted by tests/lesson-hooks.spec.ts).
export function withLesson(frame: StepFrame, hooks: LessonHooks): StepFrame {
  return { ...frame, lesson: { ...frame.lesson, ...hooks } };
}

export function withLessonAt(frames: StepFrame[], index: number, hooks: LessonHooks): StepFrame[] {
  return frames.map((frame, i) => (i === index ? withLesson(frame, hooks) : frame));
}
