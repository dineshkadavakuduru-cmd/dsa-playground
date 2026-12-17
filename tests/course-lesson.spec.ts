import { expect, test } from "@playwright/test";
import { getLesson, getOrderedLessons } from "../app/_lib/content";

const MODULE_ID = "foundations";
const LESSON_ID = "what-is-a-data-structure";

test("course lesson flow: roadmap → module → lesson → stage → quiz → persisted progress", async ({ page }) => {
  test.setTimeout(180_000);

  // Deterministic start: clear any prior progress, then reload so the store is untouched.
  await page.goto("/course");
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();

  // Roadmap lists the seed module and links into it.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const moduleNode = page.getByTestId(`module-node-${MODULE_ID}`);
  await expect(moduleNode).toBeVisible();
  await expect(moduleNode).toContainText("Foundations");
  await moduleNode.click();
  await page.waitForURL(new RegExp(`/course/${MODULE_ID}$`), { timeout: 90_000 });

  // Module overview lists the lesson and links into it.
  const lessonLink = page.getByTestId(`lesson-link-${LESSON_ID}`);
  await expect(lessonLink).toBeVisible();
  await lessonLink.click();
  await page.waitForURL(new RegExp(`/course/${MODULE_ID}/${LESSON_ID}$`), { timeout: 90_000 });

  // Lesson shell renders its heading and the embedded stage canvas.
  await expect(page.getByRole("heading", { level: 1, name: /what is a data structure/i })).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible({ timeout: 30_000 });

  // The prediction gates progress before the push result is shown.
  await expect(page.getByTestId("lesson-frame-counter")).toHaveText("Frame 1 / 2");
  const predict = page.getByTestId("lesson-predict");
  await expect(predict).toBeVisible();
  await expect(page.getByTestId("lesson-step-forward")).toBeDisabled();
  await predict.getByRole("button", { name: "7", exact: true }).click();
  await expect(page.getByTestId("lesson-predict")).toHaveCount(0);
  await page.getByTestId("lesson-stage-controls").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("lesson-frame-counter")).toHaveText("Frame 2 / 2");

  // Answer all five quiz questions correctly.
  const lesson = getLesson(MODULE_ID, LESSON_ID);
  if (!lesson) throw new Error("seed lesson missing");
  for (const question of lesson.quiz.questions) {
    await page.getByTestId(`quiz-${question.id}-opt-${question.answer}`).check();
    await page.getByTestId(`quiz-${question.id}-submit`).click();
  }

  // Completion state appears.
  await expect(page.getByTestId("lesson-complete")).toBeVisible();

  // Progress persists across reload. Module 0 has more than one lesson, so
  // completing one lesson leaves the module "in-progress"; the lesson itself
  // is recorded as done.
  await page.goto("/course");
  await expect(page.getByTestId(`module-node-${MODULE_ID}`)).toHaveAttribute("data-status", "in-progress");
  await page.getByTestId(`module-node-${MODULE_ID}`).click();
  await expect(page.getByTestId(`lesson-${LESSON_ID}-done`)).toBeVisible();
});

