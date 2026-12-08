import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getOrderedLessons, validateCourse } from "@/app/_lib/content";

// verify:snippets — compile and run every C++/Java/Python snippet in the course
// exactly once. A snippet is expected to be a complete program that exits 0.
// Any non-zero exit (including a compile error) fails the gate. A missing
// toolchain is reported and also fails the gate rather than being skipped.

type Language = "cpp" | "java" | "python";

const LANGUAGES: Language[] = ["cpp", "java", "python"];

function run(command: string, args: string[], cwd: string): SpawnSyncReturns<string> {
  return spawnSync(command, args, { cwd, encoding: "utf8" });
}

function missingTool(command: string, probe: SpawnSyncReturns<string>): void {
  console.error(`[verify:snippets] Toolchain missing: "${command}" is required but could not be run.`);
  if (probe.error) console.error(`  ${probe.error.message}`);
  else console.error(`  exited with status ${probe.status}: ${(probe.stderr || probe.stdout || "").trim()}`);
  process.exit(1);
}

function requireTool(command: string, versionArgs: string[]): void {
  const probe = run(command, versionArgs, process.cwd());
  if (probe.error || probe.status !== 0) missingTool(command, probe);
}

function publicClassName(source: string): string | null {
  const match = source.match(/\bpublic\s+(?:final\s+|abstract\s+)?class\s+([A-Za-z_$][\w$]*)/);
  return match ? match[1] : null;
}

type Outcome = { ok: true } | { ok: false; message: string };

function check(result: SpawnSyncReturns<string>): Outcome {
  if (result.error) return { ok: false, message: result.error.message };
  if (result.status !== 0) {
    return { ok: false, message: `exited ${result.status}\n${(result.stderr || result.stdout || "").trim()}` };
  }
  return { ok: true };
}

function verifySnippet(dir: string, lessonId: string, language: Language, snippet: string): Outcome {
  const work = join(dir, `${lessonId}-${language}`);
  mkdirSync(work, { recursive: true });

  if (language === "python") {
    const file = join(work, "snippet.py");
    writeFileSync(file, snippet, "utf8");
    return check(run("python", [file], work));
  }

  if (language === "cpp") {
    const file = join(work, "snippet.cpp");
    const executable = join(work, process.platform === "win32" ? "snippet.exe" : "snippet");
    writeFileSync(file, snippet, "utf8");
    const compiled = run("g++", ["-std=c++17", "-O2", file, "-o", executable], work);
    if (compiled.status !== 0) return { ok: false, message: `compile error\n${(compiled.stderr || compiled.stdout || "").trim()}` };
    return check(run(executable, [], work));
  }

  const className = publicClassName(snippet) ?? "Main";
  const file = join(work, `${className}.java`);
  writeFileSync(file, snippet, "utf8");
  const compiled = run("javac", [file], work);
  if (compiled.status !== 0) return { ok: false, message: `compile error\n${(compiled.stderr || compiled.stdout || "").trim()}` };
  return check(run("java", [className], work));
}

function main(): void {
  requireTool("python", ["--version"]);
  requireTool("g++", ["--version"]);
  requireTool("javac", ["-version"]);
  requireTool("java", ["-version"]);

  validateCourse();
  const dir = mkdtempSync(join(tmpdir(), "dsa-snippets-"));
  let failures = 0;
  let total = 0;
  try {
    for (const { lesson } of getOrderedLessons()) {
      for (const language of LANGUAGES) {
        total += 1;
        const outcome = verifySnippet(dir, lesson.id, language, lesson.code.languages[language]);
        if (outcome.ok) {
          console.log(`[verify:snippets] ok   ${lesson.id} (${language})`);
        } else {
          failures += 1;
          console.error(`[verify:snippets] FAIL ${lesson.id} (${language})`);
          console.error(outcome.message);
        }
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  if (failures > 0) {
    console.error(`[verify:snippets] ${failures}/${total} snippet(s) failed.`);
    process.exit(1);
  }
  console.log(`[verify:snippets] all ${total} snippet(s) compiled and ran.`);
}

main();
