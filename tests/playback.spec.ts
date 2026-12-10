import { expect, test } from "@playwright/test";
import { createInitialModel, executeOperation, initialFrames, type StepFrame } from "../app/_lib/visualizers/all";

test.use({ reducedMotion: "reduce" });

const insertions = [
  ["stack", "push", "42"],
  ["queue", "enqueue", "42"],
  ["bst", "insert", "12"],
  ["avl", "insert", "1"],
  ["heap", "insert", "0"],
  ["graph", "add-vertex", ""],
  ["circular-queue", "enqueue", "8"],
  ["deque", "push-front", "4"],
] as const;

function sceneLabels(frame: StepFrame) {
  return frame.nodes.map((node) => node.label).sort();
}

for (const [kind, operation, input] of insertions) {
  test(`${kind} replays its frames without changing the committed model`, async ({ page }) => {
    test.setTimeout(120_000);
    const before = createInitialModel(kind);
    const { model, frames } = executeOperation(kind, before, operation, input);
    const overview = initialFrames(kind, model)[0];
    const lastIndex = frames.length - 1;
    const initialLabels = sceneLabels(frames[0]);
    const finalLabels = sceneLabels(overview);
    expect(model).not.toEqual(before);

    // Exercise Copy Scenario without writing to the workstation clipboard.
    await page.addInitScript(() => {
      let copied = "";
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text: string) => { copied = text; },
          readText: async () => copied,
        },
      });
    });

    const response = await page.goto(`/${kind}`);
    expect(response?.status()).toBe(200);
    const renderer = page.locator('[data-testid="stage-renderer"][data-ready="true"]');
    await expect(renderer).toBeVisible({ timeout: 60_000 });
    const labels = renderer.locator(".node-label > span");
    await expect(labels).toHaveCount(initialFrames(kind, before)[0].nodes.length, { timeout: 60_000 });

    const play = page.getByTestId("play-pause");
    const forward = page.getByRole("button", { name: "Step forward one frame" });
    const back = page.getByRole("button", { name: "Step back one frame" });
    const restart = page.getByRole("button", { name: "Restart playback from first frame" });
    const narration = page.locator(".current-narration");
    const expectFrame = async (index: number, expectedLabels: string[]) => {
      await expect(page.getByText(`Frame ${index + 1} / ${frames.length}`, { exact: true })).toBeVisible();
      await expect(narration.locator("p")).toHaveText(frames[index].narration);
      await expect(narration.locator("code")).toHaveText(frames[index].pseudocode);
      await expect(page.getByRole("button", { name: `Go to frame ${index + 1}` })).toHaveAttribute("aria-current", "step");
      await expect.poll(async () => (await labels.allTextContents()).sort()).toEqual(expectedLabels);
      if (kind === "heap") {
        const values = page.getByTestId("array-cell").locator("span:last-child");
        await expect(values).toHaveText(index === lastIndex ? overview.array! : frames[index].array!);
      }
    };
    const expectCommittedModel = async () => {
      // Clear the stub before each click so a previous copy cannot pass.
      await page.evaluate(() => navigator.clipboard.writeText(""));
      await page.getByTestId("copy-scenario").click();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain("?scenario=");
      const url = new URL(await page.evaluate(() => navigator.clipboard.readText()));
      const scenario = JSON.parse(Buffer.from(url.searchParams.get("scenario")!, "base64").toString("utf8"));
      expect(scenario.model).toEqual(JSON.parse(JSON.stringify(model)));
      expect(scenario.history).toHaveLength(1);
      return url;
    };

    await page.getByTestId("operation-select").selectOption(operation);
    await page.getByTestId("operation-input").fill(input);
    await page.getByTestId("run-operation").click();

    await expectFrame(0, initialLabels);
    await expect(back).toBeDisabled();
    for (let i = 0; i < lastIndex; i++) await forward.click();
    await expectFrame(lastIndex, finalLabels);
    await expect(forward).toBeDisabled();
    const copied = await expectCommittedModel();

    // Play from the last frame replays the same run.
    await page.clock.install({ time: new Date("2025-01-01T00:00:00Z") });
    await page.clock.pauseAt(new Date("2025-01-01T01:00:00Z"));
    await play.click();
    await expect(play).toHaveAccessibleName("Pause playback");
    await expect(page.getByText(`Frame 1 / ${frames.length}`, { exact: true })).toBeVisible();
    for (let index = 1; index <= lastIndex; index++) {
      await page.clock.fastForward(1000);
      await expect(page.getByText(`Frame ${index + 1} / ${frames.length}`, { exact: true })).toBeVisible();
    }
    await page.clock.resume();
    await expect(forward).toBeDisabled();
    await expect(play).toHaveAccessibleName("Play frames");
    await expectFrame(lastIndex, finalLabels);
    await expectCommittedModel();

    await restart.click();
    await expectFrame(0, initialLabels);
    await expectCommittedModel();

    if (kind === "circular-queue" || kind === "deque") {
      await page.goto(copied.toString());
      await expect(page.getByTestId("history-count")).toHaveText("1");
      await expect.poll(async () => (await labels.allTextContents()).sort()).toEqual(finalLabels);
    }
  });
}

