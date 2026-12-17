import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { getOrderedLessons } from "../app/_lib/content";
import { VISUALIZER_IDS } from "../app/_lib/visualizers/manifest";

// axe-core is injected from the pinned dev dependency. Only serious and
// critical violations fail this gate, per COURSE_SPEC §14.
const axeSource = fs.readFileSync(path.join(process.cwd(), "node_modules", "axe-core", "axe.min.js"), "utf8");

// Audit the resting (reduced-motion) rendering: entrance/scroll tweens can leave
// text mid-fade when axe samples contrast, which is a timing artifact rather
// than a real violation. Motion behaviour itself is covered by hero-motion.spec.
test.use({ reducedMotion: "reduce" });

const auditedModules = new Set<string>();
const lessonRoutes = getOrderedLessons().flatMap(({ module, lesson }) => {
  if (auditedModules.has(module.id)) return [];
  auditedModules.add(module.id);
  return [`/course/${module.id}/${lesson.id}`];
});
const ROUTES = [
  "/",
  "/course",
  "/sort-race",
  "/course/foundations/big-o-notation",
  ...lessonRoutes,
  ...VISUALIZER_IDS.map((id) => `/${id}`),
];

const WIDTHS = [375, 768, 1000, 1023, 1024, 1440];

type AxeViolation = { id: string; impact: string | null; nodes: unknown[] };

type AxeWindow = {
  axe: {
    run: (context: Document, options?: unknown) => Promise<{ violations: AxeViolation[] }>;
  };
};

async function collectSeriousViolations(
  page: Page,
): Promise<Array<{ id: string; impact: string | null; nodes: number }>> {
  await page.addScriptTag({ content: axeSource });
  return page.evaluate(async () => {
    const axe = (window as unknown as AxeWindow).axe;
    const result = await axe.run(document, { resultTypes: ["violations"] });
    return result.violations
      .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
      .map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.length,
      }));
  });
}

for (const route of ROUTES) {
  for (const width of WIDTHS) {
    test(`a11y: ${route} @ ${width}px`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
      const response = await page.goto(route, { waitUntil: "load", timeout: 90_000 });
      expect(response?.status()).toBe(200);
      if (route.startsWith("/course/") || VISUALIZER_IDS.some((id) => `/${id}` === route)) {
        await expect(page.locator('[data-testid="stage-renderer"][data-ready="true"], .node-label').first()).toBeVisible({ timeout: 60_000 });
      } else if (route === "/") {
        await expect(page.getByTestId("hero-motion-status")).toHaveAttribute("data-motion", "static");
      } else if (route === "/sort-race") {
        await expect(page.getByTestId("sort-race-lane")).toHaveCount(7);
      }

      const violations = await collectSeriousViolations(page);
      expect(violations, `serious/critical axe violations: ${JSON.stringify(violations)}`).toEqual([]);

      if (width === 375) {
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth).toBe(375);
      }
    });
  }
}
