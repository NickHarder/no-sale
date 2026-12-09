#!/usr/bin/env python3
"""Turn a layer of the kit's tooling off, after saying what it removes; or turn it back on.

    scripts/kit_clean.py [--layer <layer>[,<layer>]] [--confirm]
                                        (make kit-clean [LAYER=…] [CONFIRM=1])
    scripts/kit_clean.py --restore <layer>[,<layer>]     (make kit-restore LAYER=…)
    scripts/kit_clean.py --docs [--confirm]              (make kit-clean DOCS=1 [CONFIRM=1])
    scripts/kit_clean.py --restore-docs                  (make kit-restore DOCS=1)

A layer is a Copier answer, as every opt-in of the kit is, so a layer that is off leaves no trace,
and a project that turned one off still takes the kit's updates with `make kit-update`. Each layer
is listed in LAYERS, with what it holds.

Without `--confirm` it changes nothing. It renders the kit twice, at the version and with the
answers `.copier-answers.yml` records, once as it is and once with the layer off, and sorts the
difference against the files git tracks here:

    remove    a file only the layer brings, as the kit wrote it: `make kit-restore` brings it back
    keep      a file only the layer brings that the project edited: it stays, as the project's own
    rewrite   a file the kit writes either way, with other text when the layer is off; an update
              merges it with the project's edits
    by hand   a file of the project's own from its first commit (the README, the handoff, the log),
              whose kit text changes with the layer: no update touches it, so the owner edits it

Without `--layer`, it names each layer that is on and the count of files turning it off would
remove.

With `--confirm`, on a tree with nothing to commit: from the default branch it first switches to a
new branch, `chore/kit-clean-<date>`; it tags the commit it starts from `kit-clean-before-<date>`,
so that anything the cleanup removed is one `git show` away; it runs `copier update` at the version
the project has, with the layer off; it puts back each file the project edited that the update
deleted; it writes the bundle's index files again; and it commits. Merge conflicts stop it before
the commit, on the branch, with the tag. `--restore` runs the same update with the layer on, keeps
the project's text of each file the cleanup kept, writes the indexes, and commits.

With `--docs` (make kit-clean DOCS=1) it sorts the documents under docs/ instead, into keep,
archive and ask (scripts/kit_documents.py says by what), and changes nothing; with `--confirm` too,
it archives the second group on a branch, after a tag, with a line for each in docs/ARCHIVE.md.
`--restore-docs` (make kit-restore DOCS=1) brings back every document that list names.

Exit 0 when it ran. Exit 1 when it refused: an unknown layer, one already off or on, changes not
committed, or a conflict. Exit 2 outside a project made from the kit. Exit 3 when copier is not
installed. Exit 4 when the kit could not be rendered or updated.
"""

from __future__ import annotations

import argparse
import datetime
import re
import shutil
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Final

import kit_documents
import kit_files

EXIT_RAN: Final = 0
EXIT_REFUSED: Final = 1
EXIT_NOT_A_PROJECT: Final = 2
EXIT_NO_COPIER: Final = 3
EXIT_RENDER_FAILED: Final = 4

