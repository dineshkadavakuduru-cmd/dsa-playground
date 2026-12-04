import { expect, test } from "@playwright/test";
import { getLesson } from "../app/_lib/content";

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

  // Keyboard step forward lands on the predict checkpoint and pauses there.
  await page.getByTestId("lesson-stage-controls").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("lesson-frame-counter")).toHaveText("Frame 2 / 2");
  const predict = page.getByTestId("lesson-predict");
  await expect(predict).toBeVisible();
  await predict.getByRole("button", { name: "7", exact: true }).click();
  await expect(page.getByTestId("lesson-predict")).toHaveCount(0);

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
