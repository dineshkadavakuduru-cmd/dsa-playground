"use client";

import { useEffect, useState, type FormEvent } from "react";
import { FrameCounts } from "@/app/_components/FrameCounts";
import type { StepFrame } from "@/app/_lib/structures";

const LANES = [
  ["bubble", "Bubble sort"], ["selection", "Selection sort"], ["insertion", "Insertion sort"],
  ["merge", "Merge sort"], ["quick", "Quick sort"], ["heap", "Heap sort"], ["counting", "Counting sort"],
] as const;
const PRESETS = [
  { name: "Random", values: [7, 2, 5, 1, 8, 3, 6, 4], caption: "On this mixed input, selection sort makes more key comparisons than merge sort." },
  { name: "Nearly sorted", values: [1, 2, 3, 5, 4, 6, 7, 8], caption: "Insertion sort shifts just one key." },
  { name: "Reversed", values: [8, 7, 6, 5, 4, 3, 2, 1], caption: "Last-element pivots give quicksort 28 comparisons, its worst case at eight keys." },
  { name: "Few unique values", values: [2, 1, 2, 1, 2, 1, 2, 1], caption: "Counting sort uses two buckets and records zero key-order comparisons." },
];
const DEFAULT_VALUES = PRESETS[0].values;
const ZERO_COUNTS = { Comparisons: 0, Swaps: 0, Writes: 0 };

