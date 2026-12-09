"""Which documents under docs/ a cleanup keeps, archives or asks about; and the archive's list.

`scripts/kit_clean.py --docs` (make kit-clean DOCS=1) uses this. The sorting is mechanical, from
what each document says about itself in its frontmatter and its links, so that the owner decides
from a list and not file by file:

    keep      a product document, a metric, a rule, an interview, a guide, a reference; a decision
              record that names a file of code that is there; a review with a verdict not answered;
              any document another kept one links to, so that no link breaks
    archive   a plan marked `status: deprecated`; a decision record every file of which is gone; a
              review whose every verdict has its answer
    ask       a decision record that names no file of code; a plan not marked deprecated

Archived means taken out of the tree on a branch, after the commit before is tagged, with one line
for each in docs/ARCHIVE.md: the path, the reason, and the tag that holds it. Restoring reads that
list back. Standard library only, and no YAML parser: the frontmatter the kit and its skills write
is read line by line.
"""

from __future__ import annotations

import datetime
import re
from dataclasses import dataclass
from pathlib import Path, PurePosixPath
from typing import Final

DOCS_FOLDER: Final = "docs"
ARCHIVE_LIST: Final = "docs/ARCHIVE.md"
# Files of the bundle itself, never sorted: the indexes, the history, the archive's own list.
NEVER_SORTED: Final = frozenset({"index.md", "log.md"})
KEEP: Final = "keep"
ARCHIVE: Final = "archive"
ASK: Final = "ask"
BUCKETS: Final = (KEEP, ARCHIVE, ASK)
DEPRECATED: Final = "deprecated"
PLANS_FOLDER: Final = "docs/plans/"
DECISIONS_FOLDER: Final = "docs/decisions/"
REVIEWS_FOLDER: Final = "docs/reviews/"
FIELD_PATTERN: Final = re.compile(r"^(?P<key>[A-Za-z_]+):\s*(?P<value>.*)$")
RESOURCE_PATTERN: Final = re.compile(r"^\s*-?\s*resource:\s*(?P<resource>\S+)\s*$")
# A verdict or an answer, as the dashboard and apply-review write them: one flow mapping a line.
CONCEPT_ITEM_PATTERN: Final = re.compile(
    r'concept:\s*"?(?P<concept>[^",}]*)"?\s*,\s*item:\s*"?(?P<item>[^",}]*)"?'
)
MARKDOWN_LINK_PATTERN: Final = re.compile(r"\]\((?P<target>[^)\s#]+)(?:#[^)]*)?\)")
EXTERNAL_PREFIXES: Final = ("http://", "https://", "mailto:")
BUNDLE_ROOT_PREFIX: Final = "/"
ARCHIVE_LINE_PATTERN: Final = re.compile(r"^- `(?P<path>[^`]+)`: .* \(`(?P<tag>[^`]+)`\)$")
ARCHIVE_WRITER: Final = "process:kit-clean"


@dataclass(frozen=True)
class SortedDocument:
    """One document, the bucket it is in, and why."""

    path: str
    bucket: str
    reason: str


def frontmatter_lines(text: str) -> list[str]:
    """Return the lines between a document's opening `---` and the next; none without them."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return []
    closing = next(
        (index for index, line in enumerate(lines[1:], 1) if line.strip() == "---"), None
    )
    return lines[1:closing] if closing is not None else []


def field_value(front: list[str], key: str) -> str:
    """Return a top-level field's value as written, or nothing."""
    for line in front:
        matched = FIELD_PATTERN.match(line)
        if matched is not None and matched.group("key") == key:
            return matched.group("value").strip().strip("\"'")
    return ""


def block_lines(front: list[str], key: str) -> list[str]:
    """Return the indented lines under a top-level field, as `verdicts:` holds its list."""
    found: list[str] = []
    inside = False
    for line in front:
        if FIELD_PATTERN.match(line) is not None and not line.startswith(" "):
            inside = line.startswith(f"{key}:")
            continue
        if inside:
            found.append(line)
    return found


def code_sources(front: list[str], document_path: str, repository: Path) -> list[Path]:
    """Return the files of code a document names in `sources`, resolved from its folder.

    A resource that starts with `/` is a concept of the bundle, and one with a scheme is an address;
    neither is code.
    """
    folder = (repository / document_path).parent
    resources = [
        matched.group("resource").strip("\"'")
        for line in block_lines(front, "sources")
        for matched in [RESOURCE_PATTERN.match(line)]
        if matched is not None
    ]
    return [
        (folder / resource).resolve()
        for resource in resources
        if not resource.startswith((BUNDLE_ROOT_PREFIX, *EXTERNAL_PREFIXES))
    ]


def unanswered_verdicts(front: list[str]) -> int:
    """Return how many of a review's verdicts have no answer."""
    verdicts = {
        (matched.group("concept"), matched.group("item"))
        for line in block_lines(front, "verdicts")
        for matched in [CONCEPT_ITEM_PATTERN.search(line)]
        if matched is not None
    }
    answers = {
        (matched.group("concept"), matched.group("item"))
        for line in block_lines(front, "answers")
        for matched in [CONCEPT_ITEM_PATTERN.search(line)]
        if matched is not None
    }
    return len(verdicts - answers)


def linked_documents(text: str, document_path: str) -> set[str]:
    """Return the documents a text links to, as paths from the project's root."""
    folder = PurePosixPath(document_path).parent
    targets: set[str] = set()
    for matched in MARKDOWN_LINK_PATTERN.finditer(text):
        target = matched.group("target")
        if target.startswith(EXTERNAL_PREFIXES):
            continue
        joined = (
            PurePosixPath(DOCS_FOLDER) / target.lstrip("/")
            if target.startswith(BUNDLE_ROOT_PREFIX)
            else folder / target
        )
        parts: list[str] = []
        for part in joined.parts:
            if part == "..":
                if parts:
                    parts.pop()
            elif part != ".":
                parts.append(part)
        targets.add("/".join(parts))
    return targets


