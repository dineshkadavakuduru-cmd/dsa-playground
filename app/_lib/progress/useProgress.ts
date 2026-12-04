"use client";

import { useCallback, useEffect, useState } from "react";
import {
  emptyProgress,
  loadProgress,
  markLessonComplete,
  resetProgress,
  setLastPosition,
  STORAGE_KEY,
  type Progress,
} from "./store";

// SSR-safe progress hook: renders empty until mounted so server and first
// client render agree, then hydrates from localStorage and follows cross-tab
// `storage` events.
export function useProgress() {
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setProgress(loadProgress());
    setMounted(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setProgress(loadProgress());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const complete = useCallback((lessonId: string, score: number) => {
    setProgress(markLessonComplete(lessonId, score));
  }, []);

  const visit = useCallback((lessonId: string, sectionId?: string) => {
    setProgress(setLastPosition(lessonId, sectionId));
  }, []);

  const reset = useCallback(() => {
    setProgress(resetProgress());
  }, []);

  return { progress, mounted, complete, visit, reset };
}
