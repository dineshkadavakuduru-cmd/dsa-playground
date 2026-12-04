import { z } from "zod";

// Course content schema (ADR-0003). Types are inferred from these schemas and
// the curriculum under /content is validated against them in tests and at
// render time. This module must stay free of app imports so it is trivially
// testable and reusable on both server and client.

const id = z.string().min(1).regex(/^[a-z0-9][a-z0-9-]*$/, "ids are kebab-case");

const ProseSection = z.object({
  kind: z.literal("prose"),
  id,
  title: z.string().optional(),
  body: z.string().min(1),
});

const ExplainerKind = z.enum([
  "pointer-travel",
  "big-o-curve",
  "memory-layout",
  "call-stack-flow",
]);

const ExplainerSection = z.object({
  kind: z.literal("explainer"),
  id,
  title: z.string().min(1),
  explainer: ExplainerKind,
  caption: z.string().optional(),
});

export const ConceptSection = z.discriminatedUnion("kind", [ProseSection, ExplainerSection]);

export const StageSection = z.object({
  kind: z.literal("stage"),
  id,
  title: z.string().min(1).default("Visualize"),
  // Validated against the visualizer registry by the content tests, not here,
  // so this schema stays independent of the engine.
  visualizer: z.string().min(1),
  scenario: z
    .object({ op: z.string().min(1), input: z.string().default("") })
    .optional(),
  // Optional in-stage prediction checkpoints. A matching frame index pauses
  // playback and asks the learner before they can step past it.
  predict: z
    .array(
      z.object({
        frame: z.number().int().nonnegative(),
        prompt: z.string().min(1),
        options: z.array(z.string().min(1)).min(2),
        answer: z.number().int().nonnegative(),
        explain: z.string().min(1),
      }),
    )
    .optional(),
});

export const CodeLanguage = z.enum(["cpp", "java", "python"]);

const CodeSection = z.object({
  kind: z.literal("code"),
  id,
  title: z.string().min(1).default("Code"),
  pseudocode: z.array(z.string().min(1)).min(1),
  languages: z.object({
    cpp: z.string().min(1),
    java: z.string().min(1),
    python: z.string().min(1),
  }),
  // frame index -> highlighted line numbers per language (and pseudocode).
  highlight: z
    .array(
      z.object({
        frame: z.number().int().nonnegative(),
        pseudocode: z.array(z.number().int().positive()).optional(),
        cpp: z.array(z.number().int().positive()).optional(),
        java: z.array(z.number().int().positive()).optional(),
        python: z.array(z.number().int().positive()).optional(),
      }),
    )
    .default([]),
});

const ComplexitySection = z.object({
  kind: z.literal("complexity"),
  id,
  title: z.string().min(1).default("Complexity"),
  lines: z
    .array(
      z.object({
        label: z.string().min(1),
        value: z.string().min(1),
        justification: z.string().min(1),
      }),
    )
    .min(1),
});

const PitfallsSection = z.object({
  kind: z.literal("pitfalls"),
  id,
  title: z.string().min(1).default("Pitfalls and edge cases"),
  items: z.array(z.string().min(1)).min(1),
});

export const PracticeExercise = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("predict-next-frame"),
    id,
    prompt: z.string().min(1),
    options: z.array(z.string().min(1)).min(2),
    answer: z.number().int().nonnegative(),
    explain: z.string().min(1),
  }),
  z.object({
    kind: z.literal("order-steps"),
    id,
    prompt: z.string().min(1),
    steps: z.array(z.string().min(1)).min(2),
    answer: z.array(z.number().int().nonnegative()).min(2),
  }),
  z.object({
    kind: z.literal("fill-blank"),
    id,
    prompt: z.string().min(1),
    code: z.string().min(1),
    answer: z.string().min(1),
  }),
]);

const PracticeSection = z.object({
  kind: z.literal("practice"),
  id,
  title: z.string().min(1).default("Practice"),
  exercises: z.array(PracticeExercise).min(1),
});

