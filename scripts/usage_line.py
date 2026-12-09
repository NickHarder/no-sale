#!/usr/bin/env python3
"""The status line: the plan's weekly usage and the context window, shown and written down.

Claude Code runs this script as the status line (`statusLine` in a project's
`.claude/settings.json` and the kit's own) after each response, with JSON on stdin. Of what
Claude Code hands the kit, only that JSON carries the plan's usage: `rate_limits.seven_day`, with
`used_percentage` (0 to 100) and `resets_at` (Unix seconds), for a claude.ai Pro, Max or Ultra
subscription and only after the session's first response. Hooks get no usage at all.

The script prints one line, `weekly 41% · resets Thu 09:00`, and writes the whole percentage and
the reset time, `41 1793700000`, to `weekly-usage-<session id>` in git's folder of the project,
where `scripts/stop_check.sh` reads it: at `HANDOFF_AT_USAGE_PERCENT` the Stop hook asks once for
the work to be finished or handed off. A line without the weekly window takes the file away, as
Claude Code drops a window once it resets. The context window's share used is shown first,
`context 38%`, and written to `context-usage-<session id>`: at 60 percent the Stop hook asks for a
handoff and a /clear. Outside a repository it writes nothing, and on JSON it cannot read it prints
nothing; it never fails, since a status line is never worth an error.

It runs on the Python 3.9 macOS ships, as well as on the project's own.
"""

from __future__ import annotations

import datetime
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Final

USAGE_FILE_PREFIX: Final = "weekly-usage-"
CONTEXT_FILE_PREFIX: Final = "context-usage-"
SESSION_NAME_PATTERN: Final = re.compile(r"[^A-Za-z0-9_-]")
GIT_PROGRAM: Final = "git"
RESET_TIME_FORMAT: Final = "%a %H:%M"


class WeeklyUsage:
    """The weekly window of the plan's usage: the whole percentage used and when it resets."""

    def __init__(self, used_percent: int, resets_at_seconds: int) -> None:
        """Hold the percentage, rounded down to a whole number, and the reset in Unix seconds."""
        self.used_percent = used_percent
        self.resets_at_seconds = resets_at_seconds


def weekly_usage_in(given: object) -> WeeklyUsage | None:
    """Return the weekly window from the status line's JSON, or None when it is not there."""
    if not isinstance(given, dict):
        return None
    rate_limits = given.get("rate_limits")
    if not isinstance(rate_limits, dict):
        return None
    seven_day = rate_limits.get("seven_day")
    if not isinstance(seven_day, dict):
        return None
    used_percentage = seven_day.get("used_percentage")
    resets_at = seven_day.get("resets_at")
    if isinstance(used_percentage, bool) or not isinstance(used_percentage, (int, float)):
        return None
    if isinstance(resets_at, bool) or not isinstance(resets_at, (int, float)):
        return None
    return WeeklyUsage(int(used_percentage), int(resets_at))


def context_percent_in(given: object) -> int | None:
    """Return the whole percentage of the context window used, or None when the JSON has none."""
    window = given.get("context_window") if isinstance(given, dict) else None
    used = window.get("used_percentage") if isinstance(window, dict) else None
    return None if isinstance(used, bool) or not isinstance(used, (int, float)) else int(used)


def project_folder_in(given: object) -> Path | None:
    """Return the folder Claude Code was started in, from the JSON, or None when it says none."""
    if not isinstance(given, dict):
        return None
    workspace = given.get("workspace")
    project_dir = workspace.get("project_dir") if isinstance(workspace, dict) else None
    folder = project_dir if isinstance(project_dir, str) else given.get("cwd")
    return Path(folder) if isinstance(folder, str) and folder else None


def usage_file(project_folder: Path, session_id: str, prefix: str) -> Path | None:
    """Return the session's file of the prefix in git's folder of the project; None outside one."""
    git_executable = shutil.which(GIT_PROGRAM)
    if git_executable is None or not project_folder.is_dir():
        return None
    file_name = prefix + SESSION_NAME_PATTERN.sub("_", session_id or "unknown")
    done = subprocess.run(  # noqa: S603  fixed arguments, no shell, the executable is resolved
        [git_executable, "-C", str(project_folder), "rev-parse", "--git-path", file_name],
        capture_output=True,
        text=True,
        check=False,
    )
    git_path_text = done.stdout.strip()
    if done.returncode != 0 or not git_path_text:
        return None
    git_path = Path(git_path_text)
    return git_path if git_path.is_absolute() else project_folder / git_path


def shown_line(weekly: WeeklyUsage) -> str:
    """Return the status line's text for the weekly window, the reset in local time."""
    resets_at = datetime.datetime.fromtimestamp(weekly.resets_at_seconds)
    return f"weekly {weekly.used_percent}% · resets {resets_at.strftime(RESET_TIME_FORMAT)}"


def write_down(file: Path, line: str | None) -> None:
    """Write a line for the Stop hook, or take the file away when there is none."""
    try:
        if line is None:
            file.unlink(missing_ok=True)
            return
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(f"{line}\n", encoding="utf-8")
    except OSError:
        return


def main() -> int:
    """Read the status line's JSON on stdin, write the weekly usage down and print the line."""
    try:
        given: object = json.loads(sys.stdin.read())
    except (json.JSONDecodeError, OSError, UnicodeDecodeError):
        return 0
    weekly = weekly_usage_in(given)
    context_percent = context_percent_in(given)
    project_folder = project_folder_in(given)
    session_id = given.get("session_id") if isinstance(given, dict) else None
    lines = {
        USAGE_FILE_PREFIX: f"{weekly.used_percent} {weekly.resets_at_seconds}" if weekly else None,
        CONTEXT_FILE_PREFIX: None if context_percent is None else str(context_percent),
    }
    for prefix, line in lines.items():
        file = (
            usage_file(project_folder, session_id, prefix)
            if project_folder is not None and isinstance(session_id, str)
            else None
        )
        if file is not None:
            write_down(file, line)
    shown = [
        *([f"context {context_percent}%"] if context_percent is not None else []),
        *([shown_line(weekly)] if weekly is not None else []),
    ]
    if shown:
        sys.stdout.write(" · ".join(shown) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
