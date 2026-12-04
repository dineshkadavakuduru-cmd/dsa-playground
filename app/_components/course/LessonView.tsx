"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { lessonOutline, totalLessons, type Lesson, type Module } from "@/app/_lib/content";
import { completionRatio } from "@/app/_lib/progress/store";
import { useProgress } from "@/app/_lib/progress/useProgress";
import { SearchTrigger } from "../SiteSearch";
import { useLessonNavShortcuts } from "../ShortcutProvider";
import { CodeTabs } from "./CodeTabs";
import { LessonStage, type StageFrameInfo } from "./LessonStage";
import { Practice } from "./Practice";
import { ProgressRing } from "./ProgressRing";
import { Quiz } from "./Quiz";

type AdjacentLesson = { module: Module; lesson: Lesson };

type LessonViewProps = {
  lesson: Lesson;
  module: Module;
  prev?: AdjacentLesson;
  next?: AdjacentLesson;
};

export function LessonView({ lesson, module, prev, next }: LessonViewProps) {
  const { progress, visit } = useProgress();
  const [stageInfo, setStageInfo] = useState<StageFrameInfo | null>(null);
  const outline = useMemo(() => lessonOutline(lesson), [lesson]);
  const handleFrameChange = useCallback((info: StageFrameInfo) => setStageInfo(info), []);

  useEffect(() => {
    visit(lesson.id);
  }, [lesson.id, visit]);

  const nextHref = next ? `/course/${next.module.id}/${next.lesson.id}` : undefined;
  const prevHref = prev ? `/course/${prev.module.id}/${prev.lesson.id}` : undefined;

  // `[` / `]` move between lessons from anywhere on the page (ShortcutProvider
  // ignores form fields and modifier combos).
  useLessonNavShortcuts({ prev: prevHref, next: nextHref });

  return (
    <main className="min-h-[100dvh] bg-void font-sans text-mist">
      <header className="border-b border-graphite bg-carbon/70">
        <div className="mx-auto max-w-lab px-5 py-6 md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/course/${module.id}`}
              className="inline-flex items-center font-mono text-[11px] tracking-[0.16em] text-fog transition-colors hover:text-bone max-md:min-h-11"
            >
              ← {module.title.toUpperCase()}
            </Link>
            <SearchTrigger />
          </div>
          <h1 className="mt-3 text-3xl font-medium tracking-[-0.022em] text-bone md:text-4xl">{lesson.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] text-fog">
            <span>{lesson.minutes} min</span>
            <span>Lesson {String(lesson.index + 1).padStart(2, "0")}</span>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-lab grid-cols-1 gap-6 px-5 py-8 md:px-8 md:py-12 lg:grid-cols-[210px_minmax(0,1fr)_260px]">
        <aside className="flex flex-col gap-5 md:sticky md:top-6 md:self-start">
          <h2 className="sr-only">Lesson sections</h2>
          {/* Phone: a native disclosure keeps every section reachable without a
              horizontal scroller (which was the old source of overflow). */}
          <details className="rounded-panel border border-graphite bg-carbon md:hidden">
            <summary className="flex cursor-pointer list-none items-center px-4 py-3 font-mono text-[11px] tracking-[0.14em] text-mist max-md:min-h-11">
              LESSON SECTIONS
            </summary>
            <nav aria-label="Lesson sections">
              <ol className="flex flex-col gap-1 border-t border-graphite p-2">
                {outline.map((entry) => (
                  <li key={entry.id}>
                    <a
                      href={`#${entry.id}`}
                      className="flex items-center rounded-lab px-3 py-2 font-mono text-[11px] text-fog transition-colors hover:bg-obsidian hover:text-bone max-md:min-h-11"
                    >
                      {entry.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </details>
          <nav aria-label="Lesson sections" className="hidden md:block">
            <ol className="flex flex-col gap-1">
              {outline.map((entry) => (
                <li key={entry.id}>
                  <a
                    href={`#${entry.id}`}
                    className="block whitespace-nowrap rounded-lab px-3 py-2 font-mono text-[11px] text-fog transition-colors hover:bg-obsidian hover:text-bone"
                  >
                    {entry.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <ProgressRing value={completionRatio(progress, totalLessons())} label="Course complete" size={72} />
        </aside>

        <div className="flex min-w-0 flex-col gap-12">
          <section id="hook" aria-labelledby="hook-heading">
            <h2 id="hook-heading" className="text-xl font-medium tracking-[-0.01em] text-bone">
              Why it matters
            </h2>
            <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-fog">{lesson.hook}</p>
          </section>

          {lesson.concept.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`}>
              <h2 id={`${section.id}-heading`} className="text-xl font-medium tracking-[-0.01em] text-bone">
                {section.title ?? "Concept"}
              </h2>
              {section.kind === "prose" ? (
                <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-fog">{section.body}</p>
              ) : (
                <div className="mt-4 rounded-panel border border-graphite bg-carbon p-5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog">
                    Explainer / {section.explainer}
                  </div>
                  {section.caption && (
                    <p className="mt-2 max-w-[68ch] text-[14px] leading-relaxed text-mist">{section.caption}</p>
                  )}
                </div>
              )}
            </section>
          ))}

          <section
            id={lesson.visualize.id}
            aria-labelledby={`${lesson.visualize.id}-heading`}
            className="order-first md:order-none"
          >
            <h2 id={`${lesson.visualize.id}-heading`} className="text-xl font-medium tracking-[-0.01em] text-bone">
              {lesson.visualize.title}
            </h2>
            <div className="mt-4">
              <LessonStage
                visualizer={lesson.visualize.visualizer}
                scenario={lesson.visualize.scenario}
                predict={lesson.visualize.predict}
                onFrameChange={handleFrameChange}
              />
            </div>
          </section>

          <section id={lesson.code.id} aria-labelledby={`${lesson.code.id}-heading`}>
            <h2 id={`${lesson.code.id}-heading`} className="text-xl font-medium tracking-[-0.01em] text-bone">
              {lesson.code.title}
            </h2>
            <div className="mt-4">
              <CodeTabs
                pseudocode={lesson.code.pseudocode}
                languages={lesson.code.languages}
                highlight={lesson.code.highlight}
                activeFrame={stageInfo?.index}
              />
            </div>
          </section>

          <section id={lesson.complexity.id} aria-labelledby={`${lesson.complexity.id}-heading`}>
            <h2 id={`${lesson.complexity.id}-heading`} className="text-xl font-medium tracking-[-0.01em] text-bone">
              {lesson.complexity.title}
            </h2>
            <dl className="mt-4 flex flex-col divide-y divide-graphite rounded-panel border border-graphite bg-carbon">
              {lesson.complexity.lines.map((line) => (
                <div key={line.label} className="grid gap-1 p-4 md:grid-cols-[180px_minmax(0,1fr)] md:gap-4">
                  <dt className="font-mono text-[12px] text-bone">{line.label}</dt>
                  <dd className="text-[13px] leading-relaxed text-fog">
                    <span className="font-mono text-mist">{line.value}</span> — {line.justification}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section id={lesson.pitfalls.id} aria-labelledby={`${lesson.pitfalls.id}-heading`}>
            <h2 id={`${lesson.pitfalls.id}-heading`} className="text-xl font-medium tracking-[-0.01em] text-bone">
              {lesson.pitfalls.title}
            </h2>
            <ul className="mt-4 flex flex-col gap-2">
              {lesson.pitfalls.items.map((item) => (
                <li key={item} className="flex gap-3 text-[14px] leading-relaxed text-fog">
                  <span aria-hidden="true" className="font-mono text-coral">
                    !
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section id={lesson.practice.id} aria-labelledby={`${lesson.practice.id}-heading`}>
            <h2 id={`${lesson.practice.id}-heading`} className="text-xl font-medium tracking-[-0.01em] text-bone">
              {lesson.practice.title}
            </h2>
            <div className="mt-4">
              <Practice exercises={lesson.practice.exercises} />
            </div>
          </section>

          <section id={lesson.quiz.id} aria-labelledby={`${lesson.quiz.id}-heading`}>
            <h2 id={`${lesson.quiz.id}-heading`} className="text-xl font-medium tracking-[-0.01em] text-bone">
              {lesson.quiz.title}
            </h2>
            <div className="mt-4">
              <Quiz
                lessonId={lesson.id}
                questions={lesson.quiz.questions}
                nextHref={nextHref}
                nextLabel={next?.lesson.title}
              />
            </div>
          </section>

          <section id={lesson.problems.id} aria-labelledby={`${lesson.problems.id}-heading`}>
            <h2 id={`${lesson.problems.id}-heading`} className="text-xl font-medium tracking-[-0.01em] text-bone">
              {lesson.problems.title}
            </h2>
            <ul className="mt-4 flex flex-col gap-2">
              {lesson.problems.problems.map((problem) => (
                <li key={problem.url}>
                  <a
                    href={problem.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-graphite bg-carbon p-4 transition-colors hover:border-mist"
                  >
                    <span className="text-[14px] text-bone">{problem.title}</span>
                    <span className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.12em] text-fog">
                      <span>{problem.pattern}</span>
                      <span className="text-mist">{problem.difficulty}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section id={lesson.recap.id} aria-labelledby={`${lesson.recap.id}-heading`}>
            <h2 id={`${lesson.recap.id}-heading`} className="text-xl font-medium tracking-[-0.01em] text-bone">
              {lesson.recap.title}
            </h2>
            <ul className="mt-4 flex flex-col gap-2">
              {lesson.recap.points.map((point) => (
                <li key={point} className="flex gap-3 text-[14px] leading-relaxed text-fog">
                  <span aria-hidden="true" className="text-pulse">
                    ✓
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <nav aria-label="Lesson navigation" className="mt-6 flex flex-wrap items-center justify-between gap-3">
              {prev ? (
                <Link
                  href={`/course/${prev.module.id}/${prev.lesson.id}`}
                  className="inline-flex items-center rounded-lab border border-graphite px-3 py-2 font-mono text-[11px] text-mist transition-all hover:border-mist hover:text-bone max-md:min-h-11"
                >
                  ← {prev.lesson.title.toUpperCase()}
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link
                  href={`/course/${next.module.id}/${next.lesson.id}`}
                  className="inline-flex items-center rounded-lab border border-graphite px-3 py-2 font-mono text-[11px] text-mist transition-all hover:border-mist hover:text-bone max-md:min-h-11"
                >
                  {next.lesson.title.toUpperCase()} →
                </Link>
              )}
            </nav>
          </section>
        </div>

        <aside className="md:sticky md:top-6 md:self-start" aria-label="Stage narration rail">
          <h2 className="text-[13px] font-medium tracking-[-0.01em] text-bone">Stage narration</h2>
          <div
            className="mt-3 rounded-panel border-l-2 border-accent bg-carbon p-4"
            aria-live="polite"
            aria-atomic="true"
          >
            {stageInfo ? (
              <>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                  Frame {stageInfo.index + 1} / {stageInfo.total}
                </div>
                <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-fog">{stageInfo.title}</div>
                <p className="mt-2 text-[13px] leading-relaxed text-bone">{stageInfo.narration}</p>
                <code className="mt-3 block font-mono text-[11px] leading-relaxed text-fog">{stageInfo.pseudocode}</code>
              </>
            ) : (
              <p className="text-[13px] leading-relaxed text-fog">
                The stage reports its narration here as you step through the frames.
              </p>
            )}
          </div>
          {stageInfo && (
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-graphite pt-4">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog">Complexity</span>
              <span className="text-right font-mono text-[12px] text-mist">{stageInfo.complexity}</span>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
