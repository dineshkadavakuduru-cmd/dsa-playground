import type { Lesson } from "@/app/_lib/content";

type Diagram = Extract<Lesson["concept"][number], { kind: "explainer" }>["explainer"];

const descriptions: Record<Diagram, string> = {
  "big-o-curve": "Representative growth on a shared scale: constant, logarithmic, linear, and quadratic.",
  "memory-layout": "Five contiguous slots labelled zero through four. Index three is addressed directly from the base.",
  "pointer-travel": "Two endpoints point inward along a row of indexed slots.",
  "call-stack-flow": "Three pending call frames. The most recent frame returns before the two beneath it.",
};

const growthCurves = [
  { name: "n²", path: "M 40 99 L 92 92 144 80 196 63 248 41 300 14", color: "text-mist" },
  { name: "n", path: "M 40 99 L 92 97 144 94 196 92 248 89 300 87", color: "text-pulse" },
  { name: "log n", path: "M 40 99 L 92 97 144 97 196 94 248 94 300 94", color: "text-progress" },
  { name: "1", path: "M 40 99 H 300", color: "text-fog" },
];

export function ConceptDiagram({ diagram }: { diagram: Diagram }) {
  return (
    <div className="mt-3 max-w-lg">
      <svg role="img" aria-label={descriptions[diagram]} viewBox="0 0 340 124" className="w-full font-mono text-[11px] text-fog">
        {diagram === "big-o-curve" ? (
          <>
            <path d="M 26 14 V 102 H 315" fill="none" className="stroke-smoke" />
            <text x="310" y="119" fill="currentColor">n</text>
            {growthCurves.map(({ name, path, color }) => (
              <path key={name} d={path} pathLength="1" stroke="currentColor" strokeWidth="2" fill="none" className={`concept-trace ${color}`} />
            ))}
          </>
        ) : diagram === "call-stack-flow" ? (
          <>
            {["factorial(0)", "factorial(1)", "factorial(2)"].map((call, index) => (
              <g key={call} transform={`translate(76 ${9 + index * 36})`} className={index === 0 ? "text-progress" : "text-fog"}>
                <rect width="188" height="30" rx="4" className="fill-obsidian" stroke="currentColor" />
                <text x="94" y="19" textAnchor="middle" fill="currentColor">{call}</text>
              </g>
            ))}
            <path d="M 60 97 V 18 l -5 6 m 5 -6 l 5 6" pathLength="1" fill="none" stroke="currentColor" strokeWidth="2" className="concept-trace text-progress" />
          </>
        ) : (
          <>
            {[0, 1, 2, 3, 4].map((index) => (
              <g key={index} transform={`translate(${28 + index * 58} 34)`} className={diagram === "memory-layout" && index === 3 ? "text-progress" : "text-fog"}>
                <rect width="52" height="38" rx="4" className="fill-obsidian" stroke="currentColor" />
                <text x="26" y="23" textAnchor="middle" fill="currentColor">{index}</text>
              </g>
            ))}
            {diagram === "memory-layout" ? (
              <>
                <path d="M 54 86 H 228 l -6 -5 m 6 5 l -6 5" pathLength="1" stroke="currentColor" strokeWidth="2" fill="none" className="concept-trace text-progress" />
                <text x="54" y="108" fill="currentColor">base + 3 × slot width</text>
              </>
            ) : (
              <path d="M 54 86 H 112 l -6 -5 m 6 5 l -6 5 M 286 86 H 228 l 6 -5 m -6 5 l 6 5"
                pathLength="1" stroke="currentColor" strokeWidth="2" fill="none" className="concept-trace text-progress" />
            )}
          </>
        )}
      </svg>
      {diagram === "big-o-curve" && (
        <ul aria-hidden="true" className="mt-1 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px]">
          {growthCurves.map(({ name, color }) => <li key={name} className={color}>{name}</li>)}
        </ul>
      )}
    </div>
  );
}
