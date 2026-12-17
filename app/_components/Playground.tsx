"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import anime from "animejs";
import { CanvasErrorBoundary } from "./CanvasErrorBoundary";
import { ArrayStrip, FrameArray, FrameCounts, FramePanels } from "./FrameCounts";
import { SearchTrigger } from "./SiteSearch";
import { useTransportShortcuts } from "./ShortcutProvider";
import {
  OPERATIONS,
  STRUCTURES,
  loadVisualizer,
  type GraphEdge,
  type StepFrame,
  type StructureKind,
  type StructureModel,
  type TreeNode,
  type Visualizer,
} from "../_lib/structures";

const StageCanvas = dynamic(() => import("./StageCanvas").then((module) => module.StageCanvas), {
  ssr: false,
  loading: () => <div className="stage-loading">CALIBRATING STAGE</div>,
});

type Scenario = {
  kind: StructureKind;
  model: StructureModel;
  operation: string;
  input: string;
  history: Array<{ operation: string; input: string }>;
};

type PlaygroundProps = {
  kind: StructureKind;
};

const OPERATION_DEFAULTS: Record<string, string> = {
  "stack:push": "42",
  "queue:enqueue": "42",
  "bst:insert": "12",
  "bst:search": "12",
  "bst:delete": "12",
  "avl:insert": "12",
  "avl:search": "12",
  "avl:delete": "12",
  "heap:insert": "12",
  "heap:delete": "12",
  "graph:add-vertex": "",
  "graph:add-edge": "0 1 4",
  "graph:remove-vertex": "0",
  "graph:remove-edge": "0 1",
  "graph:bfs": "0",
  "graph:dfs": "0",
  "graph:dijkstra": "0 5",
  "array:access": "3",
  "array:index": "3",
  "array:append": "8",
  "array:binary-search": "4 | 1 2 4 4 7 9",
  "array:lower-bound": "4 | 1 2 4 4 7 9",
  "array:upper-bound": "4 | 1 2 4 4 7 9",
  "call-stack:factorial": "4",
  "linked-list:cycle": "2",
  "circular-queue:enqueue": "8",
  "deque:push-front": "4",
  "deque:push-back": "8",
  "hash-table:chaining": "11",
  "hash-table:linear-probe": "16",
  "hash-table:search": "11",
  "hash-table:delete": "6",
};

const NO_INPUT_OPERATIONS: ReadonlySet<string> = new Set([
  "stack:pop",
  "stack:peek",
  "queue:dequeue",
  "queue:peek",
  "bst:traverse",
  "avl:rotate-left",
  "avl:rotate-right",
  "heap:extract",
  "heap:peek",
  "heap:sift-up",
  "heap:sift-down",
  "big-o:compare",
  "big-o:double",
  "array:two-pointers",
  "array:window",
  "linked-list:singly",
  "linked-list:doubly",
  "linked-list:circular",
  "linked-list:reverse",
  "linked-list:middle",
  "circular-queue:dequeue",
  "deque:pop-front",
  "deque:pop-back",
  "monotonic-stack:next-warmer",
  "hash-table:rehash",
]);

function defaultInputFor(kind: StructureKind, operation: string): string {
  return OPERATION_DEFAULTS[`${kind}:${operation}`] ?? "";
}

