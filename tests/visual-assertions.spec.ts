import { expect, test } from "@playwright/test";
import { getOrderedLessons } from "../app/_lib/content";

// Programmatic visual assertions for every lesson route, because the reviewer
// cannot view images. Routes come from the content loader so a new lesson is
// covered automatically — no lesson ids are hardcoded here.

const LESSON_ROUTES = getOrderedLessons().map(({ module, lesson }) => `/course/${module.id}/${lesson.id}`);

// Standard width matrix: mobile, tablet, breakpoint neighbors, and desktop.
// Overflow and sticky-overlap assertions run at every width; tap-target
// assertions run at 375 only (desktop/tablet layouts use pointer-sized controls).
const WIDTHS = [375, 768, 1000, 1023, 1024, 1440] as const;
const MOBILE_WIDTH = 375;
const MIN_TAP_TARGET = 44;
const ROUNDING_TOLERANCE = 1;

test.use({ reducedMotion: "reduce" });

const STICKY_LESSONS = [
  "/course/foundations/big-o-notation",
  "/course/arrays-and-strings/prefix-sums",
  "/course/linked-lists/linked-list-cycle-detection",
  "/course/stacks-and-queues/circular-queue",
];

for (const route of STICKY_LESSONS) {
  test(`visual: pinned controls with an open prediction on ${route} @ 375px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: MOBILE_WIDTH, height: 812 });
    await page.goto(route);

    const controls = page.getByTestId("lesson-stage-controls");
    const predict = page.getByTestId("lesson-predict");
    const forward = page.getByTestId("lesson-step-forward");
    await expect(controls).toBeVisible();
    while (!(await predict.isVisible())) {
      await expect(forward).toBeEnabled();
      await forward.click();
    }
    await expect(forward).toBeDisabled();

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    const controlsTop = await controls.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    for (const offset of [1, 35, 70, 125]) {
      const scrollY = controlsTop + offset;
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), scrollY);
      expect(Math.abs(await page.evaluate(() => window.scrollY) - scrollY)).toBeLessThanOrEqual(ROUNDING_TOLERANCE);
      await expect(predict).toBeInViewport();
      const { top, overlaps } = await controls.evaluate((element, tolerance) => {
        const toolbar = element.getBoundingClientRect();
        const candidates = document.querySelectorAll(
          "main section h2, main section h3, main section p:not(.sr-only), [data-testid='lesson-predict'] button",
        );
        const overlaps = Array.from(candidates).filter((candidate) => {
          if (element.contains(candidate)) return false;
          const rect = candidate.getBoundingClientRect();
          const overlapX = Math.min(toolbar.right, rect.right) - Math.max(toolbar.left, rect.left);
          const overlapY = Math.min(toolbar.bottom, rect.bottom) - Math.max(toolbar.top, rect.top);
          return overlapX > tolerance && overlapY > tolerance;
        }).map((candidate) => candidate.textContent?.trim());
        return { top: toolbar.top, overlaps };
      }, ROUNDING_TOLERANCE);
      expect(Math.abs(top), `toolbar is pinned at scroll offset ${offset}`).toBeLessThanOrEqual(ROUNDING_TOLERANCE);
      expect(overlaps, `content under the pinned toolbar at offset ${offset}`).toEqual([]);
    }

    const narration = page.locator(".current-narration");
    await narration.evaluate((element) => element.scrollIntoView({ block: "start", behavior: "instant" }));
    await expect(narration).toBeInViewport();
    await expect(predict).toBeInViewport();
    expect(await controls.evaluate((element) => element.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
  });
}

for (const route of LESSON_ROUTES) {
  for (const width of WIDTHS) {
    test(`visual: ${route} @ ${width}px`, async ({ page }) => {
      test.setTimeout(180_000);

      // A fresh context per route/width is provided by the `page` fixture, which
      // Playwright creates for each test.
      await page.setViewportSize({ width, height: MOBILE_WIDTH === width ? 812 : 900 });
      await page.goto(route, { waitUntil: "load", timeout: 90_000 });
      const renderer = page.locator('[data-testid="stage-renderer"][data-ready="true"]');
      const canvas = renderer.locator("canvas");
      await canvas.waitFor({ state: "visible", timeout: 60_000 });
      if (route === "/course/recursion-and-backtracking/n-queens") {
        // An empty chessboard has no queen labels. Verify that a real
        // placement mounts its label before inspecting the rendered board.
        await expect(renderer.locator(".node-label")).toHaveCount(0);
        await page.getByTestId("lesson-step-forward").click();
        await expect(renderer.locator(".node-label > span").getByText("Q", { exact: true })).toBeVisible();
      } else {
        await expect(renderer.locator(".node-label").first()).toBeVisible({ timeout: 60_000 });
      }

      // 1. No horizontal overflow -------------------------------------------------
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(
        Math.abs(overflow),
        `${route} @ ${width}px: documentElement.scrollWidth differs from window.innerWidth by ${overflow}px`,
      ).toBeLessThanOrEqual(ROUNDING_TOLERANCE);
      test.info().annotations.push({ type: "horizontal-overflow-px", description: String(overflow) });

      // 2. Canvas is non-blank (pixel variance) -----------------------------------
      const png = await canvas.screenshot();
      const dataUrl = `data:image/png;base64,${png.toString("base64")}`;
      const pixelStats = await page.evaluate(async (url) => {
        const image = new Image();
        image.src = url;
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () => reject(new Error("canvas PNG failed to decode"));
        });

        const sample = document.createElement("canvas");
        sample.width = image.naturalWidth;
        sample.height = image.naturalHeight;
        const context = sample.getContext("2d");
        if (!context) throw new Error("2D context unavailable");
        context.drawImage(image, 0, 0, sample.width, sample.height);
        const { data } = context.getImageData(0, 0, sample.width, sample.height);

        const step = 3;
        const counts = new Map<string, number>();
        let samples = 0;
        for (let y = 0; y < sample.height; y += step) {
          for (let x = 0; x < sample.width; x += step) {
            const index = (y * sample.width + x) * 4;
            const key = `${data[index]},${data[index + 1]},${data[index + 2]}`;
            counts.set(key, (counts.get(key) ?? 0) + 1);
            samples += 1;
          }
        }

        let modal = "";
        let modalCount = 0;
        for (const [key, count] of counts) {
          if (count > modalCount) {
            modal = key;
            modalCount = count;
          }
        }
        const [modalR, modalG, modalB] = modal.split(",").map(Number);

        let differing = 0;
        for (let y = 0; y < sample.height; y += step) {
          for (let x = 0; x < sample.width; x += step) {
            const index = (y * sample.width + x) * 4;
            const delta = Math.max(
              Math.abs(data[index] - modalR),
              Math.abs(data[index + 1] - modalG),
              Math.abs(data[index + 2] - modalB),
            );
            if (delta > 12) differing += 1;
          }
        }

        return {
          width: sample.width,
          height: sample.height,
          samples,
          distinctColours: counts.size,
          modalFraction: samples === 0 ? 1 : modalCount / samples,
          differingFraction: samples === 0 ? 0 : differing / samples,
        };
      }, dataUrl);

      expect(pixelStats.width, `${route} @ ${width}px: canvas has no width`).toBeGreaterThan(0);
      test.info().annotations.push({ type: "canvas-pixel-stats", description: JSON.stringify(pixelStats) });
      expect(pixelStats.height, `${route} @ ${width}px: canvas has no height`).toBeGreaterThan(0);
      expect(
        pixelStats.distinctColours,
        `${route} @ ${width}px: canvas renders only ${pixelStats.distinctColours} distinct colours (blank?)`,
      ).toBeGreaterThanOrEqual(8);
      expect(
        pixelStats.differingFraction,
        `${route} @ ${width}px: only ${(pixelStats.differingFraction * 100).toFixed(2)}% of the canvas differs from its modal colour (blank?)`,
      ).toBeGreaterThanOrEqual(0.005);

      // 3. Sticky controls do not overlap content ---------------------------------
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      const overlap = await page.evaluate(() => {
        const controls = document.querySelector('[data-testid="lesson-stage-controls"]');
        if (!controls) return { sticky: "missing", hits: [{ text: "lesson-stage-controls not found" }] };
        const controlsRect = controls.getBoundingClientRect();
        const hits: Array<{ text: string; overlapX: number; overlapY: number }> = [];
        const candidates = Array.from(document.querySelectorAll("main section h2, main section h3, main section p"));
        for (const element of candidates) {
          if (controls.contains(element)) continue;
          const rect = element.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          const overlapX = Math.min(controlsRect.right, rect.right) - Math.max(controlsRect.left, rect.left);
          const overlapY = Math.min(controlsRect.bottom, rect.bottom) - Math.max(controlsRect.top, rect.top);
          if (overlapX > 1 && overlapY > 1) {
            hits.push({
              text: (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 60),
              overlapX: Math.round(overlapX),
              overlapY: Math.round(overlapY),
            });
          }
        }
        return { sticky: getComputedStyle(controls).position, hits };
      });
      expect(
        ["sticky", "fixed"],
        `${route} @ ${width}px: lesson-stage-controls is not sticky/fixed (got ${overlap.sticky})`,
      ).toContain(overlap.sticky);
      test.info().annotations.push({
        type: "sticky-overlap",
        description: `position=${overlap.sticky} intersectingRects=${overlap.hits.length}`,
      });
      expect(
        overlap.hits,
        `${route} @ ${width}px: sticky controls overlap content: ${JSON.stringify(overlap.hits)}`,
      ).toEqual([]);

      // 4. Tap targets >= 44px on mobile (375 only) -------------------------------
      if (width === MOBILE_WIDTH) {
        const tapTargets = await page.evaluate((min) => {
          const root = document.querySelector("main") ?? document.body;
          const candidates = Array.from(
            root.querySelectorAll<HTMLElement>('button, a[href], input, [role="button"], summary'),
          );
          const failures: Array<Record<string, string | number>> = [];
          const excluded: Array<{ reason: string; text: string }> = [];

          for (const element of candidates) {
            if (element.getAttribute("aria-hidden") === "true") {
              excluded.push({ reason: "aria-hidden", text: element.tagName.toLowerCase() });
              continue;
            }
            const style = getComputedStyle(element);
            if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") continue;
            const rect = element.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;

            // Inline prose links are not standalone tap targets.
            if (element.tagName === "A") {
              const parentTag = element.parentElement?.tagName;
              if (style.display === "inline" && (parentTag === "P" || parentTag === "LI")) {
                excluded.push({
                  reason: "inline link inside prose (p/li)",
                  text: (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40),
                });
                continue;
              }
            }

            if (rect.width < min || rect.height < min) {
              failures.push({
                tag: element.tagName.toLowerCase(),
                type: element.getAttribute("type") ?? "",
                role: element.getAttribute("role") ?? "",
                label: (element.getAttribute("aria-label") || element.textContent || "")
                  .trim()
                  .replace(/\s+/g, " ")
                  .slice(0, 50),
                width: Math.round(rect.width * 10) / 10,
                height: Math.round(rect.height * 10) / 10,
              });
            }
          }
          return { failures, excluded };
        }, MIN_TAP_TARGET);

        if (tapTargets.excluded.length > 0) {
          test.info().annotations.push({
            type: "excluded-tap-targets",
            description: JSON.stringify(tapTargets.excluded),
          });
        }
        test.info().annotations.push({
          type: "tap-target-failures",
          description: `${tapTargets.failures.length} below ${MIN_TAP_TARGET}px`,
        });
        expect(
          tapTargets.failures,
          `${route} @ ${width}px: tap targets below ${MIN_TAP_TARGET}px: ${JSON.stringify(tapTargets.failures)}`,
        ).toEqual([]);
      }

      // 5. No clipped text in the stage overlay -----------------------------------
      const clipped = await page.evaluate(() => {
        const stageSection = Array.from(document.querySelectorAll("main section")).find((section) =>
          section.querySelector("canvas"),
        );
        const tracked = new Set<Element>();
        const collect = (root: ParentNode) => {
          for (const element of Array.from(root.querySelectorAll("*"))) {
            if (element.tagName === "CANVAS" || element.tagName === "SVG") continue;
            if ((element.textContent ?? "").trim().length === 0) continue;
            tracked.add(element);
          }
        };
        if (stageSection) collect(stageSection);
        for (const heading of Array.from(document.querySelectorAll("main h1, main h2, main h3"))) {
          tracked.add(heading);
        }

        const failures: Array<Record<string, string | number>> = [];
        for (const element of tracked) {
          const style = getComputedStyle(element);
          const hiddenX = style.overflowX === "hidden" || style.overflowX === "clip";
          const hiddenY = style.overflowY === "hidden" || style.overflowY === "clip";
          if (!hiddenX && !hiddenY) continue;
          const scrollWidth = element.scrollWidth;
          const clientWidth = element.clientWidth;
          const scrollHeight = element.scrollHeight;
          const clientHeight = element.clientHeight;
          // Screen-reader-only content (Tailwind `sr-only`, clipped to 1px) is
          // intentionally hidden, not visibly clipped text.
          if (clientWidth <= 1 && clientHeight <= 1) continue;
          if ((hiddenX && scrollWidth > clientWidth + 1) || (hiddenY && scrollHeight > clientHeight + 1)) {
            failures.push({
              tag: element.tagName.toLowerCase(),
              className: String(element.className).slice(0, 60),
              text: (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 50),
              scrollWidth,
              clientWidth,
              scrollHeight,
              clientHeight,
            });
          }
        }
        return failures;
      });
      expect(
        clipped,
        `${route} @ ${width}px: clipped text in stage overlay/headings: ${JSON.stringify(clipped)}`,
      ).toEqual([]);
      test.info().annotations.push({ type: "clipped-text-elements", description: String(clipped.length) });
    });
  }
}
