"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Lesson, Module } from "@/app/_lib/content";
import { isLessonComplete } from "@/app/_lib/progress/store";
import { useProgress } from "@/app/_lib/progress/useProgress";
import { SearchTrigger } from "../SiteSearch";
import { ProgressRing } from "./ProgressRing";

type ModuleStatus = "locked" | "in-progress" | "complete";
type RoadmapModule = Pick<Module, "id" | "title" | "blurb" | "tags"> & {
  lessons: Pick<Lesson, "id" | "minutes">[];
};

const STATUS_LABEL: Record<ModuleStatus, string> = {
  locked: "Locked",
  "in-progress": "In progress",
  complete: "Complete",
};

const UPCOMING_MODULES = [
  "Trees", "Heaps and priority queues", "Graphs", "Greedy and divide & conquer",
  "Dynamic programming", "Advanced", "Capstone",
];

const STATUS_BADGE: Record<ModuleStatus, string> = {
  complete: "border-done/60 text-done",
  "in-progress": "border-progress/60 text-progress",
  locked: "border-locked text-fog",
};

const STATUS_BORDER: Record<ModuleStatus, string> = {
  complete: "border-done/40",
  "in-progress": "border-progress/40",
  locked: "border-graphite",
};

const STATUS_MARKER: Record<ModuleStatus, string> = {
  complete: "border-done bg-done",
  "in-progress": "border-progress bg-progress",
  locked: "border-locked bg-void",
};

export function Roadmap({ modules }: { modules: RoadmapModule[] }) {
  const { progress } = useProgress();
  const listRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<HTMLDivElement>(null);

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

  // The path draws as the roadmap scrolls. Only the decorative spine and its
  // markers animate, so module text and links are always present for axe and
  // for keyboard users. Reduced motion leaves the spine at its full resting
  // height and never loads GSAP; otherwise the spine is hidden synchronously and
  // the animation is handed to the lazily-imported library after hydration.
  useEffect(() => {
    const root = listRef.current;
    const path = pathRef.current;
    if (!root || !path) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    path.style.transform = "scaleY(0)";
    let cancelled = false;
    let ctx: { revert: () => void } | undefined;
    const task = (async () => {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(() => {
        gsap.set(path, { scaleY: 0 });
        gsap.to(path, {
          scaleY: 1,
          ease: "none",
          scrollTrigger: { trigger: root, start: "top 78%", end: "bottom 62%", scrub: 0.5 },
        });
        gsap.utils.toArray<HTMLElement>(".roadmap-marker").forEach((marker) => {
          gsap.from(marker, {
            scale: 0.4,
            opacity: 0,
            duration: 0.45,
            ease: "back.out(1.8)",
            scrollTrigger: { trigger: marker, start: "top 90%", once: true },
          });
        });
      }, root);
    })();
    void task.catch(() => {
      path.style.transform = "";
    });
    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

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
          <div className="flex flex-col items-start gap-4 sm:items-end">
            <SearchTrigger />
            <ProgressRing value={total === 0 ? 0 : completed / total} label="Course complete" size={84} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-lab px-5 py-8 md:px-8 md:py-12">
        <div ref={listRef} className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-[13px] top-3 w-px bg-graphite md:left-[21px]"
          />
          <div
            ref={pathRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-[13px] top-3 w-px origin-top bg-progress md:left-[21px]"
          />
          <ol className="flex flex-col gap-3">
            {modules.map((mod, index) => {
              const status = statusFor(index);
              return (
                <li key={mod.id} className="relative pl-9 md:pl-14">
                  <span
                    aria-hidden="true"
                    className={`roadmap-marker absolute left-[7px] top-6 h-3 w-3 rounded-full border md:left-[15px] ${STATUS_MARKER[status]}`}
                  />
                  <ModuleNode module={mod} index={index} status={status} />
                </li>
              );
            })}
          </ol>
        </div>
        <section aria-labelledby="upcoming-modules" className="mt-8 rounded-panel border border-graphite bg-carbon p-5">
          <h2 id="upcoming-modules" className="text-lg text-bone">Coming soon</h2>
          <ol start={modules.length + 1} className="mt-3 grid list-decimal gap-2 pl-6 text-sm text-fog sm:grid-cols-2">
            {UPCOMING_MODULES.map((title) => <li key={title}>{title}</li>)}
          </ol>
        </section>
      </div>
    </main>
  );
}

function ModuleNode({ module, index, status }: { module: RoadmapModule; index: number; status: ModuleStatus }) {
  const locked = status === "locked";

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
      <span className={`shrink-0 rounded-lab border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] ${STATUS_BADGE[status]}`}>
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
        className={`cursor-not-allowed rounded-panel border bg-carbon/50 p-5 opacity-60 ${STATUS_BORDER[status]}`}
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
      className={`group block rounded-panel border bg-carbon p-5 transition-colors hover:border-mist ${STATUS_BORDER[status]}`}
    >
      {body}
    </Link>
  );
}