export function Playground({ kind }: PlaygroundProps) {
  // The visualizer is loaded lazily so each structure is its own chunk. Until
  // it resolves there is no model or frame, so the stage shows its loading
  // placeholder; `?scenario=` deep links are applied once the chunk arrives.
  const visualizerRef = useRef<Visualizer<StructureModel> | null>(null);
  const modelRef = useRef<StructureModel | null>(null);
  // Set the moment a RUN/RANDOMIZE handler fires so the async initial load
  // cannot resolve later and overwrite the user's result.
  const userActedRef = useRef(false);
  const benchEditedRef = useRef(false);
  const [benchReady, setBenchReady] = useState(false);
  const [frames, setFrames] = useState<StepFrame[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [operation, setOperation] = useState(() => OPERATIONS[kind][0].value);
  const [input, setInput] = useState(() => defaultInputFor(kind, OPERATIONS[kind][0].value));
  const [mode, setMode] = useState<"manual" | "random">("manual");
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [history, setHistory] = useState<Scenario["history"]>([]);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const frame = window.requestAnimationFrame(() => {
      setBenchReady(true);
      void loadVisualizer(kind).then((visualizer) => {
        if (cancelled || userActedRef.current) return;
        visualizerRef.current = visualizer;
        const initial = visualizer.initialModel();
        const restored = readScenario(initial);
        const scenario = restored?.kind === kind ? restored : null;
        const model = scenario?.model ?? initial;
        modelRef.current = model;
        setFrames(visualizer.initialFrames(model));
        if (scenario) {
          setHistory(scenario.history ?? []);
          // Restore the shared bench settings only if nobody has edited them.
          if (!benchEditedRef.current) {
            setOperation(scenario.operation);
            setInput(scenario.input);
          }
        }
      });
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [kind]);

  const frameIndex = Math.min(stepIndex, Math.max(frames.length - 1, 0));
  const frame = frames[frameIndex] ?? frames[0];
  const operationDefinition = useMemo(
    () => OPERATIONS[kind].find((item) => item.value === operation) ?? OPERATIONS[kind][0],
    [kind, operation],
  );

  useEffect(() => {
    if (!playing || frameIndex >= frames.length - 1) return;
    const timer = window.setTimeout(() => {
      const nextIndex = Math.min(frameIndex + 1, frames.length - 1);
      setStepIndex(nextIndex);
      if (nextIndex >= frames.length - 1) setPlaying(false);
    }, Math.max(260, 980 / speed));
    return () => window.clearTimeout(timer);
  }, [playing, frameIndex, frames.length, speed]);

  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const controls = anime({
      targets: ".playground-panel",
      opacity: [0, 1],
      translateY: [12, 0],
      duration: 520,
      delay: anime.stagger(55),
      easing: "cubicBezier(0.16, 1, 0.3, 1)",
    });
    return () => controls.pause();
  }, [kind]);

  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const motion = anime({
      targets: [".current-narration", ".complexity-readout", ".array-strip"],
      opacity: [0.42, 1],
      translateX: [8, 0],
      duration: 240,
      easing: "easeOutQuad",
    });
    return () => motion.pause();
  }, [frame?.id, stepIndex]);

  useEffect(() => () => {
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
  }, []);

  const inputRequired = !NO_INPUT_OPERATIONS.has(`${kind}:${operation}`);

  const changeOperation = (value: string) => {
    benchEditedRef.current = true;
    setOperation(value);
    setInput(defaultInputFor(kind, value));
  };

  const changeInput = (value: string) => {
    benchEditedRef.current = true;
    setInput(value);
  };

  const runOperation = async () => {
    userActedRef.current = true;
    const visualizer = visualizerRef.current ?? (await loadVisualizer(kind));
    visualizerRef.current = visualizer;
    const model = modelRef.current ?? visualizer.initialModel();
    const result = visualizer.run(model, operation, input, mode === "random");
    modelRef.current = result.model;
    setFrames(result.frames);
    setStepIndex(0);
    setPlaying(false);
    setHistory((current) => [
      ...current.slice(-11),
      { operation: operationDefinition.label, input: mode === "random" ? "random" : input || operationDefinition.placeholder },
    ]);
  };

  const randomizeStructure = async () => {
    userActedRef.current = true;
    const visualizer = visualizerRef.current ?? (await loadVisualizer(kind));
    visualizerRef.current = visualizer;
    const next = randomModelFor(kind, visualizer);
    modelRef.current = next;
    setFrames(visualizer.initialFrames(next));
    setStepIndex(0);
    setPlaying(false);
    setHistory([]);
  };

  const shareScenario = async () => {
    const model = modelRef.current;
    if (!model) return;
    const scenario: Scenario = { kind, model, operation, input, history };
    const encoded = typeof window === "undefined" ? "" : encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(scenario)))));
    const url = `${window.location.origin}${window.location.pathname}?scenario=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const stepBack = () => {
    setPlaying(false);
    setStepIndex((current) => Math.max(0, current - 1));
  };

  const stepForward = () => {
    setPlaying(false);
    setStepIndex((current) => Math.min(frames.length - 1, current + 1));
  };

  const togglePlayback = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (frameIndex === frames.length - 1) setStepIndex(0);
    setPlaying(true);
  };

  // Space / ← / → from anywhere on the lab route (ShortcutProvider handles the
  // input/button guards) drive the same transport the on-screen controls use.
  useTransportShortcuts({ toggle: togglePlayback, stepBack, stepForward });

  return (
    <main className="min-h-[100dvh] bg-void font-sans text-mist">
      <div className="border-b border-graphite bg-carbon/70">
        <div className="mx-auto flex max-w-lab flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-4 md:px-8">
          <Link href="/" className="group flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center border border-accent bg-accent text-void font-mono text-[11px] font-medium transition-transform group-hover:rotate-90">D</span>
            <span>
              <span className="block text-[13px] font-medium tracking-[-0.01em] text-bone">DSA / PLAYGROUND</span>
              <span className="block font-mono text-[10px] tracking-[0.16em] text-ash">STATE VISUALIZATION LAB</span>
            </span>
          </Link>
          <nav className="flex w-full items-center gap-1 overflow-x-auto p-1 md:w-auto" aria-label="Structures">
            {(Object.keys(STRUCTURES) as StructureKind[]).map((item) => (
              <Link key={item} href={`/${item}`} data-testid={`nav-${item}`} className={`shrink-0 whitespace-nowrap rounded-lab px-3 py-2 text-[12px] transition-all ${item === kind ? "bg-accent font-medium text-void" : "text-fog hover:bg-obsidian hover:text-bone"}`}>
                {STRUCTURES[item].short}
              </Link>
            ))}
          </nav>
          <SearchTrigger className="shrink-0" />
        </div>
      </div>

      <div className="mx-auto max-w-lab px-5 py-6 md:px-8 md:py-10">
        <div className="mb-6 flex flex-col justify-between gap-4 md:mb-10 md:flex-row md:items-end">
          <div className="playground-panel">
            <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">{STRUCTURES[kind].short} / LIVE SCENE</div>
            <h1 className="mt-2 text-3xl font-medium tracking-[-0.022em] text-bone md:text-5xl">{STRUCTURES[kind].label}</h1>
            <p className="mt-3 max-w-[58ch] text-[15px] leading-relaxed text-fog">{STRUCTURES[kind].description}</p>
          </div>
          <div className="playground-panel flex flex-wrap items-center gap-2 md:justify-end">
            <button type="button" onClick={shareScenario} data-testid="copy-scenario" className="rounded-lab border border-graphite bg-obsidian px-3 py-2 font-mono text-[11px] text-mist transition-all hover:border-mist hover:text-bone active:translate-y-px">
              {copied ? "LINK COPIED" : "COPY SCENARIO"}
            </button>
            <button type="button" onClick={randomizeStructure} disabled={!benchReady} data-testid="randomize-structure" className="rounded-lab border border-graphite bg-obsidian px-3 py-2 font-mono text-[11px] text-mist transition-all hover:border-mist hover:text-bone active:translate-y-px">
              RANDOMIZE
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(320px,5fr)]">
          <section className="playground-panel rounded-panel border border-graphite bg-carbon shadow-hairline">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-graphite px-5 py-4">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-ash">3D STAGE / {STRUCTURES[kind].short}</div>
                <div className="mt-1 text-[13px] text-mist">Frame {stepIndex + 1} <span className="text-ash">/ {frames.length}</span></div>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">active</span>
              </div>
            </div>
            <div className="relative h-[390px] overflow-hidden bg-void md:h-[520px]">
              {frame ? (
                <CanvasErrorBoundary>
                  <StageCanvas frame={frame} kind={kind} />
                </CanvasErrorBoundary>
              ) : (
                <div className="stage-loading">CALIBRATING STAGE</div>
              )}
              <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-sm border border-graphite bg-void/80 px-2 py-1 font-mono text-[10px] text-fog">
                <span className="text-accent">▣</span> CAMERA / ORBIT
              </div>
            </div>
            <FrameCounts counts={frame?.counts} />
            <FrameArray label={frame?.arrayLabel} values={frame?.array} />
            {(kind === "heap" || kind === "heap-dual") && frame?.array && <ArrayStrip values={frame.array} activeIndices={frame.activeIndices ?? []} />}
            <FramePanels panels={frame?.panels} />
            <div className="border-t border-graphite bg-obsidian/60 px-5 py-3" aria-label="Stage legend">
              <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[10px] text-fog">
                <span><span className="text-accent">● active</span> — current node</span>
                <span><span className="text-pulse">✓ visited</span> — already seen</span>
                <span><span className="text-signal">◆ on path</span> — result path</span>
                {kind === "graph" && <span><span className="text-mist">w=N</span> — edge weight</span>}
                {(kind === "avl" || kind === "avl-rotations") && <span><span className="text-mist">bf N</span> — balance factor</span>}
                {kind === "trie" && <span><span className="text-mist">a</span> — character edge</span>}
                {kind === "trie" && <span><span className="text-pulse">end</span> — word end</span>}
              </div>
            </div>
          </section>

          <aside className="flex flex-col gap-4">
            <section className="playground-panel rounded-panel border border-graphite bg-carbon p-5 shadow-hairline">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-medium tracking-[-0.01em] text-bone">Operation bench</h2>
                <span className="font-mono text-[10px] text-ash">{operationDefinition.value}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <label className="col-span-2" htmlFor="operation-select">
                  <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-ash">Operation</span>
                    <select id="operation-select" value={operation} onChange={(event) => changeOperation(event.target.value)} disabled={!benchReady} data-testid="operation-select" className="h-9 w-full rounded-lab border border-graphite bg-obsidian px-3 font-mono text-[12px] text-mist outline-none transition-colors focus:border-mist">
                      {OPERATIONS[kind].map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                </label>
                <label className="col-span-2" htmlFor="operation-input">
                  <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ash">{operationDefinition.inputLabel}{inputRequired ? "" : " (not needed)"}</span>
                    {kind === "graph" && operation === "add-vertex" && (
                      <span data-testid="vertex-label-guidance" className="font-mono text-[10px] text-accent">Single integer or blank for auto</span>
                    )}
                  </div>
                  <input id="operation-input" value={input} onChange={(event) => changeInput(event.target.value)} disabled={!benchReady || mode === "random" || !inputRequired} placeholder={operationDefinition.placeholder} data-testid="operation-input" aria-describedby={`operation-description${kind === "graph" && operation === "add-vertex" ? " vertex-hint" : ""}`} className="h-9 w-full rounded-lab border border-graphite bg-obsidian px-3 font-mono text-[12px] text-bone outline-none transition-colors placeholder:text-ash focus:border-mist disabled:cursor-not-allowed disabled:text-ash" />
                  {kind === "graph" && operation === "add-vertex" && (
                    <span id="vertex-hint" data-testid="vertex-label-hint" className="mt-1 block font-mono text-[10px] leading-relaxed text-fog">Labels must be a single integer or left blank for automatic assignment.</span>
                  )}
                </label>
                <p id="operation-description" className="col-span-2 font-mono text-[10px] leading-relaxed text-ash">{operationDefinition.description}</p>
                <div className="col-span-2 flex rounded-lab border border-graphite bg-obsidian p-1">
                  {([
                    ["manual", "MANUAL"],
                    ["random", "RANDOM"],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                       onClick={() => setMode(value)}
                       disabled={!benchReady}
                      data-testid={`mode-${value}`}
                      aria-pressed={mode === value}
                      className={`flex-1 rounded-[4px] px-2 py-1.5 font-mono text-[10px] transition-all ${mode === value ? "bg-accent text-void" : "text-fog hover:text-bone"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={runOperation} disabled={!benchReady} data-testid="run-operation" className="mt-4 flex h-10 w-full items-center justify-center rounded-lab bg-accent px-4 font-mono text-[11px] font-medium tracking-[0.08em] text-void transition-all hover:brightness-110 active:translate-y-px">
                RUN {operationDefinition.label.toUpperCase()}
              </button>
              <div className="mt-5 border-t border-graphite pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ash">Playback</span>
                  <span className="font-mono text-[10px] text-fog">{speed.toFixed(1)}x</span>
                </div>
                <input aria-label="Playback speed" type="range" min="0.5" max="2" step="0.1" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} className="mt-3 h-1 w-full cursor-pointer accent-accent" />
                <div className="mt-4 grid grid-cols-4 gap-2">
                  <ControlButton label="⟲" ariaLabel="Step back one frame" onClick={stepBack} disabled={stepIndex === 0} data-testid="step-back" />
                  <ControlButton label={playing ? "Ⅱ" : "▶"} ariaLabel={playing ? "Pause playback" : "Play frames"} onClick={togglePlayback} disabled={frames.length < 2} data-testid="play-pause" />
                  <ControlButton label="⟋" ariaLabel="Step forward one frame" onClick={stepForward} disabled={stepIndex >= frames.length - 1} data-testid="step-forward" />
                  <ControlButton label="↺" ariaLabel="Restart playback from first frame" onClick={() => { setStepIndex(0); setPlaying(false); }} data-testid="reset-playback" />
                </div>
              </div>
            </section>

            <section className="playground-panel rounded-panel border border-graphite bg-carbon p-5 shadow-hairline">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-medium tracking-[-0.01em] text-bone">Live narration</h2>
                <span className="font-mono text-[10px] text-ash">SYNCED</span>
              </div>
              <div className="current-narration mt-4 rounded-[4px] border-l-2 border-accent bg-obsidian/70 p-4" aria-live="polite" aria-atomic="true">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">{frame?.title}</div>
                <p className="mt-2 text-[14px] leading-relaxed text-bone">{frame?.narration}</p>
                <code className="mt-3 block font-mono text-[11px] leading-relaxed text-fog">{frame?.pseudocode}</code>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {frames.slice(0, stepIndex + 1).slice(-4).map((item) => {
                  const frameNumber = frames.indexOf(item) + 1;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => { setPlaying(false); setStepIndex(frames.indexOf(item)); }}
                      data-testid={`step-${frameNumber}`}
                      aria-label={`${String(frameNumber).padStart(2, "0")} — go to frame ${frameNumber}`}
                      aria-current={frameNumber === frameIndex + 1 ? "step" : undefined}
                      className="rounded-[4px] border border-graphite px-2 py-1.5 font-mono text-[10px] text-fog transition-all hover:border-mist hover:text-bone aria-[current=step]:border-accent aria-[current=step]:bg-accent/10 aria-[current=step]:text-accent"
                    >
                      {String(frameNumber).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>
              <div className="complexity-readout mt-5 flex items-center justify-between gap-3 border-t border-graphite pt-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ash">Complexity</span>
                <span className="text-right font-mono text-[13px] text-accent">{frame?.complexity}</span>
              </div>
            </section>

            <section className="playground-panel rounded-panel border border-graphite bg-carbon p-5 shadow-hairline">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-medium tracking-[-0.01em] text-bone">Session history</h2>
                <span data-testid="history-count" className="font-mono text-[10px] text-ash">{history.length}</span>
              </div>
              <div className="mt-4 flex max-h-40 flex-col divide-y divide-graphite overflow-y-auto">
                {history.length === 0 ? (
                  <p className="py-4 font-mono text-[11px] text-ash">No operations executed yet.</p>
                ) : history.slice().reverse().map((item, index) => (
                  <div key={`${item.operation}-${index}`} className="flex items-center justify-between py-2.5">
                    <span className="font-mono text-[11px] text-mist">{item.operation}</span>
                    <span className="font-mono text-[10px] text-ash">{item.input}</span>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

function ControlButton({ label, ariaLabel, onClick, disabled = false, "data-testid": testId }: { label: string; ariaLabel: string; onClick: () => void; disabled?: boolean; "data-testid"?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={ariaLabel} title={ariaLabel} data-testid={testId} className="h-11 rounded-lab border border-graphite bg-obsidian font-mono text-[13px] text-mist transition-all hover:border-mist hover:text-bone active:translate-y-px disabled:cursor-not-allowed disabled:opacity-35">
      {label}
    </button>
  );
}

function readScenario(initialModel: StructureModel): Scenario | null {
  if (typeof window === "undefined") return null;
  const encoded = new URLSearchParams(window.location.search).get("scenario");
  if (!encoded) return null;
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(encoded)))));
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Partial<Scenario>;
    if (typeof candidate.kind !== "string" || !(candidate.kind in STRUCTURES)) return null;
    const kind = candidate.kind as StructureKind;
    const model = isStructureModel(kind, candidate.model)
      ? normalizeScenarioModel(kind, candidate.model)
      : initialModel;
    const operation = OPERATIONS[kind].some((item) => item.value === candidate.operation)
      ? (candidate.operation as string)
      : OPERATIONS[kind][0].value;
    const input = typeof candidate.input === "string" ? candidate.input : defaultInputFor(kind, operation);
    const history = Array.isArray(candidate.history)
      ? candidate.history
          .filter((item): item is { operation: string; input: string } =>
            typeof item === "object" && item !== null &&
            typeof (item as { operation?: unknown }).operation === "string" &&
            typeof (item as { input?: unknown }).input === "string")
          .slice(-12)
      : [];
    return { kind, model, operation, input, history };
  } catch {
    return null;
  }
}

function isStructureModel(kind: StructureKind, value: unknown): value is StructureModel {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { values?: unknown; root?: unknown; nextId?: unknown; vertices?: unknown; edges?: unknown; n?: unknown; fn?: unknown };
  switch (kind) {
    case "stack":
    case "queue":
    case "heap":
    case "heap-dual":
      return Array.isArray(candidate.values) && candidate.values.every((item) => typeof item === "number" && Number.isFinite(item));
    case "bst":
    case "avl":
    case "tree-traversal":
    case "avl-rotations":
      return Number.isSafeInteger(candidate.nextId) && (candidate.nextId as number) > 0 &&
        (candidate.root === undefined || isTreeNode(candidate.root, 0));
    case "trie":
      return isTrieModel(value);
    case "graph":
      return (
        Array.isArray(candidate.vertices) && candidate.vertices.every((item) => Number.isSafeInteger(item)) &&
        Array.isArray(candidate.edges) && candidate.edges.every((item) =>
          typeof item === "object" && item !== null &&
          Number.isSafeInteger((item as { from?: unknown }).from) &&
          Number.isSafeInteger((item as { to?: unknown }).to) &&
          Number.isSafeInteger((item as { weight?: unknown }).weight))
      );
    case "big-o":
      return Number.isSafeInteger(candidate.n) && (candidate.n as number) > 0;
    case "array":
      return Array.isArray(candidate.values) &&
        (candidate.values as unknown[]).every((item) => typeof item === "number" && Number.isFinite(item));
    case "linked-list":
    case "monotonic-stack":
    case "recursion-tree":
    case "backtracking-board":
      return Array.isArray(candidate.values) && candidate.values.length <= 12 &&
        candidate.values.every((item) => Number.isSafeInteger(item));
    case "sorting":
    case "counting-array":
      return Array.isArray(candidate.values) && candidate.values.length <= 16 &&
        candidate.values.every(isHashKey);
    case "hash-table":
      return isHashTable(value);
    case "circular-queue":
    case "deque":
      return isRingBuffer(value);
    case "call-stack":
      return candidate.fn === "factorial" &&
        Number.isSafeInteger(candidate.n) &&
        (candidate.n as number) >= 0 &&
        (candidate.n as number) <= 6;
  }
}

function isTrieModel(value: object): boolean {
  const { nodes, words, nextId } = value as { nodes?: unknown; words?: unknown; nextId?: unknown };
  if (!Number.isSafeInteger(nextId) || (nextId as number) < 1) return false;
  if (!Array.isArray(nodes) || nodes.length < 1 || nodes.length > 32) return false;
  if (!Array.isArray(words) || words.length > 8 || !words.every((word) => typeof word === "string" && /^[a-z]{1,8}$/.test(word))) return false;
  return nodes.every((node) => {
    if (typeof node !== "object" || node === null) return false;
    const candidate = node as { id?: unknown; prefix?: unknown; char?: unknown; terminal?: unknown; children?: unknown };
    if (!Number.isSafeInteger(candidate.id)) return false;
    if (typeof candidate.prefix !== "string" || typeof candidate.char !== "string") return false;
    if (typeof candidate.terminal !== "boolean") return false;
    if (typeof candidate.children !== "object" || candidate.children === null) return false;
    return Object.values(candidate.children as Record<string, unknown>).every((child) => Number.isSafeInteger(child));
  });
}

function isHashKey(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && Math.abs(value) <= 100000;
}

function isHashTable(value: object): boolean {
  const { mode, buckets, slots } = value as { mode?: unknown; buckets?: unknown; slots?: unknown };
  if (mode !== "chaining" && mode !== "linear-probe") return false;
  if (!Array.isArray(buckets) || buckets.length !== 5 || !buckets.every(Array.isArray)) return false;
  const chain = buckets.flat();
  if (chain.length > 6 || !chain.every(isHashKey) || new Set(chain).size !== chain.length) return false;
  if (!buckets.every((bucket, index) => bucket.every((key) => ((key % 5) + 5) % 5 === index))) return false;
  if (!Array.isArray(slots) || (slots.length !== 5 && slots.length !== 10) ||
      !slots.every((slot) => slot === null || slot === "deleted" || isHashKey(slot))) return false;
  const keys = slots.filter(isHashKey);
  if (new Set(keys).size !== keys.length) return false;
  return slots.every((key, index) => {
    if (!isHashKey(key)) return true;
    for (let slot = ((key % slots.length) + slots.length) % slots.length; slot !== index; slot = (slot + 1) % slots.length) {
      if (slots[slot] === null) return false;
    }
    return true;
  });
}

function isRingBuffer(value: object): value is { slots: Array<number | null>; size: number; head: number } {
  const { slots, size, head } = value as { slots?: unknown; size?: unknown; head?: unknown };
  if (!Array.isArray(slots) || slots.length < 1 || slots.length > 12) return false;
  if (typeof size !== "number" || !Number.isInteger(size) || size < 0 || size > slots.length) return false;
  if (typeof head !== "number" || !Number.isInteger(head) || head < 0 || head >= slots.length) return false;
  return slots.every((slot, index) => {
    const offset = (index - head + slots.length) % slots.length;
    return offset < size ? Number.isSafeInteger(slot) : slot === null;
  });
}

const MAX_SCENARIO_TREE_DEPTH = 32;

function isTreeNode(value: unknown, depth: number): boolean {
  if (typeof value !== "object" || value === null) return false;
  if (depth > MAX_SCENARIO_TREE_DEPTH) return false;
  const node = value as { id?: unknown; value?: unknown; left?: unknown; right?: unknown };
  if (!Number.isSafeInteger(node.id) || !Number.isSafeInteger(node.value)) return false;
  if (node.left !== undefined && !isTreeNode(node.left, depth + 1)) return false;
  if (node.right !== undefined && !isTreeNode(node.right, depth + 1)) return false;
  return true;
}

function normalizeScenarioModel(kind: StructureKind, model: StructureModel): StructureModel {
  if (kind !== "bst" && kind !== "avl" && kind !== "tree-traversal" && kind !== "avl-rotations") return model;
  const tree = model as { root?: { id: number; value: number; left?: unknown; right?: unknown; height?: number }; nextId: number };
  let highestId = 0;
  const rebuild = (node?: { id: number; value: number; left?: unknown; right?: unknown; height?: number }): TreeNode | undefined => {
    if (!node) return undefined;
    const left = rebuild(node.left as typeof node);
    const right = rebuild(node.right as typeof node);
    highestId = Math.max(highestId, node.id);
    return {
      id: node.id,
      value: node.value,
      left,
      right,
      height: 1 + Math.max(left?.height ?? 0, right?.height ?? 0),
    };
  };
  const root = rebuild(tree.root);
  return { root, nextId: Math.max(highestId + 1, tree.nextId) };
}

// A random starting model for the RANDOMIZE button, driven by the loaded
// visualizer so it never needs the synchronous engine in the app bundle.
function randomModelFor(kind: StructureKind, visualizer: Visualizer<StructureModel>): StructureModel {
  const pick = () => Math.floor(Math.random() * 89) + 10;
  switch (kind) {
    case "stack":
      return { values: Array.from({ length: 4 }, pick) };
    case "queue":
      return { values: Array.from({ length: 5 }, pick) };
    case "bst": {
      let model: StructureModel = { nextId: 1 };
      for (let index = 0; index < 6; index += 1) model = visualizer.run(model, "insert", "", true).model;
      return model;
    }
    case "avl": {
      let model: StructureModel = { nextId: 1 };
      for (let index = 0; index < 7; index += 1) model = visualizer.run(model, "insert", "", true).model;
      return model;
    }
    case "heap": {
      let model: StructureModel = { values: [] };
      for (let index = 0; index < 7; index += 1) model = visualizer.run(model, "insert", "", true).model;
      return model;
    }
    case "heap-dual":
    case "tree-traversal":
    case "trie":
    case "avl-rotations":
      return visualizer.initialModel();
    case "graph": {
      const vertices = [0, 1, 2, 3, 4, 5];
      const edges: GraphEdge[] = [];
      for (let from = 0; from < vertices.length; from += 1) {
        for (let to = from + 1; to < vertices.length; to += 1) {
          if (Math.random() > 0.62) edges.push({ from, to, weight: Math.floor(Math.random() * 9) + 1 });
        }
      }
      return { vertices, edges, nextId: vertices.length };
    }
    case "big-o":
      return { n: Math.floor(Math.random() * 5) + 4 };
    case "array":
      return { values: Array.from({ length: 6 }, pick) };
    case "linked-list":
    case "monotonic-stack":
      return { values: Array.from({ length: 5 }, pick) };
    case "circular-queue":
    case "deque": {
      const model = visualizer.initialModel();
      if (!("slots" in model)) return model;
      return { ...model, slots: model.slots.map((value) => value === null ? null : pick()) };
    }
    case "call-stack":
      return { fn: "factorial", n: Math.floor(Math.random() * 7) };
    case "recursion-tree":
    case "backtracking-board":
      return visualizer.run(visualizer.initialModel(), OPERATIONS[kind][0].value, "", true).model;
    case "hash-table": {
      const model = visualizer.initialModel();
      return visualizer.run(model, "chaining", "", true).model;
    }
    case "sorting":
    case "counting-array":
      return { values: Array.from({ length: 8 }, () => Math.floor(Math.random() * 13) - 6) };
  }
}
