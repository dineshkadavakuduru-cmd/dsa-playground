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

export function ArrayStrip({
  values,
  activeIndices = [],
  label = "Heap array",
  hint = "index-addressable",
}: {
  values: string[];
  activeIndices?: number[];
  label?: string;
  hint?: string;
}) {
  return (
    <div className="array-strip border-t border-graphite bg-obsidian/60 px-5 py-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ash">{label}</span>
        <span className="font-mono text-[10px] text-fog">{hint}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {values.map((value, index) => {
          const active = activeIndices.includes(index);
          return (
            <div
              key={`${index}-${value}`}
              data-testid="array-cell"
              aria-current={active ? "step" : undefined}
              aria-label={`Index ${index}: ${value}${active ? ", active" : ""}`}
              className={`flex min-w-[54px] flex-col items-center rounded-[4px] border px-2 py-2 transition-all ${
                active ? "border-accent bg-accent/10" : "border-graphite bg-void"
              }`}
            >
              <span className={`font-mono text-[10px] ${active ? "text-accent" : "text-ash"}`}>[{index}]</span>
              <span className={`font-mono text-[13px] ${active ? "text-accent" : "text-bone"}`}>{value}</span>
              {active && <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-accent">active</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function FramePanels({
  panels,
}: {
  panels?: Array<{ label: string; values: string[]; activeIndices?: number[] }>;
}) {
  if (!panels || panels.length === 0) return null;
  return (
    <div className="border-t border-graphite px-4 py-3" aria-label="Live state panels">
      <div className="flex flex-col gap-2">
        {panels.map((panel, panelIndex) => {
          const activeIndices = panel.activeIndices ?? [];
          return (
            <div key={`${panel.label}-${panelIndex}`} className="flex flex-wrap items-center gap-2">
              <span className="min-w-[120px] font-mono text-[10px] uppercase tracking-[0.1em] text-ash">
                {panel.label}
                {activeIndices.length > 0 && <span className="ml-2 normal-case tracking-normal text-accent">● active</span>}
              </span>
              <span className="flex flex-wrap gap-1.5">
                {panel.values.length === 0 ? (
                  <span className="font-mono text-[11px] text-fog">empty</span>
                ) : (
                  panel.values.map((value, index) => {
                    const active = activeIndices.includes(index);
                    return (
                      <span
                        key={`${index}-${value}`}
                        data-testid="panel-cell"
                        className={`rounded-[4px] border px-2 py-1 font-mono text-[11px] ${
                          active ? "border-accent bg-accent/10 text-accent" : "border-graphite bg-void text-mist"
                        }`}
                      >
                        {value}
                      </span>
                    );
                  })
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
