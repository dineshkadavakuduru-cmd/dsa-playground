"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { Module } from "@/app/_lib/content";
import { isLessonComplete } from "@/app/_lib/progress/store";
import { useProgress } from "@/app/_lib/progress/useProgress";
import { SearchTrigger } from "../SiteSearch";
import { ProgressRing } from "./ProgressRing";

export function ModuleOverview({ module }: { module: Module }) {
  const { progress } = useProgress();
  const lessons = useMemo(() => [...module.lessons].sort((a, b) => a.index - b.index), [module.lessons]);

  const done = lessons.filter((lesson) => isLessonComplete(progress, lesson.id)).length;
  const nextLesson = lessons.find((lesson) => !isLessonComplete(progress, lesson.id));

  return (
    <main className="min-h-[100dvh] bg-void font-sans text-mist">
      <header className="border-b border-graphite bg-carbon/70">
        <div className="mx-auto max-w-lab px-5 py-6 md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/course" className="font-mono text-[11px] tracking-[0.16em] text-fog transition-colors hover:text-bone">
              ← COURSE ROADMAP
            </Link>
            <SearchTrigger />
          </div>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-fog">
                Module {String(module.index + 1).padStart(2, "0")}
              </div>
              <h1 className="mt-2 text-3xl font-medium tracking-[-0.022em] text-bone md:text-4xl">{module.title}</h1>
              <p className="mt-2 max-w-[62ch] text-[14px] leading-relaxed text-fog">{module.blurb}</p>
            </div>
            <ProgressRing value={lessons.length === 0 ? 0 : done / lessons.length} label="Module complete" size={84} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-lab px-5 py-8 md:px-8 md:py-12">
        {nextLesson ? (
          <Link
            href={`/course/${module.id}/${nextLesson.id}`}
            data-testid="module-start"
            className="mb-6 inline-flex items-center gap-2 rounded-lab bg-accent px-4 py-2.5 font-mono text-[11px] font-medium tracking-[0.06em] text-void transition-all hover:brightness-110 active:translate-y-px"
          >
            {done === 0 ? "START MODULE" : "CONTINUE"} → {nextLesson.title.toUpperCase()}
          </Link>
        ) : (
          <Link
            href={`/course/${module.id}/${lessons[0].id}`}
            data-testid="module-start"
            className="mb-6 inline-flex items-center gap-2 rounded-lab border border-graphite px-4 py-2.5 font-mono text-[11px] tracking-[0.06em] text-mist transition-all hover:border-mist hover:text-bone active:translate-y-px"
          >
            REVIEW MODULE
          </Link>
        )}

        <ol className="flex flex-col gap-3">
          {lessons.map((lesson) => {
            const complete = isLessonComplete(progress, lesson.id);
            return (
              <li key={lesson.id}>
                <Link
                  href={`/course/${module.id}/${lesson.id}`}
                  data-testid={`lesson-link-${lesson.id}`}
                  className="group flex items-center justify-between gap-4 rounded-panel border border-graphite bg-carbon p-4 transition-colors hover:border-mist md:p-5"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] ${complete ? "border-pulse bg-pulse/15 text-pulse" : "border-smoke text-fog"}`}
                    >
                      {complete ? "✓" : String(lesson.index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-[15px] font-medium tracking-[-0.01em] text-bone">{lesson.title}</h2>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] text-fog">
                        <span>{lesson.minutes} min</span>
                        {complete && (
                          <span data-testid={`lesson-${lesson.id}-done`} className="text-pulse">
                            Complete
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-mist transition-transform group-hover:translate-x-1">
                    {complete ? "REVIEW →" : "OPEN →"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </main>
  );
}
