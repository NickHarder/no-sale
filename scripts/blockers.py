#!/usr/bin/env python3
"""What blocks this project now, and where its plan will need the owner.

    scripts/blockers.py [--no-gate] [--plan <file>]      (make blockers)

It reads what is already there and says, for each thing that holds the work up, who unblocks it
and how. Nothing is changed, run, approved or pushed.

    now     the gate (red, or the machine not set up); work not committed, and commits not pushed;
            the gate ladder (docs/PLAN.md, with scripts/kit.conf): the next gate, a document
            before it not committed, and what the hook before a skill call would answer for it;
            documents changed since their approval; reviews with verdicts no answer covers yet;
            the plan's Requirements rows marked `Owner to do`; the handoff's "Open, for the
            owner", and its count of built work the owner has not seen (`To see:` items) when it
            passes `UNSEEN_LIMIT` in scripts/kit.conf (3 when unset); in the kit, a release in
            the log on main that is not tagged (scripts/release_state.py)
    ahead   each `**You act:** <what> (<kind>)` line of docs/PLAN.md, or of the plan --plan names

Each line starts with its kind: `blocked:` (the work cannot go on), `waits:` (it waits on the
owner), `next:` (what comes next and may start), `ahead:` (where the plan will need the owner).
The `status` skill reads this, then walks the plan for the points no line marks.

In the kit that makes projects, it skips the gate and the ladder, which a kit does not have.

Exit 0 when it ran, whatever it found: a blocker is something to read, never a red run. Exit 2
outside a git repository.
"""

from __future__ import annotations

import argparse
import datetime
import json
import re
import shutil
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Final

import gate_hook
from okf.kinds import KIND_WORDS, OTHER_KIND, first_kind_in

EXIT_RAN: Final = 0
EXIT_COULD_NOT_RUN: Final = 2
GATE_NOT_SET_UP: Final = 3

GATE_SCRIPT: Final = "scripts/gate.sh"
BUNDLE_SCRIPTS: Final = ("scripts/okf_bundle.py", "template/scripts/okf_bundle.py")
KIT_MARKERS: Final = ("copier.yml", "template")
PLAN: Final = "docs/PLAN.md"
# A phase of the plan, its kill criteria's date, and the decision written once that date passed.
PHASE_HEADING_PATTERN: Final = re.compile(
    r"^(?P<marks>#{2,4})\s+(?P<phase>Phase\s+\d+)\b", re.IGNORECASE
)
HEADING_MARKS_PATTERN: Final = re.compile(r"^(?P<marks>#{1,6})\s")
KILL_DATE_PATTERN: Final = re.compile(
    r"\*\*Kill criteria:?\*\*:?[^\n]*?(?P<date>\d{4}-\d{2}-\d{2})"
)
DECISION_PATTERN: Final = re.compile(r"\*\*Decision:?\*\*", re.IGNORECASE)
# The plan's table of what the brief requires: the section under a heading `Requirements`.
REQUIREMENTS_HEADING_PATTERN: Final = re.compile(
    r"^(?P<marks>#{1,6})\s+Requirements\b", re.IGNORECASE
)
HANDOFF: Final = "HANDOFF.md"
DOCS: Final = "docs"
KICKOFF: Final = "kickoff"
OWNER_TO_DO: Final = "Owner to do"
OPEN_HEADING: Final = "## Open, for the owner"
# An open item that waits on the owner to see built work leads with this; past the limit, it waits.
TO_SEE_LEAD: Final = "To see:"
KIT_CONF: Final = "scripts/kit.conf"
UNSEEN_LIMIT_KEY: Final = "UNSEEN_LIMIT"
DEFAULT_UNSEEN_LIMIT: Final = 3
# The kit's own: where its release stands, as JSON with `waits`, each with what and how.
RELEASE_STATE_SCRIPT: Final = "scripts/release_state.py"
# A point starts its line, after a list marker at most; the form quoted in backticks is not one.
YOU_ACT_PATTERN: Final = re.compile(r"^\s*(?:[-*+]\s+|\d+[.)]\s+)?\*\*You act:\*\*\s*(.+?)\s*$")
GATE_RED_PATTERN: Final = re.compile(r"(?:GATE RED|PUSH BLOCKED): ([^=]+?)\s*=")
OPEN_ITEM_PATTERN: Final = re.compile(r"^- (?:\*\*(.+?)\*\*.*|(.+))$")
CHANGED_SINCE_APPROVAL: Final = "changed since the approval"
EVALS: Final = "evals"
CASES: Final = "cases"
# The bundle check's note on a review the agent has not carried into the documents yet.
UNANSWERED_REVIEW_PATTERN: Final = re.compile(
    r"note: (?P<path>\S+):\d+: (?P<count>\d+) verdict\(s\) have no answer yet"
)
OWNER: Final = "the owner"
AGENT: Final = "the agent"


