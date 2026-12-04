import { expect, test } from "@playwright/test";
import { withLesson, withLessonAt } from "../app/_lib/lesson-hooks";
import { createInitialModel, executeOperation } from "../app/_lib/visualizers/all";

test("withLesson adds hooks without mutating the source frame", () => {
  const { frames } = executeOperation("stack", createInitialModel("stack"), "push", "5");
  const before = JSON.parse(JSON.stringify(frames[0]));
  const hooked = withLesson(frames[0], { checkpoint: { id: "c1", label: "after push" } });
  expect(hooked.lesson?.checkpoint?.id).toBe("c1");
  expect(frames[0].lesson).toBeUndefined();
  expect(JSON.parse(JSON.stringify(frames[0]))).toEqual(before);
});

test("withLessonAt changes only the targeted frame", () => {
  const { frames } = executeOperation("stack", createInitialModel("stack"), "push", "5");
  const out = withLessonAt(frames, 1, {
    predict: { prompt: "what next?", options: ["a", "b"], answer: 0, explain: "because" },
  });
  expect(out[0].lesson).toBeUndefined();
  expect(out[1].lesson?.predict?.prompt).toBe("what next?");
  expect(frames[1].lesson).toBeUndefined();
});

test("engine frames carry no lesson hooks and serialize as before", () => {
  const { frames } = executeOperation("bst", createInitialModel("bst"), "insert", "8");
  for (const frame of frames) {
    expect(frame.lesson).toBeUndefined();
    expect("lesson" in (JSON.parse(JSON.stringify(frame)) as object)).toBe(false);
  }
});

test("merging hooks keeps earlier hooks on the same frame", () => {
  const { frames } = executeOperation("heap", createInitialModel("heap"), "insert", "3");
  const step1 = withLesson(frames[0], { checkpoint: { id: "a", label: "a" } });
  const step2 = withLesson(step1, { highlightLines: { pseudocode: [1] } });
  expect(step2.lesson?.checkpoint?.id).toBe("a");
  expect(step2.lesson?.highlightLines?.pseudocode).toEqual([1]);
});
