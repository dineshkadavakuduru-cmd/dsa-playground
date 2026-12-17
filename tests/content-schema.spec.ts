import { expect, test } from "@playwright/test";
import { dsaCourse } from "../content/dsa";
import { getOrderedLessons, lessonHref, lessonOutline, validateCourse } from "../app/_lib/content";
import { Course as CourseSchema } from "../app/_lib/content/schema";
import { VISUALIZER_IDS } from "../app/_lib/visualizers/manifest";
import { loadVisualizer } from "../app/_lib/visualizers/registry";

test("lessonHref preserves an optional section hash", () => {
  expect(lessonHref("foundations", "big-o-notation")).toBe("/course/foundations/big-o-notation");
  expect(lessonHref("foundations", "big-o-notation", "quiz")).toBe(
    "/course/foundations/big-o-notation#quiz",
  );
});

test("the shipped course parses and is non-empty", () => {
  const course = validateCourse();
  expect(course.modules.length).toBeGreaterThan(0);
  expect(getOrderedLessons().length).toBeGreaterThan(0);
  expect(course.modules[0].lessons[0].quiz.questions).toHaveLength(5);
});

test("Big-O follows the introductory lesson in Module 0", () => {
  const [intro, bigO] = getOrderedLessons();
  expect(intro.lesson.id).toBe("what-is-a-data-structure");
  expect(bigO.module.index).toBe(0);
  expect(bigO.lesson).toMatchObject({ id: "big-o-notation", index: 1 });
});

test("every stage section names a visualizer that exists in the registry", () => {
  const ids = new Set<string>(VISUALIZER_IDS);
  for (const { lesson } of getOrderedLessons()) {
    expect(ids.has(lesson.visualize.visualizer)).toBe(true);
  }
});

test("stage scenarios, checkpoints and code highlights reference playable frames", async () => {
  for (const { lesson } of getOrderedLessons()) {
    const { visualizer, scenario, predict } = lesson.visualize;
    const id = VISUALIZER_IDS.find((candidate) => candidate === visualizer);
    expect(id, lesson.id).toBeDefined();
    const engine = await loadVisualizer(id!);
    const model = engine.initialModel();
    if (scenario) expect(engine.operations.map(({ value }) => value), lesson.id).toContain(scenario.op);
    const frames = scenario ? engine.run(model, scenario.op, scenario.input).frames : engine.initialFrames(model);
    for (const checkpoint of predict ?? []) {
      expect(checkpoint.frame, lesson.id).toBeLessThan(frames.length - 1);
      expect(checkpoint.answer, lesson.id).toBeLessThan(checkpoint.options.length);
    }
    for (const highlight of lesson.code.highlight) {
      expect(highlight.frame, lesson.id).toBeLessThan(frames.length);
      for (const line of highlight.pseudocode ?? []) expect(line, lesson.id).toBeLessThanOrEqual(lesson.code.pseudocode.length);
      for (const language of ["cpp", "java", "python"] as const) {
        const lines = lesson.code.languages[language].trimEnd().split("\n").length;
        for (const line of highlight[language] ?? []) expect(line, lesson.id).toBeLessThanOrEqual(lines);
      }
    }
  }
});

test("lesson outline keeps the fixed section order", () => {
  const outline = lessonOutline(getOrderedLessons()[0].lesson);
  const kinds = outline.map((entry) => entry.kind);
  expect(kinds[0]).toBe("hook");
  expect(kinds[kinds.length - 1]).toBe("recap");
  expect(kinds.filter((kind) => kind === "quiz")).toHaveLength(1);
  expect(kinds.filter((kind) => kind === "stage")).toHaveLength(1);
});

test("a lesson without exactly five quiz questions is rejected", () => {
  const broken = structuredClone(dsaCourse);
  broken.modules[0].lessons[0].quiz.questions.pop();
  expect(CourseSchema.safeParse(broken).success).toBe(false);
});

test("a course with a duplicate lesson id is rejected", () => {
  const dup = structuredClone(dsaCourse);
  dup.modules[0].lessons.push(structuredClone(dup.modules[0].lessons[0]));
  expect(CourseSchema.safeParse(dup).success).toBe(false);
});

test("a lesson whose moduleId disagrees with its module is rejected", () => {
  const broken = structuredClone(dsaCourse);
  broken.modules[0].lessons[0].moduleId = "somewhere-else";
  expect(CourseSchema.safeParse(broken).success).toBe(false);
});

test("a problem section with fewer than three problems is rejected", () => {
  const broken = structuredClone(dsaCourse);
  broken.modules[0].lessons[0].problems.problems = broken.modules[0].lessons[0].problems.problems.slice(0, 2);
  expect(CourseSchema.safeParse(broken).success).toBe(false);
});
