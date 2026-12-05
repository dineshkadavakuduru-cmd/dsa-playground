"use client";

import { useId, useState, type KeyboardEvent } from "react";
import type { Lesson } from "@/app/_lib/content";

type TabId = "pseudocode" | "cpp" | "java" | "python";

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "pseudocode", label: "Pseudocode" },
  { id: "cpp", label: "C++" },
  { id: "java", label: "Java" },
  { id: "python", label: "Python" },
];

type CodeTabsProps = {
  pseudocode: string[];
  languages: Lesson["code"]["languages"];
  highlight?: Lesson["code"]["highlight"];
  activeFrame?: number;
};

export function CodeTabs({ pseudocode, languages, highlight, activeFrame }: CodeTabsProps) {
  const [tab, setTab] = useState<TabId>("pseudocode");
  const baseId = useId();

  const active = activeFrame === undefined ? undefined : highlight?.find((entry) => entry.frame === activeFrame);
  const highlighted: number[] =
    tab === "pseudocode" ? active?.pseudocode ?? [] : active?.[tab as "cpp" | "java" | "python"] ?? [];

  const lines =
    tab === "pseudocode"
      ? pseudocode
      : languages[tab as "cpp" | "java" | "python"].replace(/\n$/, "").split("\n");

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, id: TabId) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const at = TABS.findIndex((item) => item.id === id);
    const next = event.key === "ArrowRight" ? (at + 1) % TABS.length : (at - 1 + TABS.length) % TABS.length;
    const nextId = TABS[next].id;
    setTab(nextId);
    document.getElementById(`${baseId}-tab-${nextId}`)?.focus();
  };

  return (
    <div className="overflow-hidden rounded-panel border border-graphite bg-carbon">
      <div role="tablist" aria-label="Code language" className="flex flex-wrap gap-1 border-b border-graphite bg-obsidian/60 px-3 py-2">
        {TABS.map((item) => {
          const selected = item.id === tab;
          return (
            <button
              key={item.id}
              id={`${baseId}-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(item.id)}
              onKeyDown={(event) => onTabKeyDown(event, item.id)}
              className={`rounded-lab px-3 py-1.5 font-mono text-[11px] transition-all max-md:min-h-11 max-md:min-w-11 ${
                selected ? "bg-accent text-void" : "text-fog hover:text-bone"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div
        id={`${baseId}-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${tab}`}
        data-testid="code-tab-panel"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") event.stopPropagation();
        }}
        className="overflow-x-auto p-4"
      >
        <ol className="min-w-max font-mono text-[12px] leading-relaxed">
          {lines.map((line, index) => {
            const lineNumber = index + 1;
            const isHighlighted = highlighted.includes(lineNumber);
            return (
              <li
                key={lineNumber}
                data-highlighted={isHighlighted ? "true" : undefined}
                className={`flex gap-3 rounded-[3px] px-2 py-0.5 ${
                  isHighlighted ? "border-l-2 border-accent bg-accent/10 text-bone" : "text-fog"
                }`}
              >
                <span className="w-6 shrink-0 select-none text-right text-fog/70" aria-hidden="true">
                  {lineNumber}
                </span>
                <span className="whitespace-pre">{line || " "}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
