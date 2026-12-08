import type { Lesson } from "@/app/_lib/content/schema";

type Question = readonly [prompt: string, options: [string, string, string, string], answer: number, explain: string];
type Problem = readonly [title: string, url: string, difficulty: "easy" | "medium" | "hard", pattern: string];
type Complexity = readonly [label: string, value: string, justification: string];
type Stage = Omit<Lesson["visualize"], "id" | "kind">;
type Practice = Lesson["practice"]["exercises"];

export function highlight(
  languages: Lesson["code"]["languages"],
  frame: number,
  pseudocode: number[],
  fragments: [string, string, string],
  lengths: [number, number, number] = [1, 1, 1],
): Lesson["code"]["highlight"][number] {
  const [cpp, java, python] = (["cpp", "java", "python"] as const).map((language, index) => {
    const line = languages[language].split("\n").findIndex((text) => text.includes(fragments[index]));
    if (line < 0) throw new Error(`Missing highlight: ${fragments[index]}`);
    return Array.from({ length: lengths[index] }, (_, offset) => line + offset + 1);
  });
  return { frame, pseudocode, cpp, java, python };
}

type LessonDraft = Pick<Lesson, "id" | "index" | "title" | "minutes" | "hook"> & {
  concept: { title: string; body: string };
  stage: Stage;
  code: Pick<Lesson["code"], "pseudocode" | "languages" | "highlight">;
  complexity: Complexity[];
  pitfalls: string[];
  practice: Practice;
  quiz: [Question, Question, Question, Question, Question];
  problems: Problem[];
  recap: string[];
};

export function courseLesson(moduleId: string, draft: LessonDraft): Lesson {
  const { id, index, title, minutes, hook } = draft;
  return {
    id, moduleId, index, title, minutes, hook,
    concept: [{ kind: "prose", id: "concept", ...draft.concept }],
    visualize: { kind: "stage", id: "stage", ...draft.stage },
    code: { kind: "code", id: "code", title: "Code", ...draft.code },
    complexity: {
      kind: "complexity", id: "complexity", title: "Complexity",
      lines: draft.complexity.map(([label, value, justification]) => ({ label, value, justification })),
    },
    pitfalls: { kind: "pitfalls", id: "pitfalls", title: "Pitfalls", items: draft.pitfalls },
    practice: { kind: "practice", id: "practice", title: "Practice", exercises: draft.practice },
    quiz: {
      kind: "quiz", id: "quiz", title: "Quiz",
      questions: draft.quiz.map(([prompt, options, answer, explain], index) => ({
        id: `q${index + 1}`, prompt, options, answer, explain,
      })),
    },
    problems: {
      kind: "problems", id: "problems", title: "Problems",
      problems: draft.problems.map(([title, url, difficulty, pattern]) => ({ title, url, difficulty, pattern })),
    },
    recap: { kind: "recap", id: "recap", title: "Recap", points: draft.recap },
  };
}