class CannotRunError(Exception):
    """The script cannot look here; the message says why."""


@dataclass(frozen=True)
class Item:
    """One thing that holds the work up or lies ahead: its kind, what, who, and how to clear it."""

    kind: str
    what: str
    who: str = ""
    how: str = ""

    def line(self) -> str:
        """Return the item as the line the script prints."""
        unblocks = f". Unblocks it: {self.who}, {self.how}" if self.who else ""
        return f"{self.kind}: {self.what}{unblocks}"


def git(repository: Path, *arguments: str) -> subprocess.CompletedProcess[str]:
    """Run git in the repository and return what it did; never raises on a refusal."""
    git_executable = shutil.which("git")
    if git_executable is None:
        message = "git is not installed"
        raise CannotRunError(message)
    return subprocess.run(  # noqa: S603  fixed arguments, no shell, the executable is resolved
        [git_executable, "-C", str(repository), *arguments],
        capture_output=True,
        text=True,
        check=False,
    )


def repository_root(directory: Path) -> Path:
    """Return the repository the directory is in.

    Raises:
        CannotRunError: Outside a git repository.
    """
    done = git(directory, "rev-parse", "--show-toplevel")
    if done.returncode != 0:
        message = f"{directory} is not a git repository"
        raise CannotRunError(message)
    return Path(done.stdout.strip())


def is_kit(repository: Path) -> bool:
    """Say whether this is the kit that makes projects: it has no gate and no ladder of its own."""
    has_markers = all((repository / marker).exists() for marker in KIT_MARKERS)
    return has_markers and not (repository / GATE_SCRIPT).is_file()


def read_if_there(path: Path) -> str:
    """Return a file's text, or nothing when there is no such file."""
    return path.read_text(encoding="utf-8", errors="replace") if path.is_file() else ""


def gate_items(repository: Path) -> list[Item]:
    """Run the gate: red groups are the agent's to fix; a machine not set up, as the gate says."""
    done = subprocess.run(  # noqa: S603  the project's own gate script, no shell
        [str(repository / GATE_SCRIPT)],
        cwd=repository,
        capture_output=True,
        text=True,
        check=False,
    )
    printed = done.stdout + done.stderr
    if done.returncode == 0:
        return []
    if done.returncode == GATE_NOT_SET_UP:
        reason_lines = [line for line in done.stderr.splitlines() if line.strip()]
        reason = reason_lines[-1] if reason_lines else "exit 3"
        return [
            Item(
                "blocked",
                f"the gate cannot run on this machine ({reason})",
                AGENT,
                "with `make bootstrap`; `make tools` installs, which on the owner's machine is "
                "the owner's to allow",
            )
        ]
    red = GATE_RED_PATTERN.search(printed)
    groups = red.group(1).strip() if red else f"exit {done.returncode}"
    return [
        Item("blocked", f"the gate is red: {groups}", AGENT, "by fixing what `make gate` prints")
    ]


def git_items(repository: Path) -> list[Item]:
    """Work not committed is the agent's; a commit on no remote branch waits on a push."""
    items: list[Item] = []
    changed = [
        line for line in git(repository, "status", "--porcelain").stdout.splitlines() if line
    ]
    if changed:
        items.append(
            Item("blocked", f"{len(changed)} file(s) not committed", AGENT, "by committing them")
        )
    upstream = git(repository, "rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}")
    if upstream.returncode == 0:
        upstream_name = upstream.stdout.strip()
        ahead = git(repository, "rev-list", "--count", f"{upstream_name}..HEAD").stdout.strip()
        if ahead.isdigit() and int(ahead) > 0:
            items.append(
                Item(
                    "blocked",
                    f"{ahead} commit(s) not pushed to {upstream_name}",
                    OWNER,
                    "with a push, or a yes to the agent's",
                )
            )
    elif git(repository, "remote").stdout.strip() and not is_on_a_remote_branch(repository):
        branch = git(repository, "branch", "--show-current").stdout.strip()
        unpushed = f"the branch {branch}" if branch else "a commit on no branch"
        items.append(
            Item(
                "blocked",
                f"{unpushed} has never been pushed",
                OWNER,
                "with a push, or a yes to the agent's",
            )
        )
    return items


