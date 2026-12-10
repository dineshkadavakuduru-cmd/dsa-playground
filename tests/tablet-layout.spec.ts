import { expect, test } from "@playwright/test";

// Regression: in the single-column tablet range the lesson sidebar used to be
// sticky. It then floated over the stage and swallowed clicks on the frame
// strip. The sidebar must stay in flow below `lg`, and remain sticky in the
// three-column layout at `lg` and above.
test.use({ reducedMotion: "reduce" });

const ROUTE = "/course/recursion-and-backtracking/n-queens";

async function frameHit(page: import("@playwright/test").Page) {
  await page.evaluate(() => {
    document.querySelector('[data-testid="lesson-frame-2"]')?.scrollIntoView({ block: "center" });
  });
  return page.evaluate(() => {
    const button = document.querySelector('[data-testid="lesson-frame-2"]');
    if (!(button instanceof HTMLElement)) return null;
    const rect = button.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    const aside = document.querySelector("aside");
    const asideRect = aside?.getBoundingClientRect();
    const overlaps = asideRect
      ? !(asideRect.right < rect.left || asideRect.left > rect.right || asideRect.bottom < rect.top || asideRect.top > rect.bottom)
      : false;
    return {
      hitIsButton: hit === button,
      hitTag: hit?.tagName ?? null,
      overlaps,
      asidePosition: aside ? getComputedStyle(aside).position : null,
    };
  });
}

for (const width of [768, 1000, 1023]) {
  test(`lesson sidebar stays in flow at ${width}px and never covers the frame strip`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 800 });
    const response = await page.goto(ROUTE);
    expect(response?.status()).toBe(200);
    await expect(page.locator('[data-testid="lesson-frame-2"]')).toBeVisible({ timeout: 60_000 });

    const hit = await frameHit(page);
    expect(hit).not.toBeNull();
    expect(hit!.asidePosition).toBe("static");
    expect(hit!.overlaps, `sidebar overlaps frame strip at ${width}px`).toBe(false);
    expect(hit!.hitIsButton, `frame strip is covered by <${hit!.hitTag}> at ${width}px`).toBe(true);

    await page.locator('[data-testid="lesson-frame-2"]').click();
    await expect(page.locator('[data-testid="lesson-frame-counter"]')).toContainText("Frame 2");
  });
}

test("lesson sidebar is sticky in the three-column layout at 1024px", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1024, height: 800 });
  const response = await page.goto(ROUTE);
  expect(response?.status()).toBe(200);
  await expect(page.locator('[data-testid="lesson-frame-2"]')).toBeVisible({ timeout: 60_000 });

  const hit = await frameHit(page);
  expect(hit).not.toBeNull();
  expect(hit!.asidePosition).toBe("sticky");
  expect(hit!.overlaps).toBe(false);
  expect(hit!.hitIsButton).toBe(true);
});
