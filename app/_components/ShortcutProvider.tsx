"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { useRouter } from "next/navigation";

// Global lesson/lab keyboard layer (COURSE_SPEC §11).
//   Space        play / pause the active stage
//   ArrowLeft    step back one frame
//   ArrowRight   step forward one frame
//   [  /  ]      previous / next lesson
//
// The active stage (LessonStage on a lesson page, Playground on a lab route)
// registers its transport here while mounted, so the same handler drives both
// without either page reaching for the other's DOM. Keystrokes are ignored when
// the event target is an input/select/textarea, an editable node, or when a
// modifier is held; Space is additionally ignored when the target is an
// interactive control so it keeps activating a focused button/link natively.

export type TransportHandlers = {
  toggle: () => void;
  stepBack: () => void;
  stepForward: () => void;
};

export type LessonNavHandlers = {
  prev?: string;
  next?: string;
};

type ShortcutContextValue = {
  transport: RefObject<TransportHandlers | null>;
  lessonNav: RefObject<LessonNavHandlers | null>;
};

const ShortcutContext = createContext<ShortcutContextValue | null>(null);

const EDITABLE_TAGS = new Set(["INPUT", "SELECT", "TEXTAREA"]);

function isInteractive(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "BUTTON" || tag === "A" || tag === "SUMMARY") return true;
  return target.getAttribute("role") === "button";
}

export function ShortcutProvider({ children }: { children: ReactNode }) {
  const transport = useRef<TransportHandlers | null>(null);
  const lessonNav = useRef<LessonNavHandlers | null>(null);
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (EDITABLE_TAGS.has(target.tagName) || target.isContentEditable)) return;

      if (event.key === " ") {
        if (isInteractive(target)) return;
        const handlers = transport.current;
        if (!handlers) return;
        event.preventDefault();
        handlers.toggle();
        return;
      }

      if (event.key === "ArrowLeft") {
        const handlers = transport.current;
        if (!handlers) return;
        event.preventDefault();
        handlers.stepBack();
        return;
      }

      if (event.key === "ArrowRight") {
        const handlers = transport.current;
        if (!handlers) return;
        event.preventDefault();
        handlers.stepForward();
        return;
      }

      if (event.key === "[") {
        const nav = lessonNav.current;
        if (!nav?.prev) return;
        event.preventDefault();
        router.push(nav.prev);
        return;
      }

      if (event.key === "]") {
        const nav = lessonNav.current;
        if (!nav?.next) return;
        event.preventDefault();
        router.push(nav.next);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const value = useMemo(() => ({ transport, lessonNav }), []);

  return <ShortcutContext.Provider value={value}>{children}</ShortcutContext.Provider>;
}

// Register/replace the active stage's transport while it is mounted. The latest
// handlers are read through a ref so the effect runs once and does not churn on
// every render.
export function useTransportShortcuts(handlers: TransportHandlers | null): void {
  const context = useContext(ShortcutContext);
  const enabled = handlers !== null;
  const latest = useRef(handlers);
  latest.current = handlers;

  useEffect(() => {
    if (!context || !enabled) return;
    const stable: TransportHandlers = {
      toggle: () => latest.current?.toggle(),
      stepBack: () => latest.current?.stepBack(),
      stepForward: () => latest.current?.stepForward(),
    };
    context.transport.current = stable;
    return () => {
      if (context.transport.current === stable) context.transport.current = null;
    };
  }, [context, enabled]);
}

// Register prev/next lesson links for the `[` / `]` shortcuts while a lesson is
// mounted.
export function useLessonNavShortcuts(handlers: LessonNavHandlers): void {
  const context = useContext(ShortcutContext);
  const latest = useRef(handlers);
  latest.current = handlers;

  useEffect(() => {
    if (!context) return;
    const stable: LessonNavHandlers = {
      get prev() {
        return latest.current.prev;
      },
      get next() {
        return latest.current.next;
      },
    };
    context.lessonNav.current = stable;
    return () => {
      if (context.lessonNav.current === stable) context.lessonNav.current = null;
    };
  }, [context]);
}