def is_on_a_remote_branch(repository: Path) -> bool:
    """Say whether a remote branch holds HEAD's commit: pushed, though no upstream is set."""
    return bool(git(repository, "branch", "--remotes", "--contains", "HEAD").stdout.strip())


def is_committed(repository: Path, relative: str) -> bool:
    """Say whether git tracks the file as it is: committed, with no change since."""
    tracked = git(repository, "ls-files", "--error-unmatch", relative).returncode == 0
    clean = not git(repository, "status", "--porcelain", "--", relative).stdout.strip()
    return tracked and clean


def ladder_items(repository: Path) -> list[Item]:
    """The ladder: the next gate, and a document before it not committed."""
    conf = gate_hook.read_conf(repository / gate_hook.KIT_CONF)
    ladder = [(KICKOFF, PLAN), *gate_hook.artifacts_of(conf).items()]
    missing = [
        (skill, document) for skill, document in ladder if not (repository / document).is_file()
    ]
    if not missing:
        return []
    skill, document = missing[0]
    if skill == KICKOFF:
        # Without the workflow layer, kit.conf names no gate artifacts and there is no kickoff.
        has_the_ladder = gate_hook.ARTIFACTS_KEY in conf
        return [
            Item(
                "blocked",
                f"no {PLAN}",
                OWNER,
                "by calling `kickoff` with the brief, or `quick-kickoff` with about an hour"
                if has_the_ladder
                else "by writing the plan",
            )
        ]
    previous = ladder[ladder.index((skill, document)) - 1][1]
    if not is_committed(repository, previous):
        return [
            Item(
                "blocked",
                f"{previous} is not committed, and {skill} reads what is",
                AGENT,
                f"by committing {previous}",
            )
        ]
    return [Item("next", f"{skill}, which writes {document}, may start on its own")]


def approval_items(repository: Path) -> list[Item]:
    """Documents changed since the owner approved them: each waits for the owner again."""
    bundle_scripts = [repository / name for name in BUNDLE_SCRIPTS if (repository / name).is_file()]
    if not bundle_scripts or not (repository / DOCS).is_dir():
        return []
    done = subprocess.run(  # noqa: S603  the project's own bundle script, no shell
        [str(bundle_scripts[0]), "status", DOCS],
        cwd=repository,
        capture_output=True,
        text=True,
        check=False,
    )
    changed = [
        line.split()[0] for line in done.stdout.splitlines() if CHANGED_SINCE_APPROVAL in line
    ]
    return [
        Item(
            "waits",
            f"{path} changed since its approval",
            OWNER,
            f"by reading it and `make docs-approve DOC={path}`, or `make docs-reopen`",
        )
        for path in changed
    ]


def review_items(repository: Path) -> list[Item]:
    """Reviews with verdicts the agent has not carried into the documents: each waits on it."""
    bundle_scripts = [repository / name for name in BUNDLE_SCRIPTS if (repository / name).is_file()]
    if not bundle_scripts or not (repository / DOCS).is_dir():
        return []
    evals_arguments = ["--evals", EVALS] if (repository / EVALS / CASES).is_dir() else []
    done = subprocess.run(  # noqa: S603  the project's own bundle script, no shell
        [str(bundle_scripts[0]), "check", DOCS, *evals_arguments],
        cwd=repository,
        capture_output=True,
        text=True,
        check=False,
    )
    noted = [UNANSWERED_REVIEW_PATTERN.match(line) for line in done.stdout.splitlines()]
    return [
        Item(
            "waits",
            f"{found.group('path')} has {found.group('count')} verdict(s) without an answer",
            AGENT,
            "by running the `apply-review` skill",
        )
        for found in noted
        if found is not None
    ]


def requirements_lines(plan_text: str) -> list[str]:
    """Return the lines of the plan's Requirements section, up to the next heading as high."""
    lines = plan_text.splitlines()
    for index, line in enumerate(lines):
        opened = REQUIREMENTS_HEADING_PATTERN.match(line)
        if opened is None:
            continue
        level = len(opened.group("marks"))
        section: list[str] = []
        for later in lines[index + 1 :]:
            marks = HEADING_MARKS_PATTERN.match(later)
            if marks is not None and len(marks.group("marks")) <= level:
                break
            section.append(later)
        return section
    return []


