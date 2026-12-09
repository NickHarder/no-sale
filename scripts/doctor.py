#!/usr/bin/env python3
"""Is this machine ready for the project? One report, which never fails.

    make doctor        (scripts/doctor.py)

The gate finds a machine that is not set up one tool at a time, with exit 3. This says it all at
once: Python and uv, the project's virtualenv and the tools in it, the tools the installer puts on
the machine (gitleaks, oasdiff), node when a language layer wants it, the program of each check in
scripts/checks.conf, the git hooks, the index files of the bundle, the env file beside its
example, Claude Code's version against the first that reads a project's AGENTS.md, and any
CLAUDE.md in a folder above the project or inside .claude/, which would switch AGENTS.md off
unseen (the layout rule sees the one in the project itself), whether Claude Code's sandbox is on
and denies the env file, and whether GitHub refuses a force-push to the default branch, which `gh`
reads: the guard is a tripwire, and these are the boundaries. Each line says what is there, with
its version, or what is missing and how to get it.
It reads nothing but what it names, never the env file's contents, and changes nothing.

Exit 0 always: the report is the result.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
from collections.abc import Sequence
from pathlib import Path, PurePosixPath
from typing import Final

ROOT: Final = Path(__file__).resolve().parents[1]
KIT_CONF: Final = ROOT / "scripts" / "kit.conf"
CHECKS_CONF: Final = ROOT / "scripts" / "checks.conf"
HOOKS_FOLDER: Final = ".githooks"
INDEX_NAME: Final = "index.md"
BUNDLE_SCRIPT: Final = "scripts/okf_bundle.py"
DOCS: Final = ROOT / "docs"
ENV_EXAMPLE: Final = ".env.example"
ENV_FILE: Final = ".env"
PREFIX: Final = "doctor: "
VERSION_PATTERN: Final = re.compile(r"\d+(?:\.\d+)+")
MACHINE_TOOLS: Final = ("gitleaks", "oasdiff")
VENV_TOOLS: Final = ("python", "ruff", "mypy", "pytest")
INSTALL_HINT: Final = "make tools (brew on a Mac)"
BOOTSTRAP_HINT: Final = "make bootstrap"
# The first Claude Code that reads a project's AGENTS.md itself, as install.sh holds it too.
CLAUDE_CODE_MINIMUM: Final = (2, 1, 277)
CLAUDE_CODE_MINIMUM_TEXT: Final = ".".join(str(part) for part in CLAUDE_CODE_MINIMUM)
CLAUDE_CODE_INSTALL: Final = "curl -fsSL https://claude.ai/install.sh | bash"
INSTRUCTION_FILE_NAMES: Final = ("CLAUDE.md", "CLAUDE.local.md")
TOOL_FOLDER: Final = ".claude"
CONF_LINE_PATTERN: Final = re.compile(r"^([A-Z_]+)=(.*)$", re.MULTILINE)
CHECK_LINE_PATTERN: Final = re.compile(r"^(lint|tests)\s+([\w.-]+):\s*(\S+)", re.MULTILINE)
ASSIGNMENT_PATTERN: Final = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*=")
LANGUAGE_DIRECTORY_KEYS: Final = ("TYPESCRIPT_DIR",)
SHARED_SETTINGS_NAME: Final = ".claude/settings.json"
LOCAL_SETTINGS_NAME: Final = ".claude/settings.local.json"
# A denyRead entry that keeps a command from the env file: `.env`, `.env.*` or `.env*`.
ENV_DENY_PATTERN: Final = re.compile(r"^\.env(\*|\.\*)?$")
NON_FAST_FORWARD_RULE: Final = "non_fast_forward"


def version_of(command: Sequence[str]) -> str:
    """Return the version a command prints, or nothing when it cannot run or names none."""
    try:
        done = subprocess.run(  # noqa: S603  a fixed command of the machine, asked its version
            list(command), capture_output=True, text=True, check=False, timeout=20
        )
    except (OSError, subprocess.TimeoutExpired):
        return ""
    matched = VERSION_PATTERN.search(f"{done.stdout}\n{done.stderr}")
    return matched.group(0) if matched is not None else ""


def tool_line(name: str, executable: str | None, hint: str) -> str:
    """Return one line on a tool: its path and version when it is there, else how to get it."""
    if executable is None:
        return f"{name}: missing; {hint}"
    version = version_of([executable, "--version"])
    return f"{name} {version} ({executable})" if version else f"{name} ({executable})"


def configuration(text: str) -> dict[str, str]:
    """Return the keys of scripts/kit.conf as it is written."""
    return {
        matched.group(1): matched.group(2).strip() for matched in CONF_LINE_PATTERN.finditer(text)
    }


def venv_lines(service_directory: Path) -> list[str]:
    """Return one line per tool of the project's virtualenv, or one saying there is none."""
    binaries = service_directory / ".venv" / "bin"
    if not (binaries / "python").is_file():
        return [f"virtualenv: none at {service_directory}/.venv; {BOOTSTRAP_HINT}"]
    return [
        tool_line(
            f"venv {tool}",
            str(binaries / tool) if (binaries / tool).is_file() else None,
            BOOTSTRAP_HINT,
        )
        for tool in VENV_TOOLS
    ]


