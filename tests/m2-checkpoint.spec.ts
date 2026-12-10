import { expect, test } from "@playwright/test";
import { getOrderedLessons } from "../app/_lib/content";

test.use({ reducedMotion: "reduce" });

const totals: Record<string, Record<string, number>> = {
  chaining: { probes: 1, comparisons: 2, collisions: 1, writes: 1 },
  "hash-functions": { probes: 1, comparisons: 2, collisions: 1, writes: 1 },
  "open-addressing": { probes: 4, comparisons: 2, collisions: 2, writes: 1 },
  "load-factor-and-rehashing": { probes: 4, scanned: 5, moved: 3 },
  "hash-set-and-map-patterns": { lookups: 7, writes: 6 },
  subsets: { outputs: 4 },
  "recursion-trees-and-memoization": { calls: 7, cacheHits: 2, value: 3 },
  permutations: { outputs: 2 },
  "n-queens": { checks: 60, prunes: 44, solutions: 2 },
  "backtracking-template": { outputs: 2 },
  "merge-sort": { Comparisons: 5, Swaps: 0, Writes: 16 },
  "bubble-sort": { Comparisons: 6, Swaps: 4, Writes: 8 },
  "selection-sort": { Comparisons: 6, Swaps: 2, Writes: 4 },
  "insertion-sort": { Comparisons: 6, Swaps: 0, Writes: 7 },
  quicksort: { Comparisons: 4, Swaps: 2, Writes: 4 },
  "heap-sort": { Comparisons: 6, Swaps: 4, Writes: 8 },
  "counting-sort": { Comparisons: 0, Swaps: 0, Writes: 16 },
  "binary-search-and-bounds": { Comparisons: 4 },
  "search-on-the-answer": { "Feasibility tests": 3, "Pile reads": 12 },
};

for (const { module, lesson } of getOrderedLessons().filter(({ lesson }) => lesson.id in totals)) {
  test(`M2 lesson ${lesson.id} displays the reference counts`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/course/${module.id}/${lesson.id}`);
    const counter = page.getByTestId("lesson-frame-counter");
    await expect(counter).toBeVisible();
    const total = Number((await counter.innerText()).split("/")[1]);
    for (const prediction of lesson.visualize.predict ?? []) {
      await page.getByTestId(`lesson-frame-${prediction.frame + 1}`).click();
      await expect(page.getByTestId("lesson-predict")).toBeVisible();
      await page.getByTestId(`lesson-predict-opt-${prediction.answer}`).click();
    }
    await page.getByTestId(`lesson-frame-${total}`).click();
    await expect(counter).toHaveText(`Frame ${total} / ${total}`);
    const counts = page.locator('dl[aria-label="Algorithm counters"]');
    for (const [label, value] of Object.entries(totals[lesson.id])) {
      await expect(counts.getByText(label, { exact: true }).locator("..").locator("dd")).toHaveText(String(value));
    }
    await expect(page.locator("canvas")).toHaveCount(1);
  });
}

test("M2 roadmap lists published modules and labels later content as coming soon", async ({ page }) => {
  await page.goto("/course");
  for (const moduleId of ["hashing", "recursion-and-backtracking", "sorting-and-searching"]) {
    await expect(page.getByTestId(`module-node-${moduleId}`)).toBeVisible();
  }
  const upcoming = page.getByRole("region", { name: "Coming soon" });
  await expect(upcoming.getByText("Graphs", { exact: true })).toBeVisible();
  await expect(upcoming.getByRole("link")).toHaveCount(0);
});

test("hash-table lab searches through a tombstone and rebuilds the table", async ({ page }) => {
  await page.goto("/hash-table");
  const next = page.getByTestId("step-forward");
  const counts = page.getByLabel("Algorithm counters");
  for (const [operation, input, result] of [
    ["delete", "6", "Mark tombstone"],
    ["search", "11", "Key found"],
    ["rehash", undefined, "Rehash complete"],
  ] as const) {
    await page.getByTestId("operation-select").selectOption(operation);
    if (input !== undefined) await page.getByTestId("operation-input").fill(input);
    await page.getByTestId("run-operation").click();
    await expect(next).toBeEnabled();
    while (await next.isEnabled()) await next.click();
    await expect(page.getByText(result, { exact: true })).toBeVisible();
  }
  await expect(counts.getByText("moved", { exact: true }).locator("..").locator("dd")).toHaveText("2");
  await expect(page.locator("canvas")).toHaveCount(1);
});
