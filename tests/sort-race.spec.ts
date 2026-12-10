import { expect, test } from "@playwright/test";

test("Sort race starts every lane on one input and keeps its counters tied to the trace", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await page.goto("/sort-race"))?.status()).toBe(200);
  await page.getByLabel("Shared sort input").fill("3 1 2 1");
  await page.getByRole("button", { name: "Prepare race" }).click();
  await expect(page.getByTestId("sort-race-lane")).toHaveCount(7);
  for (const lane of await page.getByTestId("sort-race-lane").all()) {
    await expect(lane.getByTestId("sort-race-values")).toHaveText("3, 1, 2, 1");
    await expect(lane.getByText("Comparisons", { exact: true }).locator("..")).toHaveText("Comparisons0");
  }
  const next = page.getByRole("button", { name: "Step all sorts" });
  await expect(next).toBeEnabled();
  while (await next.isEnabled()) await next.click();
  for (const lane of await page.getByTestId("sort-race-lane").all()) {
    await expect(lane.getByTestId("sort-race-values")).toHaveText("1, 1, 2, 3");
  }
  const bubble = page.getByRole("region", { name: "Bubble sort" });
  await expect(bubble.getByText("Swaps", { exact: true }).locator("..")).toHaveText("Swaps4");
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

// Independent reference totals: comparisons, swaps, writes in lane order.
const presets = [
  ["Random", [7, 2, 5, 1, 8, 3, 6, 4], [[25,14,28],[28,6,12],[19,0,21],[17,0,48],[14,8,16],[24,18,36],[0,0,31]]],
  ["Nearly sorted", [1, 2, 3, 5, 4, 6, 7, 8], [[13,1,2],[28,1,2],[8,0,8],[13,0,48],[25,1,2],[28,23,46],[0,0,31]]],
  ["Reversed", [8, 7, 6, 5, 4, 3, 2, 1], [[28,28,56],[28,4,8],[28,0,35],[12,0,48],[28,4,8],[24,16,32],[0,0,31]]],
  ["Few unique values", [2, 1, 2, 1, 2, 1, 2, 1], [[25,10,20],[28,4,8],[16,0,17],[16,0,48],[16,4,8],[20,10,20],[0,0,25]]],
] as const;

for (const [preset, input, reference] of presets) {
  test(`Sort race ${preset} matches every reference lane`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/sort-race");
    await page.getByRole("button", { name: preset, exact: true }).click();
    const next = page.getByRole("button", { name: "Step all sorts" });
    await expect(next).toBeEnabled();
    await expect(page.getByLabel("Shared sort input")).toHaveValue(input.join(" "));
    const ticks = Math.max(...reference.map(([comparisons, , writes]) => comparisons + writes));
    for (let tick = 0; tick < ticks; tick++) await next.click();
    await expect(page.getByText(`Tick ${ticks} / ${ticks}`, { exact: true })).toBeVisible();
    await expect(next).toBeDisabled();
    const lanes = await page.getByTestId("sort-race-lane").all();
    const ranking = page.getByRole("region", { name: "Operations to finish on this input" });
    const expectedOperations = reference.map(([comparisons, , writes]) => comparisons + writes).sort((a, b) => a - b);
    const rankingRows = await ranking.getByRole("listitem").allTextContents();
    expect(rankingRows.map((row) => Number(row.match(/(\d+) operations$/)?.[1]))).toEqual(expectedOperations);
    for (const [index, lane] of lanes.entries()) {
      await expect(lane.getByTestId("sort-race-values")).toHaveText([...input].sort((a, b) => a - b).join(", "));
      await expect(lane.locator("dd")).toHaveText(reference[index].map(String));
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  });
}