def check_program_lines(checks_text: str) -> list[str]:
    """Return a line per check of scripts/checks.conf whose program is missing, or one for all."""
    missing = [
        f"check {name} ({group}) runs {program}, which is missing;"
        " scripts/checks.conf says how to get it"
        for group, name, program in CHECK_LINE_PATTERN.findall(checks_text)
        if not ASSIGNMENT_PATTERN.match(program) and shutil.which(program) is None
    ]
    return missing or ["checks.conf: every check's program is there"]


def hooks_line() -> str:
    """Return whether the git hooks are on: core.hooksPath names the hooks folder."""
    git_executable = shutil.which("git")
    if git_executable is None:
        return "git: not installed"
    try:
        done = subprocess.run(  # noqa: S603  git, asked one setting
            [git_executable, "-C", str(ROOT), "config", "core.hooksPath"],
            capture_output=True,
            text=True,
            check=False,
        )
    except OSError:
        return "git: not installed"
    hooks_path = done.stdout.strip()
    if hooks_path == HOOKS_FOLDER:
        return "git hooks on (core.hooksPath=.githooks)"
    return f"git hooks off; {BOOTSTRAP_HINT}, or git config core.hooksPath .githooks"


def index_line() -> str:
    """Return whether every directory of the bundle has its index file; none without the bundle."""
    if not (ROOT / BUNDLE_SCRIPT).is_file():
        return "docs/: plain Markdown, without the bundle layer; no index files to check"
    directories = (
        [DOCS, *(path for path in DOCS.rglob("*") if path.is_dir())] if DOCS.is_dir() else []
    )
    without = [directory for directory in directories if not (directory / INDEX_NAME).is_file()]
    if not DOCS.is_dir():
        return "docs/: missing"
    if without:
        return f"docs/: {len(without)} director(y/ies) without an index; make docs-index"
    return f"docs/: every directory has its index ({len(directories)})"


def env_line() -> str:
    """Return whether the env file stands beside its example, by name alone."""
    example_there = (ROOT / ENV_EXAMPLE).is_file()
    env_there = (ROOT / ENV_FILE).is_file()
    if not example_there:
        return "env: no example file to copy; nothing to set up"
    return (
        "env: the file is there (never read by the kit)"
        if env_there
        else f"env: copy {ENV_EXAMPLE} and fill it in"
    )


def settings_files() -> list[tuple[str, Path]]:
    """Return Claude Code's settings files that can turn the sandbox on, the strongest first.

    Each comes with the name the report shows: the project's local file overrides the project's
    shared one, which overrides the user's.
    """
    home = Path(os.environ.get("HOME", str(Path.home())))
    return [
        (LOCAL_SETTINGS_NAME, ROOT / LOCAL_SETTINGS_NAME),
        (SHARED_SETTINGS_NAME, ROOT / SHARED_SETTINGS_NAME),
        (f"~/{SHARED_SETTINGS_NAME}", home / SHARED_SETTINGS_NAME),
    ]


