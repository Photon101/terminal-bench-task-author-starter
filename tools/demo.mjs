import { auditTask, toMarkdown } from "../src/terminal-bench-audit.mjs";
import { writeFileSync } from "node:fs";

const report = auditTask("examples/sample-task");
writeFileSync("examples/sample-report.md", toMarkdown(report));
writeFileSync("examples/sample-report.json", `${JSON.stringify(report, null, 2)}\n`);
console.log(`score=${report.score} ready=${report.ready}`);