test("landing names constant-time end operations and rules out arbitrary indexing", async ({ page }) => {
  await page.goto("/");
  const stack = page.getByRole("link").filter({ has: page.getByRole("heading", { name: "Stack", exact: true }) });
  const queue = page.getByRole("link").filter({ has: page.getByRole("heading", { name: "Queue", exact: true }) });
  await expect(stack).toContainText("Amortized O(1) push, O(1) pop and peek at top without resizing");
  await expect(queue).toContainText("O(1) enqueue at rear, dequeue and peek at front");
  await expect(stack).toContainText("no arbitrary index access");
  await expect(queue).toContainText("no arbitrary index access");
});

test.describe("320px playback controls", () => {
  test.use({ viewport: { width: 320, height: 740 } });

  test("keyboard focus and frame narration stay usable on a narrow screen", async ({ page }) => {
    await page.goto("/stack");
    const run = page.getByRole("button", { name: "RUN PUSH" });
    await run.click();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("slider", { name: "Playback speed" })).toBeFocused();
    await page.keyboard.press("Tab");

    const play = page.getByRole("button", { name: "Play frames" });
    await expect(play).toBeFocused();
    await expect(play).toHaveCSS("outline", "rgb(228, 242, 34) solid 2px");
    await expect(play).toHaveCSS("height", "44px");
    await page.keyboard.press("Tab");

    const forward = page.getByRole("button", { name: "Step forward one frame" });
    await expect(forward).toBeFocused();
    await expect(forward).toHaveCSS("outline", "rgb(228, 242, 34) solid 2px");
    await page.keyboard.press("Enter");

    const narration = page.locator(".current-narration");
    await narration.scrollIntoViewIfNeeded();
    await expect(narration.locator("p")).toBeInViewport();
    await expect(narration.locator("p")).toContainText("42 becomes the new top");
    await expect(narration.locator("code")).toBeInViewport();
    await expect(narration.locator("code")).toHaveText("top <- top + 1");
    await expect(page.getByRole("button", { name: "Go to frame 2" })).toHaveAttribute("aria-current", "step");

    const back = page.getByRole("button", { name: "Step back one frame" });
    await back.press("Enter");
    await expect(narration.locator("p")).toHaveText("Read 42 as the incoming value.");
    await expect(narration.locator("code")).toHaveText("newNode.value <- key");

    await forward.press("Enter");
    await page.getByRole("button", { name: "Restart playback from first frame" }).press("Enter");
    await expect(page.getByRole("button", { name: "Go to frame 1" })).toHaveAttribute("aria-current", "step");
    await expect(narration.locator("code")).toHaveText("newNode.value <- key");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