# Each layer of the kit a project can turn off, with what it holds, from the top of the chain
# down; LAYER_NEEDS says which layers each one needs.
LAYERS: Final = {
    "ui_wireframes": "the wireframe gate: the sketch-wireframes skill, which draws each screen in"
    " text between the personas and the architecture",
    "interviews": "the interview-guide skill, docs/interviews/ as the evidence the personas cite,"
    " and the gate's note on users that cite no interview",
    "workflow_skills": "the gate skills (kickoff, the audit, personas, architecture, metrics),"
    " the ladder they climb in PLAN.md's Gates section, and the security scan behind"
    " audit-security",
    "session_helpers": "make status, blockers, look-ahead and handoff-facts, the status line, the"
    " skills that drive them, and the weekly link and kit-drift checks",
    "review_dashboard": "make review, the page where the owner judges each item and saves a review,"
    " its server, and the apply-review skill",
    "docs_bundle": "scripts/okf_bundle.py and its checks on docs/, approvals, the trace, attested"
    " numbers, and the write-okf-concept skill",
}
# What each layer needs on directly; a layer needs what those need too.
LAYER_NEEDS: Final = {
    "ui_wireframes": ("workflow_skills",),
    "interviews": ("workflow_skills",),
    "workflow_skills": ("session_helpers",),
    "session_helpers": ("docs_bundle",),
    "review_dashboard": ("docs_bundle",),
    "docs_bundle": (),
}
# The eval layer is no layer of the kit's tooling, but it needs the bundle: the bundle check reads
# what each case guards and the metric it feeds.
EVALS_ANSWER: Final = "enable_evals"
EVALS_NEED: Final = "docs_bundle"
# The files that are the project's own from its first commit: copier.yml's _skip_if_exists.
PROJECTS_OWN_FILES: Final = ("README.md", "HANDOFF.md", "docs/log.md", "scripts/checks.conf")
DEFAULT_BRANCHES: Final = ("main", "master")
CLEAN_BRANCH_PREFIX: Final = "chore/kit-clean-"
RESTORE_BRANCH_PREFIX: Final = "chore/kit-restore-"
TAG_PREFIX: Final = "kit-clean-before-"
CONFLICT_MARKER: Final = "<<<<<<< "
REJECT_SUFFIX: Final = ".rej"
BYTECODE_FOLDER: Final = "__pycache__"
BUNDLE_SCRIPT: Final = "scripts/okf_bundle.py"
MAKE_PROGRAM: Final = "make"
DOCS_INDEX_TARGET: Final = "docs-index"
COPIER_ERROR_LINES: Final = 5
PREFIX: Final = "kit-clean: "


class RefusedError(Exception):
    """The cleanup will not go on; the message says why and what to do."""


@dataclass(frozen=True)
class LayerFiles:
    """What turning one layer off would do to the project's tracked files."""

    layer: str
    remove: list[str]
    keep: list[str]
    rewrite: list[str]
    by_hand: list[str]

    def report(self) -> str:
        """Return the listing `make kit-clean LAYER=<layer>` prints."""
        groups = (
            (
                f"remove, as the kit wrote them (make kit-restore LAYER={self.layer} brings them"
                " back):",
                self.remove,
            ),
            ("keep, since the project edited them (they become the project's own):", self.keep),
            ("rewrite, as the kit writes them with the layer off:", self.rewrite),
            (
                "by hand: the project's own files, which name the layer and no update touches:",
                self.by_hand,
            ),
        )
        lines = [f"{PREFIX}turning {self.layer} off: {LAYERS[self.layer]}"]
        for heading, paths in groups:
            lines.append(f"  {heading}")
            lines.extend(f"    {path}" for path in paths or ["(none)"])
        lines.append(
            f"{PREFIX}nothing changed; make kit-clean LAYER={self.layer} CONFIRM=1 turns it off,"
            f" on a branch, after tagging the commit {TAG_PREFIX}<date>"
        )
        return "\n".join(lines) + "\n"


def git(repository: Path, *arguments: str) -> subprocess.CompletedProcess[str]:
    """Run git in the repository and return what it did; never raises on a refusal."""
    return kit_files.git(repository, *arguments)


def recorded_answer(repository: Path, name: str) -> bool | None:
    """Return a yes-or-no answer `.copier-answers.yml` records, or None when it records none."""
    answers_text = (repository / kit_files.ANSWERS_FILE).read_text(encoding="utf-8")
    found = re.search(rf"^{name}:\s*(\S+)\s*$", answers_text, re.MULTILINE)
    if found is None:
        return None
    return found.group(1).lower() not in {"false", "no", "0"}


def all_needs(layer: str) -> frozenset[str]:
    """Return every layer the layer needs, directly or through another."""
    needed: set[str] = set()
    pending = list(LAYER_NEEDS[layer])
    while pending:
        found = pending.pop()
        if found not in needed:
            needed.add(found)
            pending.extend(LAYER_NEEDS[found])
    return frozenset(needed)