def review_sort(path: str, front: list[str]) -> SortedDocument:
    """Sort a review: archived once every verdict has its answer."""
    unanswered = unanswered_verdicts(front)
    if unanswered:
        return SortedDocument(path, KEEP, f"{unanswered} verdict(s) not answered yet")
    return SortedDocument(path, ARCHIVE, "every verdict has its answer")


def plan_sort(path: str, front: list[str]) -> SortedDocument:
    """Sort a plan: archived once marked deprecated, asked about otherwise."""
    if field_value(front, "status") == DEPRECATED:
        return SortedDocument(path, ARCHIVE, "a plan marked deprecated")
    return SortedDocument(
        path, ASK, "a plan not marked deprecated: set `status: deprecated` once it is done"
    )


def decision_sort(repository: Path, path: str, front: list[str]) -> SortedDocument:
    """Sort a decision record by the files of code it names: there, gone, or none named."""
    sources = code_sources(front, path, repository)
    if not sources:
        return SortedDocument(path, ASK, "names no file of code, so nothing says it is stale")
    if any(source.exists() for source in sources):
        return SortedDocument(path, KEEP, "names code that is there")
    gone = ", ".join(source.relative_to(repository.resolve()).as_posix() for source in sources)
    return SortedDocument(path, ARCHIVE, f"every file it names is gone: {gone}")


def first_sort(repository: Path, path: str, text: str) -> SortedDocument:
    """Sort one document by its folder and its frontmatter, before the links are read."""
    front = frontmatter_lines(text)
    if path.startswith(REVIEWS_FOLDER):
        return review_sort(path, front)
    if path.startswith(PLANS_FOLDER):
        return plan_sort(path, front)
    if path.startswith(DECISIONS_FOLDER):
        return decision_sort(repository, path, front)
    return SortedDocument(path, KEEP, "a document of the product")


def sorted_documents(repository: Path, tracked: list[str]) -> list[SortedDocument]:
    """Sort every tracked document under docs/, then keep each one a kept document links to."""
    paths = [
        path
        for path in tracked
        if path.startswith(f"{DOCS_FOLDER}/")
        and path.endswith(".md")
        and PurePosixPath(path).name not in NEVER_SORTED
        and path != ARCHIVE_LIST
    ]
    texts = {
        path: (repository / path).read_text(encoding="utf-8", errors="replace") for path in paths
    }
    first = {path: first_sort(repository, path, texts[path]) for path in paths}
    # A document kept for a link keeps what it links to in turn, until no link is left to follow.
    staying = [path for path, document in first.items() if document.bucket != ARCHIVE]
    linked_from: dict[str, str] = {}
    to_follow = list(staying)
    while to_follow:
        path = to_follow.pop()
        for target in linked_documents(texts[path], path):
            if target in first and target not in linked_from and target not in staying:
                linked_from[target] = path
                to_follow.append(target)
    return [
        SortedDocument(path, KEEP, f"linked from {linked_from[path]}")
        if document.bucket == ARCHIVE and path in linked_from
        else document
        for path, document in first.items()
    ]


def report(documents: list[SortedDocument], prefix: str) -> str:
    """Return the listing `make kit-clean DOCS=1` prints."""
    headings = {
        KEEP: "keep:",
        ARCHIVE: "archive, after a tag, with a line in docs/ARCHIVE.md (make kit-restore DOCS=1):",
        ASK: "ask: the owner decides; nothing here moves them:",
    }
    lines = [f"{prefix}the documents under docs/, sorted"]
    for name in BUCKETS:
        lines.append(f"  {headings[name]}")
        in_bucket = [document for document in documents if document.bucket == name]
        lines.extend(f"    {document.path}: {document.reason}" for document in in_bucket)
        if not in_bucket:
            lines.append("    (none)")
    lines.append(
        f"{prefix}nothing changed; make kit-clean DOCS=1 CONFIRM=1 archives the second group, on a"
        " branch, after a tag"
    )
    return "\n".join(lines) + "\n"


def archive_list_text(existing: str, archived: list[SortedDocument], tag: str, now: str) -> str:
    """Return docs/ARCHIVE.md with a line for each archived document added to what it held."""
    earlier = [line for line in existing.splitlines() if ARCHIVE_LINE_PATTERN.match(line)]
    added = [f"- `{document.path}`: {document.reason} (`{tag}`)" for document in archived]
    return (
        "---\n"
        "type: Reference\n"
        "title: Archived documents\n"
        "description: The documents make kit-clean took out of docs/, each with why and the tag"
        " that holds it.\n"
        "status: draft\n"
        f"generated: {{ by: {ARCHIVE_WRITER}, at: {now} }}\n"
        "---\n\n"
        "# Archived documents\n\n"
        "Each line is a document `make kit-clean DOCS=1 CONFIRM=1` took out, why, and the tag\n"
        "that holds it. `make kit-restore DOCS=1` brings every one back;\n"
        "`git checkout <tag> -- <path>` brings one.\n\n" + "\n".join([*earlier, *added]) + "\n"
    )


def archived_entries(archive_text: str) -> list[tuple[str, str]]:
    """Return each archived document's path and the tag that holds it, from docs/ARCHIVE.md."""
    return [
        (matched.group("path"), matched.group("tag"))
        for line in archive_text.splitlines()
        for matched in [ARCHIVE_LINE_PATTERN.match(line)]
        if matched is not None
    ]


def now_text() -> str:
    """Return the time now, as the bundle writes one."""
    return datetime.datetime.now(tz=datetime.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
