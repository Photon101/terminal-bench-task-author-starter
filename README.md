# Terminal-Bench Task Author Starter

This is a small proof pack for deterministic CLI benchmark task authoring. It audits a task folder for the pieces a model-evaluation or Terminal-Bench style workflow usually needs:

- `task.yaml` with clear instruction, difficulty, tags, and expected files.
- `Dockerfile` or container notes for isolated execution.
- `tests/` with pytest-based acceptance checks.
- `solution.sh` or equivalent golden solution.
- `run-tests.sh` so the packet can be verified consistently.
- A short report that flags missing files, weak instructions, unsafe network assumptions, and reproducibility risks.

It is intentionally dependency-light. The auditor uses only Node's standard library so the packet can run quickly in a clean repo.

## Run

```bash
npm test
npm run demo
node src/terminal-bench-audit.mjs examples/sample-task --markdown examples/sample-report.md --json examples/sample-report.json
```

## Example Output

The included sample task asks the agent to build a CLI summarizer that reads newline-delimited event records and prints counts by level. The tests validate exact output, deterministic sorting, and a non-zero exit for missing input using `python3`.

`npm run demo` writes:

- `examples/sample-report.md`
- `examples/sample-report.json`

## What This Proves

This repo is a generic, non-client-specific proof for:

- CLI benchmark task design.
- Golden-solution and test-harness packaging.
- Reproducibility review before a task goes to annotators or model-evaluation pipelines.
- Fast handoff notes that identify exactly what a benchmark packet is missing.

It does not claim to be an official Terminal-Bench implementation. It is a compact starter and audit format for buyers who need deterministic CLI evaluation tasks prepared or reviewed.
