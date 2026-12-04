import { z } from "zod";

// Versioned, zod-validated progress in localStorage (ADR-0005). Persisted input
// is untrusted: a corrupt value must never throw and must never wipe a user's
// ability to keep using the site — it is backed up and reset instead.

export const PROGRESS_VERSION = 1;
export const STORAGE_KEY = "dsa-course-progress";
export const BACKUP_KEY = "dsa-course-progress.backup";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const CompletedLesson = z.object({
  completedAt: z.string().min(1),
  score: z.number().min(0).max(1),
});

export const ProgressSchema = z.object({
  version: z.literal(PROGRESS_VERSION),
  completedLessons: z.record(z.string(), CompletedLesson),
  quizScores: z.record(z.string(), z.number().min(0).max(1)),
  lastPosition: z
    .object({ lessonId: z.string().min(1), sectionId: z.string().min(1).optional() })
    .nullable(),
  streak: z.object({
    count: z.number().int().nonnegative(),
    // null = never active; a date string (YYYY-MM-DD) = last active day.
    lastActiveDate: z.string().nullable(),
  }),
});

export type Progress = z.infer<typeof ProgressSchema>;

export function emptyProgress(): Progress {
  return {
    version: PROGRESS_VERSION,
    completedLessons: {},
    quizScores: {},
    lastPosition: null,
    streak: { count: 0, lastActiveDate: null },
  };
}

function getDefaultStorage(): StorageLike | null {
  try {
    const scope = globalThis as unknown as { localStorage?: StorageLike };
    return scope.localStorage ?? null;
  } catch {
    return null;
  }
}

function resolve(store?: StorageLike | null): StorageLike | null {
  return store === undefined ? getDefaultStorage() : store;
}

export function loadProgress(store?: StorageLike | null): Progress {
  const target = resolve(store);
  if (!target) return emptyProgress();
  const raw = target.getItem(STORAGE_KEY);
  if (raw == null) return emptyProgress();
  try {
    const parsed = ProgressSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
    throw new Error("progress schema mismatch");
  } catch {
    // Quarantine the bad value so it can be inspected, then start clean.
    try {
      target.setItem(BACKUP_KEY, raw);
      target.removeItem(STORAGE_KEY);
    } catch {
      /* storage may be full or unavailable; resetting in memory is enough */
    }
    return emptyProgress();
  }
}

export function saveProgress(progress: Progress, store?: StorageLike | null): void {
  const target = resolve(store);
  if (!target) return;
  const parsed = ProgressSchema.safeParse(progress);
  if (!parsed.success) return;
  try {
    target.setItem(STORAGE_KEY, JSON.stringify(parsed.data));
  } catch {
    /* ignore quota / private-mode write failures */
  }
}

function dayOf(iso: string): string {
  return iso.slice(0, 10);
}

function bumpStreak(previous: Progress["streak"], nowIso: string): Progress["streak"] {
  const today = dayOf(nowIso);
  if (previous.lastActiveDate === today) return previous;
  const yesterday = dayOf(new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString());
  const count = previous.lastActiveDate === yesterday ? previous.count + 1 : 1;
  return { count, lastActiveDate: today };
}

export function markLessonComplete(
  lessonId: string,
  score: number,
  store?: StorageLike | null,
  nowIso: string = new Date().toISOString(),
): Progress {
  const current = loadProgress(store);
  const clamped = Math.max(0, Math.min(1, score));
  const next: Progress = {
    ...current,
    completedLessons: { ...current.completedLessons, [lessonId]: { completedAt: nowIso, score: clamped } },
    quizScores: { ...current.quizScores, [lessonId]: clamped },
    streak: bumpStreak(current.streak, nowIso),
  };
  saveProgress(next, store);
  return next;
}

export function setLastPosition(
  lessonId: string,
  sectionId?: string,
  store?: StorageLike | null,
): Progress {
  const current = loadProgress(store);
  const next: Progress = { ...current, lastPosition: { lessonId, ...(sectionId ? { sectionId } : {}) } };
  saveProgress(next, store);
  return next;
}

export function resetProgress(store?: StorageLike | null): Progress {
  const next = emptyProgress();
  saveProgress(next, store);
  return next;
}

export function isLessonComplete(progress: Progress, lessonId: string): boolean {
  return Boolean(progress.completedLessons[lessonId]);
}

export function completionRatio(progress: Progress, total: number): number {
  if (total <= 0) return 0;
  return Math.min(1, Object.keys(progress.completedLessons).length / total);
}