export function SortRace() {
  const [input, setInput] = useState(DEFAULT_VALUES.join(" "));
  const [values, setValues] = useState(DEFAULT_VALUES);
  const [runs, setRuns] = useState<StepFrame[][]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preset, setPreset] = useState("Random");
  const last = Math.max(0, ...runs.map((run) => run.length));
  const ranking = LANES.map(([, title], lane) => ({ title, operations: runs[lane]?.length ?? 0 }))
    .sort((a, b) => a.operations - b.operations);

  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setIndex((current) => Math.min(current + 1, last)), 220);
    return () => window.clearTimeout(timer);
  }, [playing, index, last]);

  async function prepare(text: string) {
    const fields = text.trim().split(/[\s,]+/);
    const next = fields.map(Number);
    if (fields.length < 2 || fields.length > 8 ||
        fields.some((field) => !/^\d+$/.test(field)) ||
        next.some((value) => value > 9)) {
      setError("Enter two to eight integers from 0 to 9, separated by spaces or commas.");
      return;
    }
    setPlaying(false);
    setError("");
    setBusy(true);
    try {
      const { runSortRace } = await import("@/app/_lib/visualizers/sorting");
      setRuns(LANES.map(([algorithm]) => runSortRace(algorithm, next)));
      setValues(next);
      setIndex(0);
    } catch {
      setError("Could not prepare the traces. Try preparing the race again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div role="group" aria-label="Input presets" className="mb-2 flex flex-wrap gap-2">
        {PRESETS.map(({ name, values }) => (
          <button key={name} type="button" disabled={busy} aria-pressed={preset === name}
            onClick={() => {
              const text = values.join(" ");
              setPreset(name);
              setInput(text);
              void prepare(text);
            }}
            className="min-h-11 rounded-lab border border-graphite px-3 text-sm text-bone aria-pressed:border-mist">
            {name}
          </button>
        ))}
      </div>
      <p className="mb-4 min-h-5 text-sm text-fog">{PRESETS.find(({ name }) => name === preset)?.caption}</p>
      <form onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void prepare(input);
      }} className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-1 basis-48 text-sm text-mist">
          Shared sort input
          <input className="mt-1 min-h-11 w-full rounded-lab border border-graphite bg-obsidian px-3 font-mono"
            value={input} onChange={(event) => {
              setInput(event.target.value);
              setPreset("");
            }} aria-describedby="race-input-help" />
        </label>
        <button type="submit" className="min-h-11 rounded-lab border border-graphite bg-carbon px-3 text-sm text-bone" disabled={busy}>
          {busy ? "Preparing…" : "Prepare race"}
        </button>
      </form>
      <p id="race-input-help" className="mt-2 text-xs text-fog">2–8 keys from 0 to 9. The eight-key cap keeps all labels readable at 375px.</p>
      {error && <p role="alert" className="mt-2 text-sm text-coral">{error}</p>}
      <div className="my-5 flex flex-wrap items-center gap-2">
        <button type="button" disabled={!last || busy} onClick={() => {
          if (index === last) setIndex(0);
          setPlaying(!playing);
        }} className="min-h-11 rounded-lab border border-graphite px-3 text-sm text-bone disabled:opacity-40">
          {playing ? "Pause race" : "Play race"}
        </button>
        <button type="button" disabled={index >= last || busy} onClick={() => {
          setPlaying(false);
          setIndex((current) => Math.min(current + 1, last));
        }} className="min-h-11 rounded-lab border border-graphite px-3 text-sm text-bone disabled:opacity-40">Step all sorts</button>
        <button type="button" disabled={index === 0 || busy} onClick={() => {
          setPlaying(false);
          setIndex(0);
        }} className="min-h-11 rounded-lab border border-graphite px-3 text-sm text-bone disabled:opacity-40">Reset race</button>
        <span className="font-mono text-xs text-fog">Tick {index} / {last}</span>
      </div>
      {last > 0 && <p className="mb-3 text-xs text-fog">Prepared input: {values.join(", ")}</p>}
      {last > 0 && index === last && (
        <section aria-labelledby="race-ranking" className="mb-5 rounded-panel border border-graphite p-4">
          <h2 id="race-ranking" className="text-sm font-medium text-bone">Operations to finish on this input</h2>
          <ul className="mt-2 grid gap-1 text-sm text-mist sm:grid-cols-2">
            {ranking.map(({ title, operations }) => (
              <li key={title}>{ranking.findIndex((entry) => entry.operations === operations) + 1}. {title}: {operations} operations</li>
            ))}
          </ul>
        </section>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {LANES.map(([algorithm, title], lane) => {
          const run = runs[lane];
          const frame = index && run?.length ? run[Math.min(index, run.length) - 1] : undefined;
          const keys = frame?.array ?? values.map(String);
          const finished = Boolean(run?.length && index >= run.length);
          return (
            <section key={algorithm} aria-label={title} data-testid="sort-race-lane" className="min-w-0 rounded-panel border border-graphite bg-carbon">
              <h2 className="px-4 pt-3 text-sm font-medium text-bone">{title}</h2>
              <Bars keys={keys} active={frame?.activeIndices ?? []} finished={finished} />
              <p data-testid="sort-race-values" className="sr-only">{keys.join(", ")}</p>
              <p className="px-4 pb-3 text-xs text-fog">{finished ? "Sorted" : frame?.title ?? "Shared input"}</p>
              <FrameCounts counts={frame?.counts ?? ZERO_COUNTS} />
            </section>
          );
        })}
      </div>
    </>
  );
}

function Bars({ keys, active, finished }: { keys: string[]; active: number[]; finished: boolean }) {
  const slot = 240 / keys.length;
  return (
    <svg aria-hidden="true" viewBox="0 0 240 104" className="mx-auto block h-28 w-full max-w-72 px-4">
      {keys.map((key, index) => {
        const barHeight = (Number(key) || 0) * 7 + 8;
        const left = index * slot;
        return (
          <g key={index}>
            <rect x={left + 2} y={82 - barHeight} width={slot - 4} height={barHeight} rx={3}
              className={`${finished ? "fill-signal" : active.includes(index) ? "fill-accent" : "fill-fog"} motion-safe:transition-all motion-safe:duration-150`} />
            <text x={left + slot / 2} y={100} textAnchor="middle" className="fill-bone font-mono text-[12px]">{key}</text>
          </g>
        );
      })}
    </svg>
  );
}
