import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { auditTask, toMarkdown } from "../src/terminal-bench-audit.mjs";

test("sample task is ready and scored highly", () => {
  const report = auditTask("examples/sample-task");
  assert.equal(report.ready, true);
  assert.ok(report.score >= 85);
  assert.equal(report.findings.filter((finding) => finding.severity === "high").length, 0);
});

test("missing tests are flagged as a high severity finding", () => {
  const dir = mkdtempSync(join(tmpdir(), "tb-task-"));
  writeFileSync(join(dir, "task.yaml"), "instruction: 'short'\ndifficulty: easy\n");
  writeFileSync(join(dir, "solution.sh"), "#!/usr/bin/env bash\nset -euo pipefail\n");
  writeFileSync(join(dir, "run-tests.sh"), "#!/usr/bin/env bash\npytest tests\n");
  writeFileSync(join(dir, "Dockerfile"), "FROM python:3.12-slim\n");
  const report = auditTask(dir);
  assert.equal(report.ready, false);
  assert.ok(report.findings.some((finding) => finding.title === "Missing tests directory"));
});

test("markdown report includes evidence and findings table", () => {
  const report = auditTask("examples/sample-task");
  const markdown = toMarkdown(report);
  assert.match(markdown, /CLI Task Audit Report/);
  assert.match(markdown, /task.yaml: present/);
  assert.match(markdown, /Findings/);
});
