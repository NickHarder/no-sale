#!/usr/bin/env python3
"""Ask before a second run of a gate skill: the hook Claude Code runs before a Skill tool call.

    scripts/gate_hook.py hook             PreToolUse on the Skill tool, from .claude/settings.json
    scripts/gate_hook.py decide <skill>   what the hook would answer before a call of the skill

`GATE_ARTIFACTS` in scripts/kit.conf names the document each gate skill writes
(`define-personas=docs/USERS.md`, ...). When that document exists, a second run is the owner's to
start: the hook answers ask, naming the document. For a first run, for a skill that writes no gate
document and for any other tool it says nothing, and Claude Code's permission settings decide; the
owner's rule lets a first run go. At a gate's first call with the work committed, once per gate (a
marker named after its document in git's folder), it tells the owner that once the gate returns is
a good point to type /clear: the session after it starts from the re-entry brief. A skill the
owner types as `/skill` does not pass through the hook. When the check itself fails, the hook
asks and names the error: a hook that crashed would exit 1, and Claude Code lets the call go on
after any exit but 2, so a second run would pass unasked.

`scripts/status.py` and `scripts/blockers.py` read the ladder from the same key through this
module. Exit 0 always from the hook; `decide` prints the answer and the reason, or nothing.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Final

EXIT_RAN: Final = 0
KIT_CONF: Final = "scripts/kit.conf"
ARTIFACTS_KEY: Final = "GATE_ARTIFACTS"
SKILL_TOOL: Final = "Skill"
HOOK_EVENT: Final = "PreToolUse"
ASK: Final = "ask"
CLEAR_MARKER_PREFIX: Final = "clear-nudged-"


def read_conf(path: Path) -> dict[str, str]:
    """Return the KEY=value pairs of kit.conf, or nothing when the project has none."""
    if not path.is_file():
        return {}
    pairs = [
        line.split("=", 1)
        for line in path.read_text(encoding="utf-8", errors="replace").splitlines()
        if "=" in line and not line.lstrip().startswith("#")
    ]
    return {key.strip(): value.strip() for key, value in pairs}


def artifacts_of(conf: dict[str, str]) -> dict[str, str]:
    """Return the artifact each gate skill writes, as kit.conf names them: skill=path, by comma."""
    pairs = [
        entry.split("=", 1) for entry in conf.get(ARTIFACTS_KEY, "").split(",") if "=" in entry
    ]
    return {skill.strip(): artifact.strip() for skill, artifact in pairs}


def nested(value: object, keys: tuple[str, ...]) -> object:
    """Return the value under the keys of nested mappings, or None where the path is not there."""
    found = value
    for key in keys:
        if not isinstance(found, dict):
            return None
        found = found.get(key)
    return found


def skill_called(call: object) -> str:
    """Return the skill a Skill tool call names, or nothing when the call is another tool's."""
    if nested(call, ("tool_name",)) != SKILL_TOOL:
        return ""
    skill = nested(call, ("tool_input", "skill"))
    return str(skill).strip().lstrip("/").split(" ", 1)[0] if isinstance(skill, str) else ""


def decision_for(repository: Path, skill: str) -> tuple[str, str] | None:
    """Return ask and its reason when the skill's gate document exists; None for any other call."""
    artifact = artifacts_of(read_conf(repository / KIT_CONF)).get(skill)
    if not artifact or not (repository / artifact).exists():
        return None
    return (
        ASK,
        f"{artifact} exists: a second run is the owner's to start; say yes to run {skill} again",
    )


def git_text(repository: Path, *arguments: str) -> str | None:
    """Return what git prints in the repository, stripped, or None when it cannot run or refuses."""
    git_executable = shutil.which("git")
    if git_executable is None:
        return None
    done = subprocess.run(  # noqa: S603  fixed arguments, no shell, the executable is resolved
        [git_executable, "-C", str(repository), *arguments],
        capture_output=True,
        text=True,
        check=False,
    )
    return done.stdout.strip() if done.returncode == 0 else None


def clear_nudge(repository: Path, skill: str) -> str:
    """Return the line that tells the owner a gate's first run is a point to /clear, or nothing."""
    artifact = artifacts_of(read_conf(repository / KIT_CONF)).get(skill)
    if not artifact or (repository / artifact).exists():
        return ""
    changed = git_text(repository, "status", "--porcelain")
    marker_text = git_text(
        repository, "rev-parse", "--git-path", CLEAR_MARKER_PREFIX + artifact.replace("/", "-")
    )
    if changed is None or changed or not marker_text:
        return ""
    marker = repository / marker_text
    if marker.exists():
        return ""
    marker.write_text(f"{skill}\n", encoding="utf-8")
    return (
        f"{skill} starts the gate that writes {artifact}, the work before it committed: once it"
        " returns is a good point to type /clear; the session after it starts from the repository"
    )


def write_hook_decision(answer: str, reason: str) -> None:
    """Write the decision Claude Code reads from a PreToolUse hook's standard output."""
    sys.stdout.write(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": HOOK_EVENT,
                    "permissionDecision": answer,
                    "permissionDecisionReason": reason,
                }
            }
        )
        + "\n"
    )


def run_hook(repository: Path) -> int:
    """Answer Claude Code before a skill call: ask for a second gate run, else nothing."""
    try:
        call: object = json.loads(sys.stdin.read())
        decided = decision_for(repository, skill_called(call))
    # Any failure of the check asks: none may let a second run pass unasked.
    except Exception as error:
        failure = f"{type(error).__name__}: {error}"
        write_hook_decision(
            ASK, f"gate-hook: the check failed ({failure}); asking rather than allowing"
        )
        return EXIT_RAN
    if decided is not None:
        write_hook_decision(*decided)
        return EXIT_RAN
    try:
        nudge = clear_nudge(repository, skill_called(call))
    except OSError:
        return EXIT_RAN
    if nudge:
        sys.stdout.write(json.dumps({"systemMessage": nudge}) + "\n")
    return EXIT_RAN


def repository_root(directory: Path) -> Path:
    """Return the git repository the directory is in, or the directory itself outside one."""
    top = git_text(directory, "rev-parse", "--show-toplevel")
    return Path(top) if top else directory


def main() -> int:
    """Run the hook, or say what it would answer for a skill."""
    parser = argparse.ArgumentParser(description="Ask before a second run of a gate skill.")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("hook", help="before a skill call: ask for a second gate run, else nothing")
    decide = commands.add_parser("decide", help="what the hook would answer for a skill")
    decide.add_argument("skill", help="the skill about to be called")
    arguments = parser.parse_args()
    repository = repository_root(Path.cwd())
    if arguments.command == "hook":
        return run_hook(repository)
    decided = decision_for(repository, arguments.skill)
    if decided is not None:
        answer, reason = decided
        sys.stdout.write(f"{answer}: {reason}\n")
    return EXIT_RAN


if __name__ == "__main__":
    sys.exit(main())
