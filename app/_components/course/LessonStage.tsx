"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { useTransportShortcuts } from "../ShortcutProvider";
import { CanvasErrorBoundary } from "../CanvasErrorBoundary";
import { ArrayStrip, FrameArray, FrameCounts, FramePanels } from "../FrameCounts";
import {
  STRUCTURES,
  loadVisualizer,
  type StepFrame,
  type StructureKind,
} from "@/app/_lib/structures";

const StageCanvas = dynamic(() => import("../StageCanvas").then((module) => module.StageCanvas), {
  ssr: false,
  loading: () => <div className="stage-loading">CALIBRATING STAGE</div>,
});

export type StageFrameInfo = {
  index: number;
  total: number;
  title: string;
  narration: string;
  pseudocode: string;
  complexity: string;
};

type PredictEntry = {
  frame: number;
  prompt: string;
  options: string[];
  answer: number;
  explain: string;
};

type LessonStageProps = {
  visualizer: string;
  scenario?: { op: string; input: string };
  predict?: PredictEntry[];
  onFrameChange?: (info: StageFrameInfo) => void;
};

export function LessonStage({ visualizer, scenario, predict, onFrameChange }: LessonStageProps) {
  const kind = visualizer as StructureKind;
  const known = kind in STRUCTURES;

  const [frames, setFrames] = useState<StepFrame[]>([]);

  // The visualizer chunk loads lazily, so the stage renders its unavailable
  // placeholder until it resolves; predictions still gate on the frames that
  // arrive.
  useEffect(() => {
    if (!known) {
      setFrames([]);
      return;
    }
    let cancelled = false;
    void loadVisualizer(kind).then((loaded) => {
      if (cancelled) return;
      const model = loaded.initialModel();
      setFrames(scenario ? loaded.run(model, scenario.op, scenario.input).frames : loaded.initialFrames(model));
    });
    return () => {
      cancelled = true;
    };
  }, [kind, known, scenario]);

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [solved, setSolved] = useState<Record<number, boolean>>({});
  const [wrong, setWrong] = useState<Record<number, boolean>>({});

  const total = frames.length;
  const frameIndex = Math.min(index, Math.max(total - 1, 0));
  const frame = frames[frameIndex];
  const labeledNodes = frame?.nodes.filter((node) => node.label || node.detail);

  // The earliest unsolved prediction is the furthest frame the learner may
  // advance to: they must answer it before stepping past.
  const firstUnsolvedGate = useMemo(() => {
    if (!predict) return undefined;
    const pending = predict
      .map((entry) => entry.frame)
      .filter((frame) => !solved[frame])
      .sort((a, b) => a - b);
    return pending.length > 0 ? pending[0] : undefined;
  }, [predict, solved]);

  const maxReachable = firstUnsolvedGate === undefined ? total - 1 : Math.min(firstUnsolvedGate, total - 1);
  const gate = predict?.find((entry) => entry.frame === frameIndex);
  const gated = Boolean(gate) && !solved[frameIndex];
  const canForward = frameIndex < total - 1 && frameIndex < maxReachable;
  const canBack = frameIndex > 0;

  useEffect(() => {
    if (!frame || !onFrameChange) return;
    onFrameChange({
      index: frameIndex,
      total,
      title: frame.title,
      narration: frame.narration,
      pseudocode: frame.pseudocode,
      complexity: frame.complexity,
    });
  }, [frame, frameIndex, total, onFrameChange]);

  // Playback advances only when the learner presses play: we never autoplay on
  // mount, so `prefers-reduced-motion` is honored by default. A live prediction
  // gate pauses so the learner can answer.
  useEffect(() => {
    if (!playing) return;
    if (gated || !canForward) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setIndex((current) => Math.min(current + 1, total - 1));
    }, Math.max(260, 980 / speed));
    return () => window.clearTimeout(timer);
  }, [playing, gated, canForward, frameIndex, total, speed]);

  const goTo = (next: number) => {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(total - 1, next)));
  };

  const stepBack = () => goTo(frameIndex - 1);
  const stepForward = () => {
    setPlaying(false);
    if (canForward) setIndex(frameIndex + 1);
  };
  const restart = () => goTo(0);
  const togglePlayback = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (frameIndex >= total - 1) {
      setIndex(0);
      setPlaying(true);
      return;
    }
    if (!canForward) return;
    setPlaying(true);
  };

  const answerGate = (entry: PredictEntry, choice: number) => {
    if (choice === entry.answer) {
      setSolved((current) => ({ ...current, [frameIndex]: true }));
      setWrong((current) => ({ ...current, [frameIndex]: false }));
    } else {
      setWrong((current) => ({ ...current, [frameIndex]: true }));
    }
  };

  // Global keyboard control (Space / ← / →) is owned by ShortcutProvider: the
  // handler ignores form fields and interactive targets, so a focused button
  // still activates with Space. The toolbar below stays focusable and keeps
  // aria-keyshortcuts for discoverability.
  useTransportShortcuts(total > 0 ? { toggle: togglePlayback, stepBack, stepForward } : null);

  if (!known || total === 0 || !frame) {
    return (
      <div className="rounded-panel border border-graphite bg-carbon p-5 font-mono text-[12px] text-fog">
        This stage is unavailable.
      </div>
    );
  }

  return (
    <div className="rounded-panel border border-graphite bg-carbon shadow-hairline">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-panel border-b border-graphite px-5 py-4">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-fog">3D STAGE</div>
          <div className="mt-1 text-[13px] text-mist" data-testid="lesson-frame-counter">
            Frame {frameIndex + 1} <span className="text-fog">/ {total}</span>
          </div>
        </div>
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">active</span>
        </span>
      </div>

      {/* On mobile, keep the sticky toolbar within the canvas area so it
          scrolls away before narration and predictions reach the top. */}
      <div className="flex flex-col md:contents">
        <div className="relative h-[300px] overflow-hidden bg-void md:h-[420px]">
          <CanvasErrorBoundary>
            <StageCanvas frame={frame} kind={kind} />
          </CanvasErrorBoundary>
        </div>

        <div
          role="toolbar"
          aria-label="Playback controls"
          aria-keyshortcuts="Space ArrowLeft ArrowRight"
          tabIndex={0}
          data-testid="lesson-stage-controls"
          className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-graphite bg-obsidian px-5 py-4 max-md:order-first max-md:border-b md:rounded-b-panel md:border-t"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={stepBack}
              disabled={!canBack}
              aria-label="Step back one frame"
              data-testid="lesson-step-back"
              className="h-10 w-10 rounded-lab border border-graphite bg-obsidian font-mono text-[13px] text-mist transition-all hover:border-mist hover:text-bone active:translate-y-px disabled:cursor-not-allowed disabled:opacity-35 max-md:min-h-11 max-md:min-w-11"
            >
              ←
            </button>
            <button
              type="button"
              onClick={togglePlayback}
              disabled={total < 2}
              aria-label={playing ? "Pause playback" : "Play frames"}
              data-testid="lesson-play"
              className="h-10 w-10 rounded-lab bg-accent font-mono text-[13px] text-void transition-all hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-35 max-md:min-h-11 max-md:min-w-11"
            >
              {playing ? "Ⅱ" : "▶"}
            </button>
            <button
              type="button"
              onClick={stepForward}
              disabled={!canForward}
              aria-label="Step forward one frame"
              data-testid="lesson-step-forward"
              className="h-10 w-10 rounded-lab border border-graphite bg-obsidian font-mono text-[13px] text-mist transition-all hover:border-mist hover:text-bone active:translate-y-px disabled:cursor-not-allowed disabled:opacity-35 max-md:min-h-11 max-md:min-w-11"
            >
              →
            </button>
            <button
              type="button"
              onClick={restart}
              disabled={frameIndex === 0}
              aria-label="Restart playback from first frame"
              data-testid="lesson-restart"
              className="h-10 w-10 rounded-lab border border-graphite bg-obsidian font-mono text-[13px] text-mist transition-all hover:border-mist hover:text-bone active:translate-y-px disabled:cursor-not-allowed disabled:opacity-35 max-md:min-h-11 max-md:min-w-11"
            >
              ↺
            </button>
          </div>
          <label className="flex flex-1 items-center gap-3">
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-fog">Speed</span>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              aria-label="Playback speed"
              className="h-1 w-full min-w-[120px] cursor-pointer accent-accent max-md:min-h-11"
            />
            <span className="w-10 shrink-0 text-right font-mono text-[10px] text-fog">{speed.toFixed(1)}x</span>
          </label>
        </div>
      </div>

      <FrameCounts counts={frame.counts} />
      <FrameArray label={frame.arrayLabel} values={frame.array} />
      {(kind === "heap" || kind === "heap-dual") && frame.array && (
        <ArrayStrip values={frame.array} activeIndices={frame.activeIndices ?? []} />
      )}
      <FramePanels panels={frame.panels} />
      <div className="flex flex-wrap gap-2 border-t border-graphite px-5 py-3">
        {frames.map((item, position) => (
          <button
            key={item.id}
            type="button"
            onClick={() => goTo(position)}
            disabled={position > maxReachable}
            aria-label={`${String(position + 1).padStart(2, "0")} — go to frame ${position + 1}`}
            aria-current={position === frameIndex ? "step" : undefined}
            data-testid={`lesson-frame-${position + 1}`}
            className="rounded-[4px] border border-graphite px-2 py-1.5 font-mono text-[10px] text-fog transition-all hover:border-mist hover:text-bone disabled:cursor-not-allowed disabled:opacity-30 aria-[current=step]:border-accent aria-[current=step]:bg-accent/10 aria-[current=step]:text-accent max-md:min-h-11 max-md:min-w-11"
          >
            {String(position + 1).padStart(2, "0")}
          </button>
        ))}
      </div>

      <div className="current-narration border-t border-graphite bg-obsidian/60 px-5 py-4" aria-live="polite" aria-atomic="true">
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">{frame.title}</div>
        <p className="mt-2 text-[14px] leading-relaxed text-bone">{frame.narration}</p>
        <code className="mt-3 block font-mono text-[11px] leading-relaxed text-fog">{frame.pseudocode}</code>
      </div>
      <p className="sr-only" data-testid="lesson-scene-summary">
        {labeledNodes?.length
          ? `Stage values: ${labeledNodes.map((node) => `${node.label}${node.detail ? ` (${node.detail})` : ""}${node.active ? " active" : ""}`).join(", ")}.`
          : "The stage has no labeled values in this frame."}
      </p>

      {gated && gate && (
        <div
          data-testid="lesson-predict"
          className="border-t border-accent/40 bg-accent/5 px-5 py-4"
          aria-live="polite"
        >
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">Predict</div>
          <p className="mt-2 text-[14px] font-medium text-bone">{gate.prompt}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {gate.options.map((option, choice) => (
              <button
                key={option}
                type="button"
                onClick={() => answerGate(gate, choice)}
                data-testid={`lesson-predict-opt-${choice}`}
                className={`rounded-lab border px-3 py-2 font-mono text-[12px] transition-all active:translate-y-px max-md:min-h-11 max-md:min-w-11 ${
                  wrong[frameIndex] && choice !== gate.answer
                    ? "border-coral/60 text-coral"
                    : "border-graphite bg-obsidian text-mist hover:border-mist hover:text-bone"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
          {wrong[frameIndex] && (
            <p className="mt-3 text-[13px] leading-relaxed text-coral" role="status">
              Not quite. {gate.explain}
            </p>
          )}
        </div>
      )}

      {!gated && gate && solved[frameIndex] && (
        <div className="border-t border-pulse/40 bg-pulse/5 px-5 py-3" role="status">
          <span className="font-mono text-[11px] text-pulse">Correct. {gate.explain}</span>
        </div>
      )}
    </div>
  );
}
