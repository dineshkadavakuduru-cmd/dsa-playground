import Link from "next/link";
import { SortRace } from "./SortRace";

export const metadata = {
  title: "Sort race — DSA Playground",
  description: "Compare seven sorting algorithms on the same input.",
};

export default function SortRacePage() {
  return (
    <main className="mx-auto max-w-lab px-5 py-8 md:px-8">
      <Link href="/lab" className="inline-flex min-h-11 items-center text-sm text-mist hover:text-bone">← Free-play labs</Link>
      <h1 className="mt-3 font-mono text-3xl font-semibold text-bone">Sort race</h1>
      <p className="mb-6 mt-2 max-w-2xl text-sm text-fog">
        One input, seven algorithms. Each tick is one key-order comparison or one array write per
        unfinished lane, including writes to temporary arrays. A swap counts as two writes.
        Setup, including counting sort’s range scan and zero-fill, is excluded.
        The final ranking measures counted operations on this input only, not runtime.
      </p>
      <SortRace />
    </main>
  );
}
