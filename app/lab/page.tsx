import Link from "next/link";
import { SearchTrigger } from "@/app/_components/SiteSearch";
import { STRUCTURES, type StructureKind } from "@/app/_lib/structures";

export const metadata = {
  title: "Lab — DSA Playground",
  description: "Free-play visualizers for every data structure in the course.",
};

export default function LabPage() {
  const ids = Object.keys(STRUCTURES) as StructureKind[];
  return (
    <main className="mx-auto max-w-lab px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.34em] text-fog">Lab</p>
        <SearchTrigger />
      </div>
      <h1 className="mt-3 font-mono text-3xl font-semibold tracking-tight text-bone">
        Free-play visualizers
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-fog">
        Every structure from the course, with its full operation bench. Run an operation, step
        through the frames, and copy a shareable scenario link.
      </p>
      <Link href="/sort-race" className="mt-3 inline-flex min-h-11 items-center text-sm text-signal hover:text-bone">Open Sort race →</Link>

      <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ids.map((id) => {
          const meta = STRUCTURES[id];
          return (
            <li key={id}>
              <Link
                href={`/${id}`}
                className="group flex h-full flex-col justify-between gap-4 rounded-panel border border-graphite bg-carbon p-5 transition-colors hover:border-fog"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-mono text-lg text-bone">{meta.label}</h2>
                    <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-fog">
                      {meta.short}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-fog">{meta.description}</p>
                </div>
                <span className="font-mono text-[11px] text-signal">{meta.complexity}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
