// CI bundle-budget gate.
//
// Runs `next build`, parses the printed route table (route -> First Load JS),
// and exits non-zero listing every route whose First Load JS exceeds the budget
// in docs/perf-budgets.json. The special "shared" key checks Next's
// "First Load JS shared by all" line.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const budgets = JSON.parse(readFileSync(path.join(root, "docs", "perf-budgets.json"), "utf8"));

const build = spawnSync("npm run build", {
  cwd: root,
  encoding: "utf8",
  shell: true,
  env: process.env,
});
const output = `${build.stdout ?? ""}${build.stderr ?? ""}`;
process.stdout.write(output);

if (build.status !== 0) {
  console.error(`\n[check-budgets] next build failed (exit ${build.status ?? 1})`);
  process.exit(build.status ?? 1);
}

function stripAnsi(text) {
  return text.replace(/\u001b\[[0-9;]*m/g, "");
}

function toKb(value, unit) {
  const normalized = unit.toLowerCase();
  if (normalized === "b") return value / 1024;
  if (normalized === "mb") return value * 1024;
  if (normalized === "gb") return value * 1024 ** 2;
  return value;
}

function parseRouteTable(text) {
  const routes = {};
  for (const rawLine of stripAnsi(text).split(/\r?\n/)) {
    const shared = rawLine.match(/First Load JS shared by all\s+([\d.]+)\s*([kKmMgG]?[bB])/);
    if (shared) {
      routes.shared = toKb(Number(shared[1]), shared[2]);
      continue;
    }
    const match = rawLine.match(/(?:^|\s)(\/[^\s]*)\s+([\d.]+)\s*([kKmMgG]?[bB])\s+([\d.]+)\s*([kKmMgG]?[bB])/);
    if (match) routes[match[1]] = toKb(Number(match[4]), match[5]);
  }
  return routes;
}

const routes = parseRouteTable(output);
// Next prints one bundle size for a dynamic route and only a sample of its
// concrete paths. Require each explicit lab to be prerendered before using the
// size of its parent route; a missing lab must still fail its budget.
const prerendered = JSON.parse(readFileSync(path.join(root, ".next", "prerender-manifest.json"), "utf8")).routes;
for (const route of Object.keys(budgets)) {
  if (routes[route] !== undefined) continue;
  const source = prerendered[route]?.srcRoute;
  if (source && routes[source] !== undefined) routes[route] = routes[source];
}
console.log(`\n[check-budgets] parsed: ${Object.entries(routes).map(([route, kb]) => `${route}=${kb.toFixed(1)}kB`).join(", ")}`);

const failures = [];
for (const [route, budget] of Object.entries(budgets)) {
  const actual = routes[route];
  if (actual === undefined) {
    failures.push(`${route}: not found in the build route table (budget ${budget} kB)`);
  } else if (actual > budget) {
    failures.push(`${route}: ${actual.toFixed(1)} kB > ${budget} kB budget`);
  }
}

if (failures.length > 0) {
  console.error(`[check-budgets] ${failures.length} over budget:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log("[check-budgets] all routes within budget");
