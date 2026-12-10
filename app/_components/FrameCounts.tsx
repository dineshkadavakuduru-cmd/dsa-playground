export function FrameCounts({ counts }: { counts?: Record<string, number> }) {
  if (!counts) return null;
  return (
    <dl aria-label="Algorithm counters" className="flex flex-wrap gap-x-4 gap-y-1 border-t border-graphite px-4 py-2 font-mono text-xs text-fog">
      {Object.entries(counts).map(([label, count]) => (
        <div key={label} className="flex gap-2">
          <dt>{label}</dt><dd className="text-bone">{count}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FrameArray({ label, values }: { label?: string; values?: string[] }) {
  if (!label || !values) return null;
  return <p className="border-t border-graphite px-4 py-2 font-mono text-xs text-mist">{label}: [{values.join(", ")}]</p>;
}
