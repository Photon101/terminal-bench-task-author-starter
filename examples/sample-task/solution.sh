#!/usr/bin/env bash
set -euo pipefail
cat > summarize_levels.py <<'PY'
#!/usr/bin/env python3
import sys
from collections import Counter

if len(sys.argv) != 2:
    print("usage: summarize_levels.py <log-file>", file=sys.stderr)
    raise SystemExit(2)

counts = Counter()
with open(sys.argv[1], encoding="utf-8") as handle:
    for raw in handle:
        line = raw.strip()
        if not line:
            continue
        level, _, _message = line.partition("|")
        if level:
            counts[level] += 1

for level in sorted(counts):
    print(f"{level}={counts[level]}")
PY
chmod +x summarize_levels.py
