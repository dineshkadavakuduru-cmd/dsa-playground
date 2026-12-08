"use client";

import { useState } from "react";
import type { PracticeExercise } from "@/app/_lib/content/schema";

export function Practice({ exercises }: { exercises: PracticeExercise[] }) {
  return (
    <div className="flex flex-col gap-4">
      {exercises.map((exercise) => {
        if (exercise.kind === "predict-next-frame") return <PredictExercise key={exercise.id} exercise={exercise} />;
        if (exercise.kind === "order-steps") return <OrderExercise key={exercise.id} exercise={exercise} />;
        return <FillBlankExercise key={exercise.id} exercise={exercise} />;
      })}
    </div>
  );
}

function PredictExercise({ exercise }: { exercise: Extract<PracticeExercise, { kind: "predict-next-frame" }> }) {
  const [choice, setChoice] = useState<number | null>(null);
  const correct = choice === exercise.answer;

  return (
    <div data-testid={`practice-${exercise.id}`} className="rounded-panel border border-graphite bg-carbon p-5">
      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog">Predict the next frame</div>
      <p className="mt-2 text-[15px] leading-relaxed text-bone">{exercise.prompt}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {exercise.options.map((option, index) => {
          const stateClass =
            choice === null
              ? "border-graphite bg-obsidian text-mist hover:border-mist hover:text-bone"
              : index === exercise.answer
                ? "border-pulse/60 text-pulse"
                : index === choice
                  ? "border-coral/60 text-coral"
                  : "border-graphite text-fog";
          return (
            <button
              key={option}
              type="button"
              onClick={() => setChoice(index)}
              data-testid={`practice-${exercise.id}-opt-${index}`}
              className={`rounded-lab border px-3 py-2 font-mono text-[12px] transition-all active:translate-y-px max-md:min-h-11 max-md:min-w-11 ${stateClass}`}
            >
              {option}
            </button>
          );
        })}
      </div>
      {choice !== null && (
        <p role="status" className={`mt-3 text-[13px] leading-relaxed ${correct ? "text-pulse" : "text-coral"}`}>
          {correct ? "Correct. " : "Not quite. "}
          {exercise.explain}
        </p>
      )}
    </div>
  );
}

function OrderExercise({ exercise }: { exercise: Extract<PracticeExercise, { kind: "order-steps" }> }) {
  const [order, setOrder] = useState<number[]>(() => exercise.steps.map((_, index) => index));
  const [checked, setChecked] = useState(false);
  const correct = order.length === exercise.answer.length && order.every((value, index) => value === exercise.answer[index]);

  const move = (position: number, delta: number) => {
    setOrder((current) => {
      const target = position + delta;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[position], next[target]] = [next[target], next[position]];
      return next;
    });
    setChecked(false);
  };

  return (
    <div data-testid={`practice-${exercise.id}`} className="rounded-panel border border-graphite bg-carbon p-5">
      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog">Order the steps</div>
      <p className="mt-2 text-[15px] leading-relaxed text-bone">{exercise.prompt}</p>
      <ol className="mt-4 flex flex-col gap-2">
        {order.map((stepIndex, position) => (
          <li
            key={exercise.steps[stepIndex]}
            className="flex items-center justify-between gap-3 rounded-lab border border-graphite bg-obsidian px-3 py-2"
          >
            <span className="font-mono text-[12px] text-mist">{exercise.steps[stepIndex]}</span>
            <span className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => move(position, -1)}
                disabled={position === 0}
                aria-label={`Move "${exercise.steps[stepIndex]}" up`}
                data-testid={`practice-${exercise.id}-up-${position}`}
                className="h-7 w-7 rounded-lab border border-graphite font-mono text-[11px] text-mist transition-colors hover:border-mist hover:text-bone disabled:cursor-not-allowed disabled:opacity-35 max-md:min-h-11 max-md:min-w-11"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(position, 1)}
                disabled={position === order.length - 1}
                aria-label={`Move "${exercise.steps[stepIndex]}" down`}
                data-testid={`practice-${exercise.id}-down-${position}`}
                className="h-7 w-7 rounded-lab border border-graphite font-mono text-[11px] text-mist transition-colors hover:border-mist hover:text-bone disabled:cursor-not-allowed disabled:opacity-35 max-md:min-h-11 max-md:min-w-11"
              >
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setChecked(true)}
          data-testid={`practice-${exercise.id}-check`}
          className="rounded-lab bg-accent px-3 py-2 font-mono text-[11px] font-medium tracking-[0.06em] text-void transition-all hover:brightness-110 active:translate-y-px max-md:min-h-11"
        >
          CHECK ORDER
        </button>
        {checked && (
          <span role="status" className={`font-mono text-[11px] ${correct ? "text-pulse" : "text-coral"}`}>
            {correct ? "Correct order." : "Not yet — keep reordering."}
          </span>
        )}
      </div>
    </div>
  );
}

function FillBlankExercise({ exercise }: { exercise: Extract<PracticeExercise, { kind: "fill-blank" }> }) {
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState(false);
  const correct = value.trim().toLowerCase() === exercise.answer.trim().toLowerCase();

  return (
    <div data-testid={`practice-${exercise.id}`} className="rounded-panel border border-graphite bg-carbon p-5">
      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog">Fill the blank</div>
      <p className="mt-2 text-[15px] leading-relaxed text-bone">{exercise.prompt}</p>
      <pre className="mt-3 whitespace-pre-wrap break-words rounded-lab border border-graphite bg-obsidian px-3 py-2 font-mono text-[12px] text-mist">
        {exercise.code}
      </pre>
      <form
        className="mt-4 flex flex-wrap items-center gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setChecked(true);
        }}
      >
        <label className="flex items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog">Answer</span>
          <input
            type="text"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setChecked(false);
            }}
            data-testid={`practice-${exercise.id}-input`}
            aria-label="Your answer"
            className="h-9 w-40 rounded-lab border border-graphite bg-obsidian px-3 font-mono text-[12px] text-bone outline-none transition-colors focus:border-mist max-md:min-h-11"
          />
        </label>
        <button
          type="submit"
          data-testid={`practice-${exercise.id}-check`}
          className="rounded-lab bg-accent px-3 py-2 font-mono text-[11px] font-medium tracking-[0.06em] text-void transition-all hover:brightness-110 active:translate-y-px max-md:min-h-11"
        >
          CHECK
        </button>
      </form>
      {checked && (
        <p role="status" className={`mt-3 text-[13px] ${correct ? "text-pulse" : "text-coral"}`}>
          {correct ? "Correct." : "Not quite — try again."}
        </p>
      )}
    </div>
  );
}
