#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const REQUIRED_FILES = ["task.yaml", "solution.sh", "run-tests.sh"];
const OPTIONAL_CONTAINER_FILES = ["Dockerfile", "docker-compose.yml", "compose.yaml"];
const TEST_DIRS = ["tests", "test"];

function readMaybe(path) {
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

function hasAny(base, names) {
  return names.some((name) => existsSync(join(base, name)));
}

function extractYamlValue(text, key) {
  const pattern = new RegExp(`^${key}:\\s*(.+)$`, "m");
  const match = text.match(pattern);
  return match ? match[1].replace(/^['"]|['"]$/g, "").trim() : "";
}

export function auditTask(taskDir) {
  const findings = [];
  const evidence = [];
  const taskYamlPath = join(taskDir, "task.yaml");
  const taskYaml = readMaybe(taskYamlPath);
  const testsDir = TEST_DIRS.find((dir) => existsSync(join(taskDir, dir)));
  const testsText = testsDir ? readMaybe(join(taskDir, testsDir, "test_task.py")) : "";
  const runTests = readMaybe(join(taskDir, "run-tests.sh"));
  const solution = readMaybe(join(taskDir, "solution.sh"));

  for (const file of REQUIRED_FILES) {
    const present = existsSync(join(taskDir, file));
    evidence.push({ item: file, status: present ? "present" : "missing" });
    if (!present) {
      findings.push({
        severity: "high",
        title: `Missing ${file}`,
        detail: `${file} is required for a reproducible task handoff.`
      });
    }
  }

  const hasContainer = hasAny(taskDir, OPTIONAL_CONTAINER_FILES);
  evidence.push({ item: "container definition", status: hasContainer ? "present" : "missing" });
  if (!hasContainer) {
    findings.push({
      severity: "medium",
      title: "Missing container definition",
      detail: "Add a Dockerfile or compose file so runners can reproduce the task environment."
    });
  }

  evidence.push({ item: "tests directory", status: testsDir ? testsDir : "missing" });
  if (!testsDir) {
    findings.push({
      severity: "high",
      title: "Missing tests directory",
      detail: "Add pytest tests that mirror the instructions exactly."
    });
  }

  const instruction = extractYamlValue(taskYaml, "instruction");
  const difficulty = extractYamlValue(taskYaml, "difficulty");
  const expectedFiles = extractYamlValue(taskYaml, "expected_files");
  const tags = extractYamlValue(taskYaml, "tags");

  if (instruction.length < 80) {
    findings.push({
      severity: "medium",
      title: "Instruction is too thin",
      detail: "The task instruction should specify inputs, outputs, filenames, and exact formatting rules."
    });
  }

  if (!difficulty || !["easy", "medium", "hard"].includes(difficulty.toLowerCase())) {
    findings.push({
      severity: "low",
      title: "Difficulty metadata is missing or nonstandard",
      detail: "Use easy, medium, or hard so task families can be calibrated."
    });
  }

  if (!expectedFiles.includes("[")) {
    findings.push({
      severity: "medium",
      title: "Expected files are not explicit",
      detail: "List expected deliverable paths in task.yaml so tests and instructions stay aligned."
    });
  }

  if (!tags.includes("[")) {
    findings.push({
      severity: "low",
      title: "Tags are missing or not list-shaped",
      detail: "Tags help route tasks to the right evaluator or model benchmark family."
    });
  }

  if (!/pytest/.test(runTests)) {
    findings.push({
      severity: "medium",
      title: "run-tests.sh does not call pytest",
      detail: "Use an explicit pytest invocation for predictable acceptance checks."
    });
  }

  if (!/assert/.test(testsText)) {
    findings.push({
      severity: "high",
      title: "Tests do not contain assertions",
      detail: "Acceptance tests must assert exact task outcomes, not only run commands."
    });
  }

  if (/curl|wget|http:|https:/.test(taskYaml + testsText + solution)) {
    findings.push({
      severity: "medium",
      title: "Network dependency detected",
      detail: "Benchmark tasks should be offline unless network access is explicitly part of the controlled environment."
    });
  }

  if (!/set -e|set -eu|set -euo pipefail/.test(solution)) {
    findings.push({
      severity: "low",
      title: "Solution script lacks strict shell mode",
      detail: "Use set -euo pipefail or equivalent to avoid hiding command failures."
    });
  }

  const score = Math.max(0, 100 - findings.reduce((sum, finding) => {
    return sum + ({ high: 25, medium: 12, low: 5 }[finding.severity] ?? 5);
  }, 0));

  return {
    task_dir: taskDir,
    score,
    ready: findings.filter((finding) => finding.severity === "high").length === 0,
    metadata: {
      instruction_length: instruction.length,
      difficulty: difficulty || null,
      tags: tags || null,
      expected_files: expectedFiles || null
    },
    evidence,
    findings
  };
}

export function toMarkdown(report) {
  const rows = report.findings.length
    ? report.findings.map((finding) => `| ${finding.severity} | ${finding.title} | ${finding.detail} |`).join("\n")
    : "| info | Ready | No blocking findings found. |";

  return `# CLI Task Audit Report

- Task directory: \`${relative(process.cwd(), report.task_dir) || "."}\`
- Score: ${report.score}/100
- Ready: ${report.ready ? "yes" : "no"}
- Difficulty: ${report.metadata.difficulty ?? "not set"}

## Evidence

${report.evidence.map((item) => `- ${item.item}: ${item.status}`).join("\n")}

## Findings

| Severity | Finding | Detail |
| --- | --- | --- |
${rows}
`;
}

function parseArgs(argv) {
  const args = { taskDir: argv[2], markdown: null, json: null };
  for (let index = 3; index < argv.length; index += 1) {
    if (argv[index] === "--markdown") args.markdown = argv[++index];
    else if (argv[index] === "--json") args.json = argv[++index];
  }
  return args;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseArgs(process.argv);
  if (!args.taskDir) {
    console.error("Usage: terminal-bench-audit.mjs <task-dir> [--markdown report.md] [--json report.json]");
    process.exit(2);
  }
  const report = auditTask(args.taskDir);
  const markdown = toMarkdown(report);
  if (args.markdown) writeFileSync(args.markdown, markdown);
  if (args.json) writeFileSync(args.json, `${JSON.stringify(report, null, 2)}\n`);
  if (!args.markdown) process.stdout.write(markdown);
  process.exit(report.ready ? 0 : 1);
}