def chain_problem(recorded: dict[str, bool], evals_on: bool, wanted: dict[str, bool]) -> str:
    """Return why turning these layers off or on breaks the chain, or "" when it holds.

    A layer needs what LAYER_NEEDS gives it, and what those need; the eval layer needs the bundle.
    """
    after = {**recorded, **wanted}
    names = list(LAYERS)
    needs_by_layer = {
        layer: [
            needed
            for needed in names
            if needed in all_needs(layer) and after[layer] and not after[needed]
        ]
        for layer in names
    }
    dependents = [layer for layer, needed in needs_by_layer.items() if needed]
    if dependents:
        needed_layers = {later for layer in dependents for later in needs_by_layer[layer]}
        needed_text = ", ".join(sorted(needed_layers, key=names.index))
        unnamed = [layer for layer in dependents if layer not in wanted]
        if unnamed:
            verb, pronoun = ("needs", "it") if len(unnamed) == 1 else ("need", "them")
            unnamed_text = ", ".join(unnamed)
            return (
                f"{unnamed_text} {verb} {needed_text}: name {unnamed_text} too, to turn {pronoun}"
                f" off as well, or keep {needed_text} on"
            )
        verb = "needs" if len(dependents) == 1 else "need"
        return f"{', '.join(dependents)} {verb} {needed_text}: name {needed_text} too"
    if evals_on and not after[EVALS_NEED]:
        return (
            f"the eval layer needs {EVALS_NEED}; it is not a layer kit-clean turns off: keep"
            f" {EVALS_NEED} on"
        )
    return ""


def recorded_layers(repository: Path) -> dict[str, bool]:
    """Return each layer's answer in `.copier-answers.yml`; a layer it does not name is on.

    A project made before a layer existed has every file of it, as the default does.
    """
    answers_text = (repository / kit_files.ANSWERS_FILE).read_text(encoding="utf-8")
    layers: dict[str, bool] = {}
    for layer in LAYERS:
        found = re.search(rf"^{layer}:\s*(\S+)\s*$", answers_text, re.MULTILINE)
        layers[layer] = found is None or found.group(1).lower() not in {"false", "no", "0"}
    return layers


def named_layers(given: str) -> list[str]:
    """Return the layers a comma-separated argument names.

    Raises:
        RefusedError: A name that is no layer.
    """
    names = [name.strip() for name in given.split(",") if name.strip()]
    unknown = [name for name in names if name not in LAYERS]
    if unknown or not names:
        listed = ", ".join(LAYERS)
        message = f"no layer {', '.join(unknown) or '(none named)'}; the layers are: {listed}"
        raise RefusedError(message)
    return names


def rendered(
    copier_executable: str, repository: Path, folder: Path, answers: dict[str, str]
) -> None:
    """Render the kit into the folder, with the recorded answers and these changed.

    Raises:
        RenderError: Copier could not render it.
    """
    done = kit_files.render_kit(copier_executable, repository, folder, answers)
    if done.returncode != 0:
        copier_lines = (done.stdout + done.stderr).strip().splitlines()
        raise RenderError("\n".join(copier_lines[-COPIER_ERROR_LINES:]))


class RenderError(Exception):
    """Copier could not render or update the kit; the message holds its last lines."""


def files_of(folder: Path) -> dict[str, bytes]:
    """Return every file of a render, by its path from the root, with its bytes."""
    return {path: (folder / path).read_bytes() for path in kit_files.rendered_files(folder)}


def layer_files(copier_executable: str, repository: Path, layer: str) -> LayerFiles:
    """Sort what turning the layer off would do, from two renders of the kit."""
    tracked = set(kit_files.tracked_files(repository))
    with tempfile.TemporaryDirectory(prefix="kit-clean-") as temporary_folder:
        with_layer_folder = Path(temporary_folder) / "on"
        without_layer_folder = Path(temporary_folder) / "off"
        with_layer_folder.mkdir()
        without_layer_folder.mkdir()
        rendered(copier_executable, repository, with_layer_folder, {})
        rendered(copier_executable, repository, without_layer_folder, {layer: "false"})
        with_layer = files_of(with_layer_folder)
        without_layer = files_of(without_layer_folder)
    only_the_layers = sorted(
        path for path in with_layer if path not in without_layer and path in tracked
    )
    remove = [
        path for path in only_the_layers if (repository / path).read_bytes() == with_layer[path]
    ]
    keep = [path for path in only_the_layers if path not in set(remove)]
    changing = sorted(
        path
        for path in with_layer
        if path in without_layer and path in tracked and with_layer[path] != without_layer[path]
    )
    by_hand = [path for path in changing if path in PROJECTS_OWN_FILES]
    rewrite = [path for path in changing if path not in PROJECTS_OWN_FILES]
    return LayerFiles(layer=layer, remove=remove, keep=keep, rewrite=rewrite, by_hand=by_hand)


