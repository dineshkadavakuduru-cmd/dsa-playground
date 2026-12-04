import { expect, test } from "@playwright/test";
import {
  BACKUP_KEY,
  STORAGE_KEY,
  completionRatio,
  emptyProgress,
  isLessonComplete,
  loadProgress,
  markLessonComplete,
  resetProgress,
  setLastPosition,
  type StorageLike,
} from "../app/_lib/progress/store";

function memory(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

test("no stored value yields empty progress", () => {
  expect(loadProgress(memory())).toEqual(emptyProgress());
});

test("progress round-trips through storage", () => {
  const store = memory();
  const saved = markLessonComplete("l1", 0.8, store, "2026-12-04T10:00:00.000Z");
  expect(loadProgress(store)).toEqual(saved);
  expect(loadProgress(store).quizScores.l1).toBe(0.8);
});

test("corrupt JSON is quarantined and reset without throwing", () => {
  const store = memory({ [STORAGE_KEY]: "{not valid json" });
  expect(() => loadProgress(store)).not.toThrow();
  expect(loadProgress(store)).toEqual(emptyProgress());
  expect(store.data[BACKUP_KEY]).toBe("{not valid json");
  expect(store.data[STORAGE_KEY]).toBeUndefined();
});

test("a version mismatch is quarantined and reset", () => {
  const store = memory({ [STORAGE_KEY]: JSON.stringify({ version: 999, completedLessons: {} }) });
  expect(loadProgress(store)).toEqual(emptyProgress());
  expect(store.data[BACKUP_KEY]).toBeDefined();
});

test("streak counts consecutive days and resets after a gap", () => {
  const store = memory();
  markLessonComplete("l1", 1, store, "2026-12-01T09:00:00.000Z");
  markLessonComplete("l2", 1, store, "2026-12-02T09:00:00.000Z");
  const three = markLessonComplete("l3", 1, store, "2026-12-03T09:00:00.000Z");
  expect(three.streak.count).toBe(3);
  const sameDay = markLessonComplete("l4", 1, store, "2026-12-03T20:00:00.000Z");
  expect(sameDay.streak.count).toBe(3);
  const afterGap = markLessonComplete("l5", 1, store, "2026-12-10T09:00:00.000Z");
  expect(afterGap.streak.count).toBe(1);
});

test("last position and completion queries", () => {
  const store = memory();
  const positioned = setLastPosition("l1", "hook", store);
  expect(positioned.lastPosition).toEqual({ lessonId: "l1", sectionId: "hook" });
  markLessonComplete("l1", 0.6, store);
  markLessonComplete("l2", 1, store);
  const loaded = loadProgress(store);
  expect(isLessonComplete(loaded, "l1")).toBe(true);
  expect(isLessonComplete(loaded, "missing")).toBe(false);
  expect(completionRatio(loaded, 4)).toBeCloseTo(0.5);
});

test("reset clears stored progress", () => {
  const store = memory();
  markLessonComplete("l1", 1, store);
  resetProgress(store);
  expect(loadProgress(store)).toEqual(emptyProgress());
});

test("scores are clamped to [0,1] and invalid progress is not persisted", () => {
  const store = memory();
  const p = markLessonComplete("l1", 5, store);
  expect(p.quizScores.l1).toBe(1);
  expect(loadProgress(store).quizScores.l1).toBe(1);
});
