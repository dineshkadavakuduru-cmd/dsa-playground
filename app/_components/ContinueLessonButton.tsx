"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProgress } from "@/app/_lib/progress/useProgress";

// Progress-aware "Continue" CTA, kept in its own dynamically-imported client
// component so useProgress() → progress/store → zod never enters the landing
// route's first-load module graph. It is hidden until progress exists and links
// to the last position, else the first incomplete lesson.
export function ContinueLessonButton() {
  const { progress, mounted } = useProgress();
  const [href, setHref] = useState<string | null>(null);

  const hasProgress =
    mounted && (Boolean(progress.lastPosition) || Object.keys(progress.completedLessons).length > 0);

  useEffect(() => {
    if (!hasProgress) {
      setHref(null);
      return;
    }
    let cancelled = false;
    void import("@/app/_lib/content").then((mod) => {
      if (cancelled) return;
      const ordered = mod.getOrderedLessons();
      const completed = progress.completedLessons;
      const lastId = progress.lastPosition?.lessonId;
      const lastEntry = lastId ? ordered.find((item) => item.lesson.id === lastId) : undefined;
      const target = lastEntry ?? ordered.find((item) => !completed[item.lesson.id]) ?? ordered[0];
      const sectionId = lastEntry ? progress.lastPosition?.sectionId : undefined;
      setHref(target ? mod.lessonHref(target.module.id, target.lesson.id, sectionId) : "/course");
    });
    return () => {
      cancelled = true;
    };
  }, [hasProgress, progress.lastPosition, progress.completedLessons]);

  if (!hasProgress || !href) return null;

  return (
    <Link
      href={href}
      data-testid="continue-course"
      className="rounded-lab border border-accent/60 px-5 py-3 font-mono text-[11px] font-medium tracking-[0.08em] text-accent transition-all hover:border-accent active:translate-y-px"
    >
      CONTINUE →
    </Link>
  );
}
