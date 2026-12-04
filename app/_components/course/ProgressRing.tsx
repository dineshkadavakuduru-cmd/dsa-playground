"use client";

type ProgressRingProps = {
  value: number;
  label?: string;
  size?: number;
};

// Neutral progress ring. The acid accent is reserved for the active/primary
// state, so progress uses the mist tier for the fill and graphite for the track.
export function ProgressRing({ value, label = "Progress", size = 72 }: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(1, value));
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);
  const percent = Math.round(clamped * 100);

  return (
    <div className="inline-flex items-center gap-3">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${label}: ${percent}%`}
        className="shrink-0 -rotate-90"
      >
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-graphite" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-mist transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
        />
      </svg>
      <div className="min-w-0">
        <div className="font-mono text-[16px] text-bone">{percent}%</div>
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog">{label}</div>
      </div>
    </div>
  );
}