def owner_to_do_names(repository: Path) -> list[str]:
    """The names of the rows of the plan's Requirements table whose status is `Owner to do`."""
    rows = [
        line
        for line in requirements_lines(read_if_there(repository / PLAN))
        if line.strip().startswith("|") and OWNER_TO_DO in line
    ]
    return [cells[1].strip() for cells in (row.split("|") for row in rows) if len(cells) > 1]


def requirement_items(repository: Path) -> list[Item]:
    """Rows of the plan's Requirements table whose status is `Owner to do`."""
    return [
        Item("waits", f"a requirement marked {OWNER_TO_DO}: {name}", OWNER, "as its row says")
        for name in owner_to_do_names(repository)
    ]


def heading_level(line: str) -> int:
    """Return a Markdown heading's level, its count of `#`, or 0 for a line that is no heading."""
    matched = HEADING_MARKS_PATTERN.match(line)
    return len(matched["marks"]) if matched is not None else 0


def phase_sections(plan_text: str) -> list[tuple[str, str]]:
    """Return each phase of a plan by its name, with its text down to the next heading as high.

    A phase is a heading of its own, `## Phase 1` or `### Phase 1` under `## Phases`; its text
    ends where a heading of the same level or higher starts.
    """
    lines = plan_text.splitlines()
    starts = [
        (index, matched["phase"], len(matched["marks"]))
        for index, line in enumerate(lines)
        for matched in [PHASE_HEADING_PATTERN.match(line)]
        if matched is not None
    ]
    return [
        (
            phase,
            "\n".join(
                following[
                    : next(
                        (
                            offset
                            for offset, text in enumerate(following)
                            if 0 < heading_level(text) <= level
                        ),
                        None,
                    )
                ]
            ),
        )
        for index, phase, level in starts
        for following in [lines[index + 1 :]]
    ]


def kill_date_items(repository: Path, today: datetime.date) -> list[Item]:
    """Phases of docs/PLAN.md past their kill date with no decision: scale, iterate or sunset."""
    return [
        Item(
            "waits",
            f"{phase} passed its kill date, {found['date']}, with no decision",
            OWNER,
            "by deciding to scale, iterate or sunset, written as the phase's **Decision:**",
        )
        for phase, section in phase_sections(read_if_there(repository / PLAN))
        for found in [KILL_DATE_PATTERN.search(section)]
        if found is not None
        and DECISION_PATTERN.search(section) is None
        and datetime.date.fromisoformat(found["date"]) < today
    ]


def open_leads(repository: Path) -> list[str]:
    """Return each item of the handoff's "Open, for the owner" by its bold lead, or its line."""
    lines = read_if_there(repository / HANDOFF).splitlines()
    if OPEN_HEADING not in lines:
        return []
    section = lines[lines.index(OPEN_HEADING) + 1 :]
    end = next(
        (index for index, line in enumerate(section) if line.startswith("## ")), len(section)
    )
    found = [OPEN_ITEM_PATTERN.match(line) for line in section[:end]]
    return [(match.group(1) or match.group(2)).strip() for match in found if match is not None]


def unseen_limit(repository: Path) -> int:
    """Return how many items of built work may wait on the owner to see them, from kit.conf."""
    for line in read_if_there(repository / KIT_CONF).splitlines():
        key, _, value = line.partition("=")
        if key.strip() == UNSEEN_LIMIT_KEY and value.strip().isdigit():
            return int(value.strip())
    return DEFAULT_UNSEEN_LIMIT


def to_see_leads(repository: Path) -> list[str]:
    """Return the open items that wait on the owner to see built work."""
    return [lead for lead in open_leads(repository) if lead.startswith(TO_SEE_LEAD)]


def unseen_over_the_limit(repository: Path) -> tuple[int, int] | None:
    """Return how many items wait to be seen and the limit, when they are more than it."""
    count = len(to_see_leads(repository))
    limit = unseen_limit(repository)
    return (count, limit) if count > limit else None


def handoff_items(repository: Path) -> list[Item]:
    """The handoff's "Open, for the owner", and the built work to see when it passes the limit."""
    items = [
        Item("waits", f"open for the owner in {HANDOFF}: {lead}") for lead in open_leads(repository)
    ]
    over = unseen_over_the_limit(repository)
    if over is not None:
        count, limit = over
        items.append(
            Item(
                "waits",
                f"{count} open item(s) in {HANDOFF} wait on the owner to see built work, over the"
                f" limit of {limit} (`{UNSEEN_LIMIT_KEY}` in {KIT_CONF})",
                "the owner",
                "by seeing them before a new feature starts",
            )
        )
    return items