test("continue resumes the last lesson section from saved progress", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await page.evaluate(() => {
    window.localStorage.clear();
    window.localStorage.setItem(
      "dsa-course-progress",
      JSON.stringify({
        version: 1,
        completedLessons: {},
        quizScores: {},
        lastPosition: { lessonId: "big-o-notation", sectionId: "big-o-quiz" },
        streak: { count: 1, lastActiveDate: "2026-12-16" },
      }),
    );
  });
  await page.reload();
  const continueLink = page.getByTestId("continue-course");
  await expect(continueLink).toBeVisible();
  await expect(continueLink).toHaveAttribute("href", "/course/foundations/big-o-notation#big-o-quiz");
  await continueLink.click();
  await expect(page).toHaveURL(/\/course\/foundations\/big-o-notation#big-o-quiz$/);
  await expect(page.locator("#big-o-quiz")).toBeInViewport();
  const stored = await page.evaluate(() => JSON.parse(window.localStorage.getItem("dsa-course-progress") ?? "{}"));
  expect(stored.lastPosition).toEqual({ lessonId: "big-o-notation", sectionId: "big-o-quiz" });

  const complexityLink = page.locator('a[href="#big-o-complexity"]:visible').first();
  await complexityLink.click();
  await expect(page).toHaveURL(/#big-o-complexity$/);
  await expect
    .poll(async () =>
      page.evaluate(() => JSON.parse(window.localStorage.getItem("dsa-course-progress") ?? "{}").lastPosition?.sectionId),
    )
    .toBe("big-o-complexity");
});

test("guided Big-O stage waits for its lazy scenario before handling playback keys", async ({ page }) => {
  test.setTimeout(90_000);
  const requested = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  await page.route("**/_next/static/**/*.js", async (route) => {
    const response = await route.fetch();
    if ((await response.text()).includes("work <- max(1, ceil(log2(n + 1)))")) {
      requested.resolve();
      await release.promise;
    }
    await route.fulfill({ response });
  });

  try {
    await page.goto("/course/foundations/big-o-notation", { waitUntil: "domcontentloaded" });
    await requested.promise;
    await expect(page.getByTestId("lesson-stage-controls")).toHaveCount(0);
    const unhandled = await page.evaluate(() => window.dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", cancelable: true }),
    ));
    expect(unhandled).toBe(true);
  } finally {
    release.resolve();
    // Drain all in-flight chunk handlers before Playwright disposes their
    // response bodies during page teardown.
    await page.unrouteAll({ behavior: "wait" });
  }

  const counter = page.getByTestId("lesson-frame-counter");
  await expect(counter).toHaveText("Frame 1 / 5");
  await expect(page.getByTestId("lesson-play")).toHaveAccessibleName("Play frames");
  await page.keyboard.press("ArrowRight");
  await expect(counter).toHaveText("Frame 2 / 5");
});

for (const { module, lesson } of getOrderedLessons()) {
  test(`guided stage: ${module.id}/${lesson.id} reaches its final frame`, async ({ page }) => {
    test.setTimeout(90_000);
    const response = await page.goto(`/course/${module.id}/${lesson.id}`);
    expect(response?.status()).toBe(200);
    const counter = page.getByTestId("lesson-frame-counter");
    const forward = page.getByTestId("lesson-step-forward");
    await expect(counter).toBeVisible();
    const total = Number((await counter.innerText()).split("/")[1]);
    expect(total).toBeGreaterThan(1);
    for (let frame = 0; frame < total; frame += 1) {
      await expect(counter).toHaveText(`Frame ${frame + 1} / ${total}`);
      const entry = lesson.visualize.predict?.find((prediction) => prediction.frame === frame);
      if (entry) {
        const predict = page.getByTestId("lesson-predict");
        await expect(predict).toContainText(entry.prompt);
        await expect(forward).toBeDisabled();
        await predict.getByTestId(`lesson-predict-opt-${entry.answer}`).click();
      }
      if (frame < total - 1) await forward.click();
    }
    await expect(forward).toBeDisabled();
  });
}

test("arrays-and-strings code panel can be focused and scrolled with the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/course/arrays-and-strings/static-and-dynamic-arrays");
  const panel = page.getByTestId("code-tab-panel");
  await expect.poll(() => panel.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeGreaterThan(0);
  await panel.focus();
  await expect(panel).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => panel.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
});

test("foundations exposes a static growth diagram and a text alternative under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/course/foundations/big-o-notation");
  const diagram = page.getByRole("img", { name: /representative growth/i });
  await expect(diagram).toBeVisible();
  await expect(diagram.locator(".concept-trace").first()).toHaveCSS("animation-name", "none");
  await expect(page.getByTestId("lesson-scene-summary")).toContainText("n=1 (1) active");
});

test("practice exercises grade one of each kind", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto(`/course/${MODULE_ID}/${LESSON_ID}`, { timeout: 90_000 });

  // predict-next-frame
  const predict = page.getByTestId("practice-predict-push");
  await predict.getByTestId("practice-predict-push-opt-2").click();
  await expect(predict.getByRole("status")).toContainText("Correct");

  // order-steps (initial [0,1,2] → correct [1,2,0])
  const order = page.getByTestId("practice-order-push-steps");
  await order.getByTestId("practice-order-push-steps-down-0").click();
  await order.getByTestId("practice-order-push-steps-down-1").click();
  await order.getByTestId("practice-order-push-steps-check").click();
  await expect(order.getByRole("status")).toContainText("Correct order");

  // fill-blank
  const fill = page.getByTestId("practice-fill-top-increment");
  await fill.getByTestId("practice-fill-top-increment-input").fill("1");
  await fill.getByTestId("practice-fill-top-increment-check").click();
  await expect(fill.getByRole("status")).toContainText("Correct");
});
