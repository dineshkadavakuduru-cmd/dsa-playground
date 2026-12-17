import { dsaCourse } from "@/content/dsa";
import { Course as CourseSchema, type Course, type Lesson, type Module } from "./schema";

export type { Course, Lesson, Module } from "./schema";
export { Course as CourseSchema } from "./schema";

let cached: Course | null = null;

// Validate once; a malformed course throws loudly in dev/test rather than
// rendering a half-broken lesson.
export function validateCourse(): Course {
  const result = CourseSchema.safeParse(dsaCourse);
  if (!result.success) {
    throw new Error(`Invalid course content:\n${JSON.stringify(result.error.issues, null, 2)}`);
  }
  return result.data;
}

export function getCourse(): Course {
  if (cached) return cached;
  cached = validateCourse();
  return cached;
}

export function getModules(): Module[] {
  return [...getCourse().modules].sort((a, b) => a.index - b.index);
}

export function getModule(moduleId: string): Module | undefined {
  return getModules().find((mod) => mod.id === moduleId);
}

export function getLesson(moduleId: string, lessonId: string): Lesson | undefined {
  return getModule(moduleId)?.lessons.find((lesson) => lesson.id === lessonId);
}

export function getOrderedLessons(): Array<{ module: Module; lesson: Lesson }> {
  const out: Array<{ module: Module; lesson: Lesson }> = [];
  for (const mod of getModules()) {
    for (const lesson of [...mod.lessons].sort((a, b) => a.index - b.index)) {
      out.push({ module: mod, lesson });
    }
  }
  return out;
}

export function lessonHref(moduleId: string, lessonId: string, sectionId?: string): string {
  const base = `/course/${moduleId}/${lessonId}`;
  return sectionId ? `${base}#${encodeURIComponent(sectionId)}` : base;
}

export function getAdjacentLessons(
  moduleId: string,
  lessonId: string,
): { prev?: { module: Module; lesson: Lesson }; next?: { module: Module; lesson: Lesson } } {
  const ordered = getOrderedLessons();
  const index = ordered.findIndex((entry) => entry.module.id === moduleId && entry.lesson.id === lessonId);
  if (index === -1) return {};
  return { prev: ordered[index - 1], next: ordered[index + 1] };
}

export type OutlineEntry = { id: string; kind: string; title: string };

// The fixed lesson order: Hook > Concept > Visualize > Code > Complexity >
// Pitfalls > Practice > Quiz > Problems > Recap.
export function lessonOutline(lesson: Lesson): OutlineEntry[] {
  return [
    { id: "hook", kind: "hook", title: "Why it matters" },
    ...lesson.concept.map((section) => ({ id: section.id, kind: section.kind, title: section.title ?? "Concept" })),
    { id: lesson.visualize.id, kind: lesson.visualize.kind, title: lesson.visualize.title },
    { id: lesson.code.id, kind: lesson.code.kind, title: lesson.code.title },
    { id: lesson.complexity.id, kind: lesson.complexity.kind, title: lesson.complexity.title },
    { id: lesson.pitfalls.id, kind: lesson.pitfalls.kind, title: lesson.pitfalls.title },
    { id: lesson.practice.id, kind: lesson.practice.kind, title: lesson.practice.title },
    { id: lesson.quiz.id, kind: lesson.quiz.kind, title: lesson.quiz.title },
    { id: lesson.problems.id, kind: lesson.problems.kind, title: lesson.problems.title },
    { id: lesson.recap.id, kind: lesson.recap.kind, title: lesson.recap.title },
  ];
}

export function totalLessons(): number {
  return getOrderedLessons().length;
}
