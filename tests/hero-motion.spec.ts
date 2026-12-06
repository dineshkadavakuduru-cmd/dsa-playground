import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

const SEED_LESSON = "/course/foundations/what-is-a-data-structure";

test("landing hero renders a static frame when motion is reduced", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/", { waitUntil: "load", timeout: 120_000 });
  await expect(page.getByTestId("hero-scene")).toBeVisible();
  await expect(page.getByTestId("hero-scene")).toHaveAttribute("data-motion", "static");
  await expect(page.getByTestId("hero-motion-status")).toHaveAttribute("data-motion", "static");
  await expect(page.getByRole("link", { name: "START COURSE" })).toBeVisible();
});

test("lesson stage does not autoplay when motion is reduced", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto(SEED_LESSON, { waitUntil: "load", timeout: 120_000 });
  await expect(page.getByTestId("lesson-frame-counter")).toHaveText(/Frame 1 \/ \d+/);
  await expect(page.getByTestId("lesson-play")).toHaveAccessibleName("Play frames");
  await page.waitForTimeout(2000);
  await expect(page.getByTestId("lesson-frame-counter")).toHaveText(/Frame 1 \/ \d+/);
});

test("Cmd/Ctrl+K opens search and navigates to a lesson", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/", { waitUntil: "load", timeout: 120_000 });
  // This switches from the server default after React runs the mount effects.
  await expect(page.getByTestId("hero-motion-status")).toHaveAttribute("data-motion", "static");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search lessons" });
  await expect(dialog).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Search lessons" });
  await expect(search).toBeFocused();
  await search.fill("data structure");
  await expect(dialog.getByRole("link").first()).toHaveAttribute("href", SEED_LESSON);
  await page.keyboard.press("ArrowDown");
  await expect(dialog.getByRole("link").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/course\/foundations\/what-is-a-data-structure$/, { timeout: 120_000 });
});