def sandbox_section(settings_file: Path) -> dict[str, object]:
    """Return a settings file's `sandbox` object; empty when the file is missing or unreadable."""
    try:
        settings: object = json.loads(settings_file.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    if not isinstance(settings, dict):
        return {}
    section: object = settings.get("sandbox")
    return section if isinstance(section, dict) else {}


def denies_the_env_file(sandbox: dict[str, object]) -> bool:
    """Say whether a `sandbox` object's `filesystem.denyRead` names an env file (`./.env`)."""
    filesystem: object = sandbox.get("filesystem")
    if not isinstance(filesystem, dict):
        return False
    denied_paths: object = filesystem.get("denyRead")
    if not isinstance(denied_paths, list):
        return False
    return any(
        isinstance(denied_path, str) and ENV_DENY_PATTERN.match(PurePosixPath(denied_path).name)
        for denied_path in denied_paths
    )


def sandbox_line() -> str:
    """Return whether Claude Code's sandbox is on, and whether it keeps a command from an env file.

    The guard reads a command's text, so a glob or a variable gets past it: it is a tripwire. The
    sandbox is the boundary, but it lets a command read the whole machine unless `denyRead` says
    otherwise, so both are said. The strongest file that sets `enabled` decides; `denyRead` lists
    from every file count, as Claude Code merges them.
    """
    sandboxes = [(name, sandbox_section(settings_file)) for name, settings_file in settings_files()]
    deciding = next(
        (
            (name, sandbox["enabled"])
            for name, sandbox in sandboxes
            if isinstance(sandbox.get("enabled"), bool)
        ),
        None,
    )
    if deciding is None or deciding[1] is False:
        where = f" ({deciding[0]})" if deciding is not None else ""
        return (
            f"sandbox: off{where}; the guard is a tripwire, not a boundary, and a glob or a"
            " variable gets past it: /sandbox in Claude Code turns the sandbox on, with ./.env in"
            " sandbox.filesystem.denyRead"
        )
    if any(denies_the_env_file(sandbox) for _, sandbox in sandboxes):
        return f"sandbox: on ({deciding[0]}); its denyRead names the env file"
    return (
        f"sandbox: on ({deciding[0]}), but no sandbox.filesystem.denyRead names the env file, so a"
        ' sandboxed command can still read it; add "./.env" and "./.env.*" there'
    )


def gh_answer(arguments: Sequence[str]) -> str | None:
    """Return what `gh` prints for these arguments, or None when it is missing or fails."""
    gh_program = shutil.which("gh")
    if gh_program is None:
        return None
    try:
        done = subprocess.run(  # noqa: S603  gh, asked to read the repository's settings
            [gh_program, *arguments], capture_output=True, text=True, check=False, timeout=20
        )
    except (OSError, subprocess.TimeoutExpired):
        return None
    return done.stdout.strip() if done.returncode == 0 else None


def force_push_line() -> str:
    """Return whether the server refuses a force-push to the default branch, as gh reads it.

    The guard refuses one by reading the command's text; the server's rule is what holds when
    the text gets past it. A ruleset with a `non_fast_forward` rule, or classic branch protection
    that does not allow force pushes, blocks it. Only GitHub is asked; it reads and never writes.
    """
    default_branch = gh_answer(
        ["repo", "view", "--json", "defaultBranchRef", "--jq", ".defaultBranchRef.name"]
    )
    if not default_branch:
        return (
            "force-push: not checked; gh is missing, signed out, or the repository is not on GitHub"
            " (the server's rule is the boundary, the guard a tripwire)"
        )
    rules_text = gh_answer(["api", f"repos/{{owner}}/{{repo}}/rules/branches/{default_branch}"])
    try:
        rules: object = json.loads(rules_text) if rules_text else []
    except ValueError:
        rules = []
    if isinstance(rules, list) and any(
        isinstance(rule, dict) and rule.get("type") == NON_FAST_FORWARD_RULE for rule in rules
    ):
        return f"force-push: blocked on {default_branch} by a ruleset"
    protection_text = gh_answer(
        ["api", f"repos/{{owner}}/{{repo}}/branches/{default_branch}/protection"]
    )
    try:
        protection: object = json.loads(protection_text) if protection_text else None
    except ValueError:
        protection = None
    if isinstance(protection, dict):
        allowed: object = protection.get("allow_force_pushes")
        if not (isinstance(allowed, dict) and allowed.get("enabled") is True):
            return f"force-push: blocked on {default_branch} by branch protection"
    return (
        f"force-push: allowed on {default_branch} by the server; the guard is only a tripwire:"
        " add a ruleset that blocks force pushes (Settings, Rules, Rulesets)"
    )


def version_parts(version_text: str) -> tuple[int, ...]:
    """Return a version's numbers, `2.1.292` as (2, 1, 292); nothing when there is no version."""
    matched = VERSION_PATTERN.search(version_text)
    return tuple(int(part) for part in matched.group(0).split(".")) if matched else ()


def claude_code_line() -> str:
    """Return Claude Code's version against the first that reads AGENTS.md, or its absence."""
    executable = shutil.which("claude")
    if executable is None:
        return (
            f"claude: not installed (optional; {CLAUDE_CODE_MINIMUM_TEXT} or later reads a"
            f" project's AGENTS.md); {CLAUDE_CODE_INSTALL}"
        )
    version = version_of([executable, "--version"])
    parts = version_parts(version)
    if not parts:
        return (
            f"claude: there, and its version could not be read; {CLAUDE_CODE_MINIMUM_TEXT} or later"
            " reads AGENTS.md"
        )
    if parts < CLAUDE_CODE_MINIMUM:
        return (
            f"claude {version}: too old to read a project's AGENTS.md, which"
            f" {CLAUDE_CODE_MINIMUM_TEXT} or later does; claude update"
        )
    return f"claude {version} (reads AGENTS.md)"


def instruction_files_around(root: Path) -> list[Path]:
    """Return each CLAUDE.md or CLAUDE.local.md above the project, or in its .claude/."""
    above = [parent / name for parent in root.resolve().parents for name in INSTRUCTION_FILE_NAMES]
    inside = [root / TOOL_FOLDER / name for name in INSTRUCTION_FILE_NAMES]
    return [path for path in [*above, *inside] if path.is_file()]


def instruction_file_lines() -> list[str]:
    """Return whether a CLAUDE.md above the project or in .claude/ would switch AGENTS.md off."""
    found = instruction_files_around(ROOT)
    if not found:
        return [f"CLAUDE.md: none above the project or in {TOOL_FOLDER}/; AGENTS.md is read"]
    return [
        f"CLAUDE.md: {path} switches AGENTS.md off for Claude Code; move its rules into AGENTS.md,"
        " or into ~/.claude/CLAUDE.md for every project, and delete it"
        for path in found
    ]


def report() -> list[str]:
    """Return the report, one line each."""
    conf = configuration(KIT_CONF.read_text(encoding="utf-8")) if KIT_CONF.is_file() else {}
    python_service = conf.get("PYTHON_SERVICE") == "1"
    service_directory = ROOT / conf.get("SERVICE_DIR", ".")
    wants_node = any(key in conf for key in LANGUAGE_DIRECTORY_KEYS)
    checks_text = CHECKS_CONF.read_text(encoding="utf-8") if CHECKS_CONF.is_file() else ""
    return [
        f"python {sys.version.split()[0]} ({sys.executable})",
        tool_line("uv", shutil.which("uv"), "https://docs.astral.sh/uv/ says how to install it"),
        *(
            venv_lines(service_directory)
            if python_service
            else ["virtualenv: none needed (no Python layer)"]
        ),
        *(tool_line(tool, shutil.which(tool), INSTALL_HINT) for tool in MACHINE_TOOLS),
        *(
            [tool_line("node", shutil.which("node"), "the TypeScript layer needs it")]
            if wants_node
            else []
        ),
        *check_program_lines(checks_text),
        hooks_line(),
        index_line(),
        env_line(),
        claude_code_line(),
        sandbox_line(),
        force_push_line(),
        *instruction_file_lines(),
    ]


def main() -> int:
    """Print the report; the result is the report, never an exit code."""
    os.chdir(ROOT)
    sys.stdout.write("".join(f"{PREFIX}{line}\n" for line in report()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
