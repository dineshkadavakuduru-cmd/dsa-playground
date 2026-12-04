"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { QuizQuestion } from "@/app/_lib/content/schema";
import { useProgress } from "@/app/_lib/progress/useProgress";

type QuizProps = {
  lessonId: string;
  questions: QuizQuestion[];
  nextHref?: string;
  nextLabel?: string;
};

export function Quiz({ lessonId, questions, nextHref, nextLabel }: QuizProps) {
  const { complete } = useProgress();
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState<Record<string, boolean>>({});
  const completedRef = useRef(false);

  const allSubmitted = questions.every((question) => submitted[question.id]);
  const score = questions.filter((question) => submitted[question.id] && selected[question.id] === question.answer).length;

  useEffect(() => {
    if (!allSubmitted || completedRef.current) return;
    completedRef.current = true;
    complete(lessonId, questions.length === 0 ? 0 : score / questions.length);
  }, [allSubmitted, complete, lessonId, questions.length, score]);

  return (
    <div className="flex flex-col gap-4">
      {questions.map((question, questionIndex) => {
        const answered = Boolean(submitted[question.id]);
        const choice = selected[question.id];
        const correct = answered && choice === question.answer;
        return (
          <fieldset
            key={question.id}
            data-testid={`quiz-${question.id}`}
            className="rounded-panel border border-graphite bg-carbon p-5"
          >
            <legend className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog">
              Question {questionIndex + 1} / {questions.length}
            </legend>
            <p className="mt-2 text-[15px] leading-relaxed text-bone">{question.prompt}</p>
            <div className="mt-4 flex flex-col gap-2">
              {question.options.map((option, optionIndex) => {
                const optionId = `${question.id}-opt-${optionIndex}`;
                const isChosen = choice === optionIndex;
                const stateClass = !answered
                  ? isChosen
                    ? "border-mist text-bone"
                    : "border-graphite text-fog hover:border-mist hover:text-bone"
                  : optionIndex === question.answer
                    ? "border-pulse/60 text-pulse"
                    : isChosen
                      ? "border-coral/60 text-coral"
                      : "border-graphite text-fog";
                return (
                  <label
                    key={optionId}
                    htmlFor={optionId}
                    className={`flex cursor-pointer items-center gap-3 rounded-lab border px-3 py-2 text-[13px] transition-colors ${stateClass}`}
                  >
                    <input
                      type="radio"
                      id={optionId}
                      name={`quiz-${question.id}`}
                      value={optionIndex}
                      checked={isChosen}
                      onChange={() => setSelected((current) => ({ ...current, [question.id]: optionIndex }))}
                      disabled={answered}
                      data-testid={`quiz-${question.id}-opt-${optionIndex}`}
                      className="quiz-radio disabled:cursor-not-allowed"
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setSubmitted((current) => ({ ...current, [question.id]: true }))}
                disabled={choice === undefined || answered}
                data-testid={`quiz-${question.id}-submit`}
                className="rounded-lab bg-accent px-3 py-2 font-mono text-[11px] font-medium tracking-[0.06em] text-void transition-all hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-35 max-md:min-h-11"
              >
                {answered ? "ANSWERED" : "CHECK ANSWER"}
              </button>
              {answered && (
                <span className={`font-mono text-[11px] ${correct ? "text-pulse" : "text-coral"}`}>
                  {correct ? "Correct" : "Not quite"}
                </span>
              )}
            </div>
            {answered && (
              <p role="status" className="mt-3 text-[13px] leading-relaxed text-fog">
                {question.explain}
              </p>
            )}
          </fieldset>
        );
      })}

      {allSubmitted && (
        <div
          data-testid="lesson-complete"
          role="status"
          className="rounded-panel border border-pulse/50 bg-pulse/5 p-5"
        >
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-pulse">Lesson complete</div>
          <p className="mt-2 text-[15px] text-bone">
            You answered {score} of {questions.length} correctly.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {nextHref && (
              <Link
                href={nextHref}
                data-testid="lesson-next"
                className="inline-flex items-center rounded-lab bg-accent px-4 py-2.5 font-mono text-[11px] font-medium tracking-[0.06em] text-void transition-all hover:brightness-110 active:translate-y-px max-md:min-h-11"
              >
                NEXT LESSON → {nextLabel ? nextLabel.toUpperCase() : ""}
              </Link>
            )}
            <Link
              href="/course"
              className="inline-flex items-center rounded-lab border border-graphite px-4 py-2.5 font-mono text-[11px] tracking-[0.06em] text-mist transition-all hover:border-mist hover:text-bone active:translate-y-px max-md:min-h-11"
            >
              BACK TO ROADMAP
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
