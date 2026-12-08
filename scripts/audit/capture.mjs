// Phase 0 audit harness: real-Chromium screenshots + console errors + a11y + perf.
// Run: node scripts/audit/capture.mjs
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const OUT = path.join(ROOT, "docs", "audit", "screenshots");
fs.mkdirSync(OUT, { recursive: true });

const BASE = process.env.AUDIT_BASE || "http://localhost:3000";
const LABEL = process.env.AUDIT_LABEL || "local";
const ROUTES = (process.env.AUDIT_ROUTES
  ? process.env.AUDIT_ROUTES.split(",").map((r) => r.trim()).filter(Boolean)
  : ["/", "/stack", "/queue", "/bst", "/avl", "/heap", "/graph"]);
const WIDTHS = [
  ["mobile", 375, 812],
  ["tablet", 768, 1024],
  ["desktop", 1440, 900],
];

const axePath = path.join(ROOT, "node_modules", "axe-core", "axe.min.js");
const axeSource = fs.existsSync(axePath) ? fs.readFileSync(axePath, "utf8") : null;

const browser = await chromium.launch();
const report = { base: BASE, label: LABEL, generatedAt: new Date().toISOString(), routes: {} };

for (const route of ROUTES) {
  const entry = { widths: {}, consoleErrors: [], pageErrors: [], failedRequests: [], nav: null, lcp: null, resources: null, axe: null };
  for (const [name, width, height] of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const consoleErrors = [];
    page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
    page.on("pageerror", (e) => entry.pageErrors.push(String(e)));
    page.on("requestfailed", (r) => entry.failedRequests.push(`${r.method()} ${r.url()} ${r.failure()?.errorText ?? ""}`.trim()));
    await page.goto(BASE + route, { waitUntil: "load" });
    await page.waitForTimeout(2500);
    const metrics = await page.evaluate(() => {
      const de = document.documentElement;
      const overflow = de.scrollWidth - de.clientWidth;
      const canvasCount = document.querySelectorAll("canvas").length;
      const nodeLabels = document.querySelectorAll(".node-label").length;
      return { overflow, canvasCount, nodeLabels, title: document.title };
    });
    const slug = route === "/" ? "home" : route.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-");
    const shotName = `${LABEL}-${slug}-${name}.png`;
    const shot = path.join(OUT, shotName);
    await page.screenshot({ path: shot, fullPage: true });
    entry.widths[name] = { ...metrics, screenshot: path.relative(ROOT, shot).replace(/\\/g, "/"), consoleErrors: [...consoleErrors] };
    if (name === "desktop") {
      entry.consoleErrors = consoleErrors;
      entry.nav = await page.evaluate(() => {
        const n = performance.getEntriesByType("navigation")[0];
        return n ? { ttfb: Math.round(n.responseStart - n.requestStart), domInteractive: Math.round(n.domInteractive), domComplete: Math.round(n.domComplete), load: Math.round(n.loadEventEnd) } : null;
      });
      entry.lcp = await page.evaluate(() => new Promise((res) => {
        try {
          const po = new PerformanceObserver((l) => { const e = l.getEntries().pop(); if (e) res(Math.round(e.startTime)); });
          po.observe({ type: "largest-contentful-paint", buffered: true });
          setTimeout(() => res(null), 3000);
        } catch { res(null); }
      }));
      entry.resources = await page.evaluate(() => {
        const r = performance.getEntriesByType("resource");
        const byType = {};
        for (const e of r) byType[e.initiatorType] = (byType[e.initiatorType] || 0) + (e.transferSize || 0);
        return { count: r.length, total: r.reduce((s, e) => s + (e.transferSize || 0), 0), byType };
      });
      if (axeSource) {
        await page.addScriptTag({ content: axeSource });
        entry.axe = await page.evaluate(async () => {
          try {
            const r = await window.axe.run(document, { resultTypes: ["violations"] });
            return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }));
          } catch (e) { return { error: String(e) }; }
        });
      }
    }
    await ctx.close();
  }
  report.routes[route] = entry;
  const errs = entry.consoleErrors.length;
  const axeN = Array.isArray(entry.axe) ? entry.axe.length : "n/a";
  console.log(`AUDIT ${route}  consoleErrors=${errs} axeViolations=${axeN} lcp=${entry.lcp}ms`);
}
await browser.close();
const outJson = path.join(ROOT, "docs", "audit", `audit-data-${LABEL}.json`);
fs.writeFileSync(outJson, JSON.stringify(report, null, 2));
console.log("WROTE " + outJson);