def release_items(repository: Path) -> list[Item]:
    """In the kit, a release in the log on main not yet tagged, as scripts/release_state.py says."""
    script = repository / RELEASE_STATE_SCRIPT
    if not script.is_file():
        return []
    done = subprocess.run(  # noqa: S603  the kit's own script, no shell
        [sys.executable, "-B", str(script), "--json"],
        cwd=repository,
        capture_output=True,
        text=True,
        check=False,
    )
    if done.returncode == EXIT_COULD_NOT_RUN:
        first_line = done.stderr.strip().splitlines()[:1]
        return [
            Item(
                "waits",
                f"{RELEASE_STATE_SCRIPT} could not run: {' '.join(first_line)}",
                AGENT,
                "read its message",
            )
        ]
    state: object = json.loads(done.stdout)
    found = state.get("waits", []) if isinstance(state, dict) else []
    return [
        Item("waits", str(wait["what"]), OWNER, str(wait["how"]))
        for wait in found
        if isinstance(wait, dict)
    ]


def ahead_items(repository: Path, plan: Path | None) -> list[Item]:
    """Each `**You act:**` line of the plan: where it will need the owner."""
    plan_path = plan if plan is not None else repository / PLAN
    shown = str(plan) if plan is not None else PLAN
    return [
        Item("ahead", f"{shown}:{number}: {found.group(1)}")
        for number, line in enumerate(read_if_there(plan_path).splitlines(), start=1)
        for found in [YOU_ACT_PATTERN.search(line)]
        if found is not None
    ]


def ahead_by_kind(ahead: list[Item]) -> dict[str, list[Item]]:
    """Group the points ahead by the first vocabulary kind each names, `other` last."""
    grouped: dict[str, list[Item]] = {}
    for kind in [*KIND_WORDS, OTHER_KIND]:
        of_the_kind = [item for item in ahead if first_kind_in(item.what) == kind]
        if of_the_kind:
            grouped[kind] = of_the_kind
    return grouped


def main() -> int:
    """Print what blocks the work now and what lies ahead, and say whether it ran."""
    parser = argparse.ArgumentParser(description="What blocks this project now, and ahead.")
    parser.add_argument("--no-gate", action="store_true", help="skip the gate, which takes seconds")
    parser.add_argument(
        "--plan", type=Path, help="the plan to read ahead in (default: docs/PLAN.md)"
    )
    arguments = parser.parse_args()
    try:
        repository = repository_root(Path.cwd())
        kit = is_kit(repository)
        gate = [] if kit or arguments.no_gate else gate_items(repository)
        ladder = [] if kit else ladder_items(repository)
        now = [
            *gate,
            *git_items(repository),
            *ladder,
            *approval_items(repository),
            *review_items(repository),
            *requirement_items(repository),
            *kill_date_items(repository, datetime.datetime.now(tz=datetime.UTC).date()),
            *handoff_items(repository),
            *(release_items(repository) if kit else []),
        ]
        ahead = ahead_items(repository, arguments.plan)
    except CannotRunError as error:
        sys.stderr.write(f"blockers: {error}\n")
        return EXIT_COULD_NOT_RUN
    if kit:
        sys.stdout.write("blockers: the kit: no gate and no gate ladder here\n")
    sys.stdout.write("blockers: now\n")
    sys.stdout.write("".join(f"{item.line()}\n" for item in now))
    sys.stdout.write("blockers: ahead, by kind\n")
    for kind, of_the_kind in ahead_by_kind(ahead).items():
        sys.stdout.write(f"blockers: {kind}: {len(of_the_kind)}\n")
        sys.stdout.write("".join(f"{item.line()}\n" for item in of_the_kind))
    counts = {
        kind: sum(1 for item in [*now, *ahead] if item.kind == kind)
        for kind in ("blocked", "waits", "ahead")
    }
    sys.stdout.write(
        f"blockers: {counts['blocked']} blocked, {counts['waits']} waiting on the owner,"
        f" {counts['ahead']} marked ahead\n"
    )
    return EXIT_RAN


if __name__ == "__main__":
    sys.exit(main())
