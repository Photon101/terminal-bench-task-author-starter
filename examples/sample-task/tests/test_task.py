import subprocess
from pathlib import Path


def run_command(*args):
    return subprocess.run(args, text=True, capture_output=True, check=False)


def test_level_counts_are_sorted_and_exact(tmp_path):
    log_file = tmp_path / "events.log"
    log_file.write_text(
        "WARN|disk high\n"
        "INFO|started\n"
        "\n"
        "ERROR|failed job\n"
        "INFO|finished\n",
        encoding="utf-8",
    )

    result = run_command("python3", "summarize_levels.py", str(log_file))

    assert result.returncode == 0
    assert result.stdout == "ERROR=1\nINFO=2\nWARN=1\n"
    assert result.stderr == ""


def test_missing_argument_exits_with_usage():
    result = run_command("python3", "summarize_levels.py")

    assert result.returncode == 2
    assert "usage: summarize_levels.py <log-file>" in result.stderr
