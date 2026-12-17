import { expect, test } from "@playwright/test";
import { getOrderedLessons } from "../app/_lib/content";

test.use({ reducedMotion: "reduce" });

test("M3 tree traversals lesson shows the live call stack and reference counts", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/course/trees/tree-traversals");
  const counter = page.getByTestId("lesson-frame-counter");
  await expect(counter).toHaveText("Frame 1 / 29");

  const predictions = [
    { frame: 4, answer: 0 },
    { frame: 12, answer: 2 },
  ];
  for (const prediction of predictions) {
    await page.getByTestId(`lesson-frame-${prediction.frame + 1}`).click();
    await expect(page.getByTestId("lesson-predict")).toBeVisible();
    await page.getByTestId(`lesson-predict-opt-${prediction.answer}`).click();
    await expect(page.getByTestId("lesson-predict")).toHaveCount(0);
  }

  await page.getByTestId("lesson-frame-5").click();
  await expect(counter).toHaveText("Frame 5 / 29");
  const panels = page.getByLabel("Live state panels");
  await expect(panels).toContainText("Call stack");
  await expect(panels).toContainText("Output");
  await expect(panels.getByTestId("panel-cell")).toHaveText(["8", "3", "8", "3"]);

  await page.getByTestId("lesson-frame-29").click();
  await expect(counter).toHaveText("Frame 29 / 29");
  const counts = page.locator('dl[aria-label="Algorithm counters"]');
  for (const [label, value] of Object.entries({ visited: 9, stack: 0 })) {
    await expect(counts.getByText(label, { exact: true }).locator("..").locator("dd")).toHaveText(String(value));
  }
  await expect(page.locator("canvas")).toHaveCount(1);
});

test("M3 extract-min lesson syncs the array strip, tree, and reference counts", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/course/heaps-and-priority-queues/extract-min-and-sift-down");
  const counter = page.getByTestId("lesson-frame-counter");
  await expect(counter).toHaveText("Frame 1 / 4");

  await page.getByTestId("lesson-frame-2").click();
  await expect(page.getByTestId("lesson-predict")).toBeVisible();
  await page.getByTestId("lesson-predict-opt-1").click();

  await page.getByTestId("lesson-frame-3").click();
  await expect(page.getByTestId("lesson-predict")).toBeVisible();
  await page.getByTestId("lesson-predict-opt-2").click();
  const cells = page.getByTestId("array-cell");
  await expect(cells).toHaveCount(5);
  await expect(cells.nth(0)).toHaveAttribute("aria-label", "Index 0: 3, active");
  await expect(cells.nth(2)).toHaveAttribute("aria-label", "Index 2: 7, active");
  await expect(page.locator('[data-testid="array-cell"][aria-current="step"]')).toHaveCount(2);

  await page.getByTestId("lesson-frame-4").click();
  await expect(counter).toHaveText("Frame 4 / 4");
  const counts = page.locator('dl[aria-label="Algorithm counters"]');
  for (const [label, value] of Object.entries({ comparisons: 2, swaps: 1 })) {
    await expect(counts.getByText(label, { exact: true }).locator("..").locator("dd")).toHaveText(String(value));
  }
  await expect(cells.nth(0)).toHaveAttribute("aria-label", "Index 0: 3");
  await expect(page.locator('[data-testid="array-cell"][aria-current="step"]')).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(1);
});

test("M3 roadmap publishes Trees and Heaps while later modules stay honestly coming soon", async ({ page }) => {
  const lessons = getOrderedLessons();
  const earlier = lessons.filter(({ module }) => module.index < 7).map(({ lesson }) => lesson.id);
  const seed = (ids: string[]) =>
    JSON.stringify({
      version: 1,
      completedLessons: Object.fromEntries(
        ids.map((id) => [id, { completedAt: "2026-12-16T00:00:00.000Z", score: 1 }]),
      ),
      quizScores: {},
      lastPosition: null,
      streak: { count: 0, lastActiveDate: null },
    });

  await page.goto("/");
  await page.evaluate((value) => {
    window.localStorage.clear();
    window.localStorage.setItem("dsa-course-progress", value);
  }, seed(earlier));
  await page.goto("/course");

  await expect(page.getByTestId("module-node-trees")).toHaveAttribute("data-status", "in-progress");
  await expect(page.getByTestId("module-node-heaps-and-priority-queues")).toHaveAttribute("data-status", "locked");
  await page.getByTestId("module-node-trees").click();
  await expect(page).toHaveURL(/\/course\/trees$/);
  await expect(page.getByTestId("lesson-link-tree-traversals")).toBeVisible();
  await expect(page.getByTestId("lesson-link-tree-traversals")).toHaveAttribute("href", "/course/trees/tree-traversals");

  await page.evaluate((value) => {
    window.localStorage.setItem("dsa-course-progress", value);
  }, seed([...earlier, "tree-traversals"]));
  await page.goto("/course");
  await expect(page.getByTestId("module-node-heaps-and-priority-queues")).toHaveAttribute("data-status", "in-progress");

  const upcoming = page.getByRole("region", { name: "Coming soon" });
  await expect(upcoming.getByRole("link")).toHaveCount(0);
  await expect(upcoming.locator("li")).toHaveCount(5);
  await expect(upcoming.getByText("Graphs", { exact: true })).toBeVisible();
  await expect(upcoming.getByText("Trees", { exact: true })).toHaveCount(0);
  await expect(upcoming.getByText("Heaps and priority queues", { exact: true })).toHaveCount(0);
});
