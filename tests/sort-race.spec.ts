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