export const QuizQuestion = z.object({
  id,
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  answer: z.number().int().min(0).max(3),
  explain: z.string().min(1),
});

const QuizSection = z.object({
  kind: z.literal("quiz"),
  id,
  title: z.string().min(1).default("Quiz"),
  questions: z.array(QuizQuestion).length(5),
});

export const Problem = z.object({
  title: z.string().min(1),
  url: z.string().refine((v) => /^https?:\/\/\S+$/.test(v), "must be an http(s) URL"),
  difficulty: z.enum(["easy", "medium", "hard"]),
  pattern: z.string().min(1),
});

const ProblemsSection = z.object({
  kind: z.literal("problems"),
  id,
  title: z.string().min(1).default("Problems"),
  problems: z.array(Problem).min(3).max(5),
});

const RecapSection = z.object({
  kind: z.literal("recap"),
  id,
  title: z.string().min(1).default("Recap"),
  points: z.array(z.string().min(1)).min(1),
});

export const Section = z.discriminatedUnion("kind", [
  ProseSection,
  ExplainerSection,
  StageSection,
  CodeSection,
  ComplexitySection,
  PitfallsSection,
  PracticeSection,
  QuizSection,
  ProblemsSection,
  RecapSection,
]);

export const Lesson = z.object({
  id,
  moduleId: id,
  index: z.number().int().nonnegative(),
  title: z.string().min(1),
  minutes: z.number().positive().max(20),
  hook: z.string().min(1),
  concept: z.array(ConceptSection).min(1),
  visualize: StageSection,
  code: CodeSection,
  complexity: ComplexitySection,
  pitfalls: PitfallsSection,
  practice: PracticeSection,
  quiz: QuizSection,
  problems: ProblemsSection,
  recap: RecapSection,
  next: id.optional(),
});

export const Module = z
  .object({
    id,
    index: z.number().int().nonnegative(),
    title: z.string().min(1),
    blurb: z.string().min(1),
    tags: z.array(z.string().min(1)).default([]),
    lessons: z.array(Lesson).min(1),
  })
  .superRefine((mod, ctx) => {
    const seen = new Set<string>();
    for (const lesson of mod.lessons) {
      if (lesson.moduleId !== mod.id) {
        ctx.addIssue({
          code: "custom",
          message: `lesson ${lesson.id} has moduleId ${lesson.moduleId}, expected ${mod.id}`,
        });
      }
      if (seen.has(lesson.id)) {
        ctx.addIssue({ code: "custom", message: `duplicate lesson id ${lesson.id} in module ${mod.id}` });
      }
      seen.add(lesson.id);
    }
  });

export const Course = z
  .object({
    id,
    version: z.number().int().positive(),
    title: z.string().min(1),
    description: z.string().min(1),
    modules: z.array(Module).min(1),
  })
  .superRefine((course, ctx) => {
    const moduleIds = new Set<string>();
    const lessonIds = new Set<string>();
    for (const mod of course.modules) {
      if (moduleIds.has(mod.id)) ctx.addIssue({ code: "custom", message: `duplicate module id ${mod.id}` });
      moduleIds.add(mod.id);
      for (const lesson of mod.lessons) {
        if (lessonIds.has(lesson.id)) ctx.addIssue({ code: "custom", message: `duplicate lesson id ${lesson.id}` });
        lessonIds.add(lesson.id);
      }
    }
  });

export type Course = z.infer<typeof Course>;
export type Module = z.infer<typeof Module>;
export type Lesson = z.infer<typeof Lesson>;
export type Section = z.infer<typeof Section>;
export type ConceptSection = z.infer<typeof ConceptSection>;
export type StageSection = z.infer<typeof StageSection>;
export type CodeSection = z.infer<typeof Lesson>["code"];
export type PracticeExercise = z.infer<typeof PracticeExercise>;
export type QuizQuestion = z.infer<typeof QuizQuestion>;
export type Problem = z.infer<typeof Problem>;