def nothing_to_commit(repository: Path) -> None:
    """Refuse a tree with changes: the cleanup is one commit of its own.

    Raises:
        RefusedError: The tree has changes.
    """
    if git(repository, "status", "--porcelain").stdout.strip():
        message = (
            "the tree has changes; commit or stash them first,"
            " so the cleanup is a commit of its own"
        )
        raise RefusedError(message)


def free_name(taken: set[str], name: str) -> str:
    """Return the name, or the name with -2, -3 and so on when it is taken."""
    if name not in taken:
        return name
    number = 2
    while f"{name}-{number}" in taken:
        number += 1
    return f"{name}-{number}"


def onto_a_branch(repository: Path, prefix: str, today: str) -> str:
    """Switch to a new branch when on the default one, and return the branch the work goes on."""
    branch = git(repository, "branch", "--show-current").stdout.strip()
    if branch not in DEFAULT_BRANCHES:
        return branch
    branches = set(git(repository, "branch", "--format=%(refname:short)").stdout.split())
    new_branch = free_name(branches, f"{prefix}{today}")
    git(repository, "switch", "--quiet", "--create", new_branch)
    return new_branch


def updated(copier_executable: str, repository: Path, answers: dict[str, str]) -> None:
    """Run `copier update` at the version the project has, with these answers changed.

    Raises:
        RenderError: Copier could not update the project.
    """
    data_arguments = [f"--data={name}={value}" for name, value in sorted(answers.items())]
    done = subprocess.run(  # noqa: S603  fixed arguments, no shell, the executable is resolved
        [
            copier_executable,
            "update",
            "--defaults",
            "--quiet",
            "--skip-tasks",
            "--conflict=inline",
            "--vcs-ref=:current:",
            *data_arguments,
            str(repository),
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    if done.returncode != 0:
        copier_lines = (done.stdout + done.stderr).strip().splitlines()
        raise RenderError("\n".join(copier_lines[-COPIER_ERROR_LINES:]))


def conflicted_files(repository: Path) -> list[str]:
    """Return each changed file that holds a merge conflict, or a rejected hunk beside it."""
    changed = [
        line[3:]
        for line in git(
            repository, "status", "--porcelain", "--untracked-files=all"
        ).stdout.splitlines()
        if line[3:]
    ]
    return sorted(
        path
        for path in changed
        if path.endswith(REJECT_SUFFIX)
        or (
            (repository / path).is_file()
            and CONFLICT_MARKER in (repository / path).read_text(encoding="utf-8", errors="replace")
        )
    )


def tidy_folders_left(repository: Path, removed: list[str]) -> None:
    """Delete each folder the removed files leave empty, or holding only Python's bytecode.

    Python writes `__pycache__` beside a script it ran, and git ignores it, so a layer's folder of
    scripts (`scripts/okf/`) stays behind its files. Nothing else is deleted: a file of the
    project's own, tracked or not, keeps its folder.
    """
    deepest_first = sorted(
        {(repository / path).parent for path in removed},
        key=lambda folder: len(folder.parts),
        reverse=True,
    )
    for removed_from in deepest_first:
        upward = [removed_from, *removed_from.parents]
        for folder in upward[: upward.index(repository)] if repository in upward else []:
            if not folder.is_dir():
                continue
            entries = list(folder.iterdir())
            if any(entry.name != BYTECODE_FOLDER for entry in entries):
                break
            for entry in entries:
                shutil.rmtree(entry)
            folder.rmdir()


def committed(repository: Path, message: str) -> None:
    """Write the bundle's index files again, then commit every change of the tree with the message.

    A layer can bring documents of its own under `docs/`, so the indexes that list them change
    with it; `make docs-index` writes them, as after any change under `docs/`.
    """
    if (repository / BUNDLE_SCRIPT).is_file():
        subprocess.run(  # noqa: S603  a fixed command of the project, in the project
            [MAKE_PROGRAM, "--no-print-directory", "--quiet", DOCS_INDEX_TARGET],
            cwd=repository,
            capture_output=True,
            check=False,
        )
    git(repository, "add", "--all")
    git(repository, "commit", "--quiet", "--message", message)


def clean(copier_executable: str, repository: Path, layers: list[str], today: str) -> str:
    """Turn the layers off on a branch, after a tag, and commit; return what was done.

    Raises:
        RefusedError: A layer already off, changes not committed, or a conflict.
        RenderError: Copier could not render or update the kit.
    """
    recorded = recorded_layers(repository)
    already_off = [layer for layer in layers if not recorded[layer]]
    if already_off:
        message = (
            f"{', '.join(already_off)} is already off; make kit-restore LAYER=… turns a layer on"
        )
        raise RefusedError(message)
    evals_on = recorded_answer(repository, EVALS_ANSWER) is True
    problem = chain_problem(recorded, evals_on, dict.fromkeys(layers, False))
    if problem:
        raise RefusedError(problem)
    nothing_to_commit(repository)
    sorted_files = [layer_files(copier_executable, repository, layer) for layer in layers]
    kept = sorted({path for files in sorted_files for path in files.keep})
    tags = set(git(repository, "tag", "--list").stdout.split())
    tag = free_name(tags, f"{TAG_PREFIX}{today}")
    branch = onto_a_branch(repository, CLEAN_BRANCH_PREFIX, today)
    git(repository, "tag", tag)
    updated(copier_executable, repository, dict.fromkeys(layers, "false"))
    for path in kept:
        if not (repository / path).exists():
            git(repository, "checkout", tag, "--", path)
    removed = [path for files in sorted_files for path in files.remove]
    tidy_folders_left(repository, removed)
    conflicts = conflicted_files(repository)
    if conflicts:
        message = (
            f"the update left conflicts in {', '.join(conflicts)}; resolve them on {branch} and"
            f" commit, or `git reset --hard {tag}` to give it up"
        )
        raise RefusedError(message)
    removed_count = sum(len(files.remove) for files in sorted_files)
    by_hand = sorted({path for files in sorted_files for path in files.by_hand})
    committed(
        repository,
        f"chore: kit-clean turns {', '.join(layers)} off\n\n"
        f"Removed {removed_count} file(s) the kit wrote; kept {len(kept)} the project edited."
        f" Before: {tag}.",
    )
    lines = [
        f"{PREFIX}{', '.join(layers)} off, committed on {branch};"
        f" {removed_count} file(s) removed, {len(kept)} kept as the project's own",
        f"{PREFIX}what was there before is tagged {tag}: git show {tag}:<path>",
        f"{PREFIX}back on: make kit-restore LAYER={','.join(layers)}",
    ]
    if by_hand:
        lines.append(f"{PREFIX}by hand: {', '.join(by_hand)} still name the layer")
    return "\n".join(lines) + "\n"


def kept_by_the_cleanup(copier_executable: str, repository: Path, layers: list[str]) -> set[str]:
    """Return the files only these layers bring that the project still has: the cleanup kept them.

    Raises:
        RenderError: Copier could not render the kit.
    """
    tracked = set(kit_files.tracked_files(repository))
    with tempfile.TemporaryDirectory(prefix="kit-restore-") as temporary_folder:
        without_folder = Path(temporary_folder) / "off"
        with_folder = Path(temporary_folder) / "on"
        without_folder.mkdir()
        with_folder.mkdir()
        rendered(copier_executable, repository, without_folder, {})
        rendered(copier_executable, repository, with_folder, dict.fromkeys(layers, "true"))
        only_the_layers = set(kit_files.rendered_files(with_folder)) - set(
            kit_files.rendered_files(without_folder)
        )
    return only_the_layers & tracked


def restore(copier_executable: str, repository: Path, layers: list[str], today: str) -> str:
    """Turn the layers back on, on a branch, and commit; return what was done.

    Raises:
        RefusedError: A layer already on, changes not committed, or a conflict.
        RenderError: Copier could not update the kit.
    """
    recorded = recorded_layers(repository)
    already_on = [layer for layer in layers if recorded[layer]]
    if already_on:
        message = f"{', '.join(already_on)} is already on"
        raise RefusedError(message)
    problem = chain_problem(recorded, False, dict.fromkeys(layers, True))
    if problem:
        raise RefusedError(problem)
    nothing_to_commit(repository)
    projects_own = kept_by_the_cleanup(copier_executable, repository, layers)
    branch = onto_a_branch(repository, RESTORE_BRANCH_PREFIX, today)
    updated(copier_executable, repository, dict.fromkeys(layers, "true"))
    # A file the cleanup kept, because the project had edited it, is the project's own: the
    # project's text wins over the kit's, and the update's conflict in it is undone.
    for path in conflicted_files(repository):
        if path in projects_own:
            git(repository, "checkout", "HEAD", "--", path)
        elif path.endswith(REJECT_SUFFIX) and path.removesuffix(REJECT_SUFFIX) in projects_own:
            (repository / path).unlink()
            git(repository, "checkout", "HEAD", "--", path.removesuffix(REJECT_SUFFIX))
    conflicts = conflicted_files(repository)
    if conflicts:
        message = (
            f"the update left conflicts in {', '.join(conflicts)}; resolve them on {branch} and"
            " commit"
        )
        raise RefusedError(message)
    committed(repository, f"chore: kit-restore turns {', '.join(layers)} back on")
    return f"{PREFIX}{', '.join(layers)} on again, committed on {branch}\n"


def clean_documents(repository: Path, today: str) -> str:
    """Archive the documents the sorting puts in the archive, on a branch after a tag; commit.

    Raises:
        RefusedError: Changes not committed, or nothing to archive.
    """
    nothing_to_commit(repository)
    documents = kit_documents.sorted_documents(repository, kit_files.tracked_files(repository))
    archived = [document for document in documents if document.bucket == kit_documents.ARCHIVE]
    if not archived:
        message = "no document is in the archive group; make kit-clean DOCS=1 lists why"
        raise RefusedError(message)
    tags = set(git(repository, "tag", "--list").stdout.split())
    tag = free_name(tags, f"{TAG_PREFIX}{today}")
    branch = onto_a_branch(repository, CLEAN_BRANCH_PREFIX, today)
    git(repository, "tag", tag)
    for document in archived:
        git(repository, "rm", "--quiet", "--", document.path)
    archive_list = repository / kit_documents.ARCHIVE_LIST
    existing = archive_list.read_text(encoding="utf-8") if archive_list.is_file() else ""
    archive_list.write_text(
        kit_documents.archive_list_text(existing, archived, tag, kit_documents.now_text()),
        encoding="utf-8",
    )
    committed(
        repository,
        f"chore: kit-clean archives {len(archived)} document(s)\n\nEach is listed in"
        f" {kit_documents.ARCHIVE_LIST}. Before: {tag}.",
    )
    return (
        f"{PREFIX}{len(archived)} document(s) archived, committed on {branch}; each is listed in"
        f" {kit_documents.ARCHIVE_LIST} with the tag {tag}\n"
        f"{PREFIX}back: make kit-restore DOCS=1\n"
    )


def restore_documents(repository: Path, today: str) -> str:
    """Bring back every document docs/ARCHIVE.md lists, from the tag that holds it; commit.

    Raises:
        RefusedError: Changes not committed, or no archive to read.
    """
    archive_list = repository / kit_documents.ARCHIVE_LIST
    if not archive_list.is_file():
        message = f"no {kit_documents.ARCHIVE_LIST}: nothing was archived"
        raise RefusedError(message)
    nothing_to_commit(repository)
    entries = kit_documents.archived_entries(archive_list.read_text(encoding="utf-8"))
    branch = onto_a_branch(repository, RESTORE_BRANCH_PREFIX, today)
    for path, tag in entries:
        git(repository, "checkout", tag, "--", path)
    git(repository, "rm", "--quiet", "--", kit_documents.ARCHIVE_LIST)
    committed(repository, f"chore: kit-restore brings back {len(entries)} archived document(s)")
    return f"{PREFIX}{len(entries)} document(s) back, committed on {branch}\n"


def summary(copier_executable: str, repository: Path) -> str:
    """Return each layer that is on, with what it would remove, and how to see the whole list."""
    recorded = recorded_layers(repository)
    on_layers = [layer for layer in LAYERS if recorded[layer]]
    off_layers = [layer for layer in LAYERS if not recorded[layer]]
    lines: list[str] = []
    for layer in on_layers:
        files = layer_files(copier_executable, repository, layer)
        lines.append(
            f"{PREFIX}{layer} is on: {LAYERS[layer]}; off would remove"
            f" {len(files.remove)} file(s), keep {len(files.keep)} the project edited"
        )
    lines.extend(
        f"{PREFIX}{layer} is off; make kit-restore LAYER={layer} turns it on"
        for layer in off_layers
    )
    lines.append(f"{PREFIX}make kit-clean LAYER=<layer> lists the files; nothing changed")
    return "\n".join(lines) + "\n"


def documents_main(arguments: argparse.Namespace, repository: Path, today: str) -> int:
    """List, archive or bring back the documents: no copier needed, since no layer changes."""
    try:
        if arguments.restore_docs:
            report_text = restore_documents(repository, today)
        elif arguments.confirm:
            report_text = clean_documents(repository, today)
        else:
            tracked = kit_files.tracked_files(repository)
            report_text = kit_documents.report(
                kit_documents.sorted_documents(repository, tracked), PREFIX
            )
    except RefusedError as error:
        sys.stderr.write(f"{PREFIX}{error}\n")
        return EXIT_REFUSED
    sys.stdout.write(report_text)
    return EXIT_RAN


def main() -> int:
    """List a layer, or turn layers off or on; or sort, archive or bring back the documents."""
    parser = argparse.ArgumentParser(
        description="Turn a layer of the kit's tooling off, or back on."
    )
    parser.add_argument(
        "--layer", help="the layer or layers, separated by commas, to list or turn off"
    )
    parser.add_argument("--confirm", action="store_true", help="turn the layers off, after the tag")
    parser.add_argument("--restore", metavar="LAYER", help="the layer or layers to turn back on")
    parser.add_argument(
        "--docs", action="store_true", help="sort the documents under docs/ instead of a layer"
    )
    parser.add_argument(
        "--restore-docs", action="store_true", help="bring back what docs/ARCHIVE.md lists"
    )
    arguments = parser.parse_args()
    today = datetime.datetime.now(tz=datetime.UTC).date().isoformat()
    try:
        repository = kit_files.repository_root(Path.cwd())
        kit_files.recorded_answers(repository)
    except kit_files.NotAProjectError as error:
        sys.stderr.write(f"{PREFIX}{error}\n")
        return EXIT_NOT_A_PROJECT
    if arguments.docs or arguments.restore_docs:
        return documents_main(arguments, repository, today)
    copier_executable = shutil.which("copier")
    if copier_executable is None:
        sys.stderr.write(
            f"{PREFIX}copier is not installed. Install it with:  uv tool install copier\n"
        )
        return EXIT_NO_COPIER
    try:
        if arguments.restore:
            report = restore(copier_executable, repository, named_layers(arguments.restore), today)
        elif arguments.layer and arguments.confirm:
            report = clean(copier_executable, repository, named_layers(arguments.layer), today)
        elif arguments.confirm:
            message = "CONFIRM=1 needs the layer: make kit-clean LAYER=<layer> CONFIRM=1"
            raise RefusedError(message)
        elif arguments.layer:
            report = "".join(
                layer_files(copier_executable, repository, layer).report()
                for layer in named_layers(arguments.layer)
            )
        else:
            report = summary(copier_executable, repository)
    except RefusedError as error:
        sys.stderr.write(f"{PREFIX}{error}\n")
        return EXIT_REFUSED
    except RenderError as error:
        sys.stderr.write(f"{error}\n{PREFIX}copier could not render or update the kit\n")
        return EXIT_RENDER_FAILED
    sys.stdout.write(report)
    return EXIT_RAN


if __name__ == "__main__":
    sys.exit(main())
