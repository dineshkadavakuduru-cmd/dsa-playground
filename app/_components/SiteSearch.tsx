"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

// Cmd/Ctrl+K lesson search (COURSE_SPEC §11). The provider owns the dialog and
// the global shortcut; SearchTrigger is a visible header button that opens it.
// Lesson content is imported lazily the first time the dialog opens so the base
// route bundle does not carry the whole course.

type SearchEntry = {
  href: string;
  lessonTitle: string;
  moduleTitle: string;
  tags: string[];
  patterns: string[];
};

type SearchContextValue = { open: () => void; shortcutReady: boolean };

const SearchContext = createContext<SearchContextValue | null>(null);

export function useSearchTrigger(): SearchContextValue {
  return useContext(SearchContext) ?? { open: () => {}, shortcutReady: false };
}

export function SearchProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [shortcutReady, setShortcutReady] = useState(false);
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const triggerRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const resultRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const loadingRef = useRef(false);

  const ensureEntries = useCallback(() => {
    if (entries || loadingRef.current) return;
    loadingRef.current = true;
    void import("@/app/_lib/content")
      .then((mod) => {
        setEntries(
          mod.getOrderedLessons().map(({ module, lesson }) => ({
            href: `/course/${module.id}/${lesson.id}`,
            lessonTitle: lesson.title,
            moduleTitle: module.title,
            tags: module.tags,
            patterns: lesson.problems.problems.map((problem) => problem.pattern),
          })),
        );
      })
      .catch(() => {
        loadingRef.current = false;
      });
  }, [entries]);

  const open = useCallback(() => {
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery("");
    setIsOpen(true);
    ensureEntries();
  }, [ensureEntries]);

  const close = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus?.();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && (event.key === "k" || event.key === "K")) {
        event.preventDefault();
        if (isOpen) close();
        else open();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    setShortcutReady(true);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, open, close]);

  useEffect(() => {
    if (!isOpen) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [isOpen]);

  const results = useMemo(() => {
    if (!entries) return [];
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 8);
    const matches = entries
      .map((entry) => {
        const haystack = [entry.lessonTitle, entry.moduleTitle, ...entry.tags, ...entry.patterns]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return null;
        const score =
          (entry.lessonTitle.toLowerCase().includes(q) ? 2 : 0) +
          (entry.moduleTitle.toLowerCase().includes(q) ? 1 : 0);
        return { entry, score };
      })
      .filter((item): item is { entry: SearchEntry; score: number } => item !== null)
      .sort((a, b) => b.score - a.score);
    return matches.slice(0, 8).map((item) => item.entry);
  }, [entries, query]);

  const focusResult = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, results.length - 1));
      resultRefs.current[clamped]?.focus();
    },
    [results.length],
  );

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      focusResult(0);
    } else if (event.key === "Enter") {
      const first = results[0];
      if (first) {
        event.preventDefault();
        setIsOpen(false);
        router.push(first.href);
      }
    }
  };

  const onListKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const current = resultRefs.current.findIndex((element) => element === document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusResult(current + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (current <= 0) inputRef.current?.focus();
      else focusResult(current - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  const onDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>('input, a[href], button:not([disabled])'),
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <SearchContext.Provider value={{ open, shortcutReady }}>
      {children}
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]">
          <div
            aria-hidden="true"
            onClick={close}
            className="absolute inset-0 h-full w-full bg-void/80"
          />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="site-search-title"
            onKeyDown={onDialogKeyDown}
            className="relative flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-panel border border-graphite bg-carbon shadow-lift"
          >
            <div className="flex items-center justify-between gap-3 border-b border-graphite px-4 py-3">
              <h2 id="site-search-title" className="text-[13px] font-medium tracking-[-0.01em] text-bone">
                Search lessons
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close search"
                className="rounded-lab border border-graphite px-2 py-1 font-mono text-[10px] tracking-[0.14em] text-fog transition-colors hover:border-mist hover:text-bone"
              >
                ESC
              </button>
            </div>
            <div className="border-b border-graphite px-4 py-3">
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onInputKeyDown}
                aria-label="Search lessons"
                placeholder="Lesson, tag, or pattern"
                autoComplete="off"
                className="h-11 w-full rounded-lab border border-graphite bg-obsidian px-3 font-mono text-[13px] text-bone outline-none transition-colors placeholder:text-ash focus:border-mist"
              />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto" onKeyDown={onListKeyDown}>
              {results.length === 0 ? (
                <p role="status" className="px-4 py-6 font-mono text-[12px] leading-relaxed text-fog">
                  {entries === null ? "Loading lessons…" : `No lessons match “${query.trim()}”.`}
                </p>
              ) : (
                <ul className="flex flex-col">
                  {results.map((entry, index) => (
                    <li key={entry.href} className="border-b border-graphite/60">
                      <Link
                        ref={(node) => {
                          resultRefs.current[index] = node;
                        }}
                        href={entry.href}
                        onClick={() => setIsOpen(false)}
                        className="block px-4 py-3 transition-colors hover:bg-obsidian focus:bg-obsidian"
                      >
                        <span className="flex items-center justify-between gap-3">
                          <span className="text-[14px] text-bone">{entry.lessonTitle}</span>
                          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-fog">
                            {entry.moduleTitle}
                          </span>
                        </span>
                        {entry.patterns.length > 0 && (
                          <span className="mt-1 block font-mono text-[10px] text-fog">
                            {entry.patterns.slice(0, 2).join(" · ")}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="border-t border-graphite px-4 py-2 font-mono text-[10px] text-fog">
              ↑ ↓ move · Enter open · Esc close
            </div>
          </div>
        </div>
      )}
    </SearchContext.Provider>
  );
}

export function SearchTrigger({ className = "" }: { className?: string }) {
  const { open, shortcutReady } = useSearchTrigger();
  return (
    <button
      type="button"
      onClick={open}
      disabled={!shortcutReady}
      title="Search lessons (Ctrl K)"
      aria-keyshortcuts={shortcutReady ? "Control+K Meta+K" : undefined}
      className={`flex items-center gap-2 rounded-lab border border-graphite px-3 py-2 font-mono text-[11px] text-mist transition-all hover:border-mist hover:text-bone max-md:min-h-11 ${className}`}
    >
      SEARCH
    </button>
  );
}
