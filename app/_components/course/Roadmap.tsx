"use client";

import Link from "next/link";
import { useMemo } from "react";
import { getModules, type Module } from "@/app/_lib/content";
import { isLessonComplete } from "@/app/_lib/progress/store";
import { useProgress } from "@/app/_lib/progress/useProgress";
import { ProgressRing } from "./ProgressRing";

type ModuleStatus = "locked" | "in-progress" | "complete";

const STATUS_LABEL: Record<ModuleStatus, string> = {
  locked: "Locked",
  "in-progress": "In progress",
  complete: "Complete",
};

export function Roadmap() {
  const modules = useMemo(() => getModules(), []);
  const { progress } = useProgress();

  const total = modules.reduce((count, mod) => count + mod.lessons.length, 0);
  const completed = modules.reduce(
    (count, mod) => count + mod.lessons.filter((lesson) => isLessonComplete(progress, lesson.id)).length,
    0,
  );

  // A module is unlocked when it is first or the previous module is fully
  // complete. Complete wins over unlocked; everything else unlocked is
  // "in progress" until its own lessons are done.
  const statusFor = (index: number): ModuleStatus => {
    const mod = modules[index];
    if (mod.lessons.every((lesson) => isLessonComplete(progress, lesson.id))) return "complete";
    const previous = modules[index - 1];
    const unlocked = index === 0 || previous.lessons.every((lesson) => isLessonComplete(progress, lesson.id));
    return unlocked ? "in-progress" : "locked";
  };

  return (
    <main className="min-h-[100dvh] bg-void font-sans text-mist">
      <header className="border-b border-graphite bg-carbon/70">
        <div className="mx-auto flex max-w-lab flex-wrap items-center justify-between gap-4 px-5 py-6 md:px-8">
          <div>
            <Link href="/" className="font-mono text-[11px] tracking-[0.16em] text-fog transition-colors hover:text-bone">
              DSA / PLAYGROUND
            </Link>
            <h1 className="mt-2 text-3xl font-medium tracking-[-0.022em] text-bone md:text-4xl">Course roadmap</h1>
            <p className="mt-2 max-w-[58ch] text-[14px] leading-relaxed text-fog">
              Work through the modules in order. Each one unlocks when the module before it is complete.
            </p>
          </div>
          <ProgressRing value={total === 0 ? 0 : completed / total} label="Course complete" size={84} />
        </div>
      </header>

      <div className="mx-auto max-w-lab px-5 py-8 md:px-8 md:py-12">
        <ol className="flex flex-col gap-3">
          {modules.map((mod, index) => (
            <li key={mod.id}>
              <ModuleNode module={mod} index={index} status={statusFor(index)} />
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}

function ModuleNode({ module, index, status }: { module: Module; index: number; status: ModuleStatus }) {
  const locked = status === "locked";
  const statusClass =
    status === "complete"
      ? "border-pulse/60 text-pulse"
      : status === "in-progress"
        ? "border-signal/60 text-signal"
        : "border-smoke text-fog";

  const body = (
    <div className="flex w-full flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-4">
        <span className="mt-0.5 font-mono text-[11px] text-fog">{String(index + 1).padStart(2, "0")}</span>
        <div className="min-w-0">
          <h2 className="text-lg font-medium tracking-[-0.01em] text-bone">{module.title}</h2>
          <p className="mt-1 max-w-[62ch] text-[13px] leading-relaxed text-fog">{module.blurb}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] text-fog">
            <span>{module.lessons.length} lessons</span>
            <span>~{module.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0)} min</span>
            {module.tags.map((tag) => (
              <span key={tag} className="text-mist">
                #{tag}
              </span>
            ))}
          </div>
        </div>
      </div>
      <span className={`shrink-0 rounded-lab border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] ${statusClass}`}>
        {STATUS_LABEL[status]}
      </span>
    </div>
  );

  if (locked) {
    return (
      <div
        data-testid={`module-node-${module.id}`}
        data-status={status}
        aria-disabled="true"
        className="cursor-not-allowed rounded-panel border border-graphite bg-carbon/50 p-5 opacity-60"
      >
        {body}
      </div>
    );
  }

  return (
    <Link
      href={`/course/${module.id}`}
      data-testid={`module-node-${module.id}`}
      data-status={status}
      className="group block rounded-panel border border-graphite bg-carbon p-5 transition-colors hover:border-mist"
    >
      {body}
    </Link>
  );
}
