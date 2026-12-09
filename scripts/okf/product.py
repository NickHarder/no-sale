"""Note what a project believes about its users that nobody who is not the builder has said.

The gate holds the engineer's half of a project: what is built, and how it is proved. These notes
hold the other half, which comes first: a problem worth solving, a specific person who has it, and
what they do today. They stay notes: quick mode writes guesses, and a guess marked as one is
honest. Since v0.41.0 they hold only what would let a false claim through, not a draft's shape.
Only a quotation that names an interview the interview does not hold is a finding, since that is
a fabrication, not a thin draft.

    product    a part of a problem statement `### PS-01: ...` that names no source and is not
               marked `(guess)`, which states as heard what nobody said; a `Users` concept that
               cites no interview, in a project with the interview layer
    quotation  a quotation in a `Problem` or `Users` concept, followed by a footnote whose source
               is an interview of the bundle, whose words that interview does not hold

A part is the bold lead of a line, `- **Who:** ...`, as the kickoff skill writes it. A quotation is
text in double quotes, straight or curly, followed at once by its footnote, `"..."[^ana]`, after a
comma or a full stop at most.
"""

from __future__ import annotations

import re
from collections.abc import Iterable
from dataclasses import dataclass
from typing import Final

from okf.conformance import TYPE_KEY
from okf.documents import Bundle, Document
from okf.findings import QUOTATION, Finding, Note
from okf.markdown import PROSE, MarkdownLine, heading_of, markdown_lines
from okf.policy import linked_path, resolved_path
from okf.trust import FOOTNOTE_PATTERN, ID_KEY, RESOURCE_KEY, SOURCES_KEY

NOTE_NAME: Final = "product"
PROBLEM_TYPE: Final = "problem"
INTERVIEW_TYPE: Final = "interview"
USERS_TYPE: Final = "users"
PROBLEM_FILE: Final = "PROBLEM.md"
INTERVIEWS_DIRECTORY: Final = "interviews"
# A problem statement opens a heading with its id: `### PS-01: A baker counts the stock late`.
STATEMENT_HEADING_PATTERN: Final = re.compile(r"^(?P<id>PS-\d{2,})\b")
PROBLEM_PARTS: Final = ("Who", "Struggles to", "When", "Because", "Today they", "Which costs")
GUESS_MARK: Final = "(guess)"
# A quotation, straight or curly, and the footnote right after it, past a comma or a full stop.
OPENING_QUOTE: Final = "\N{LEFT DOUBLE QUOTATION MARK}"
CLOSING_QUOTE: Final = "\N{RIGHT DOUBLE QUOTATION MARK}"
QUOTATION_PATTERN: Final = re.compile(
    rf"[\"{OPENING_QUOTE}](?P<words>[^\"{OPENING_QUOTE}{CLOSING_QUOTE}]{{3,}}?)[,.]?"
    rf"[\"{CLOSING_QUOTE}][,.]?\[\^(?P<label>[^\]\s]+)\]"
)
CURLY_QUOTES: Final = str.maketrans(
    {
        "\N{LEFT SINGLE QUOTATION MARK}": "'",
        "\N{RIGHT SINGLE QUOTATION MARK}": "'",
        OPENING_QUOTE: '"',
        CLOSING_QUOTE: '"',
    }
)
QUOTE_MARK_PATTERN: Final = re.compile(r"^\s*(?:>\s*)+")
SPACE_PATTERN: Final = re.compile(r"\s+")
# A label is the bold lead of a line, `- **Who:** ...`.
BOLD_LABEL_PATTERN: Final = re.compile(r"^\s*(?:[-*+]\s+|\d+[.)]\s+)?\*\*(?P<label>[^*]+?):?\*\*:?")


@dataclass(frozen=True)
class Part:
    """One part of a problem statement: its name, the line it is on, and what it says."""

    name: str
    line_number: int
    text: str

    @property
    def is_a_guess(self) -> bool:
        """Say whether the part is marked as a guess."""
        return GUESS_MARK in self.text.lower()

    @property
    def names_a_source(self) -> bool:
        """Say whether the part has a footnote to where it was heard."""
        return FOOTNOTE_PATTERN.search(self.text) is not None


def note(concept: Document, line_number: int, message: str) -> Note:
    """Return a note of this module on the concept."""
    return Note(concept.path, line_number, f"{NOTE_NAME}: {message}")


def type_of(concept: Document) -> str:
    """Return the concept's type, lower-cased, or nothing."""
    return concept.text_field(TYPE_KEY).strip().lower()


def body_lines(concept: Document) -> list[MarkdownLine]:
    """Return the concept's body as Markdown lines, each with its line number."""
    return markdown_lines(concept.body, concept.body_line_number)


def sections_under(
    lines: list[MarkdownLine], opens: re.Pattern[str]
) -> list[tuple[int, str, list[MarkdownLine]]]:
    """Return each section whose heading matches the pattern: its line, heading text and lines."""
    headings = [
        (line.line_number, heading.level, heading.text.strip())
        for line in lines
        if line.kind == PROSE
        for heading in [heading_of(line.text)]
        if heading is not None
    ]
    found: list[tuple[int, str, list[MarkdownLine]]] = []
    for index, (line_number, level, text) in enumerate(headings):
        if opens.match(text) is None:
            continue
        start = next(
            position for position, line in enumerate(lines) if line.line_number == line_number
        )
        later_headings = [heading for heading in headings[index + 1 :] if heading[1] <= level]
        end = (
            next(
                position
                for position, line in enumerate(lines)
                if line.line_number == later_headings[0][0]
            )
            if later_headings
            else len(lines)
        )
        found.append((line_number, text, lines[start + 1 : end]))
    return found


def part_named(label: str) -> str | None:
    """Return the part of a problem statement a bold label opens, or nothing."""
    written = label.strip().lower()
    return next((part for part in PROBLEM_PARTS if written.startswith(part.lower())), None)


def parts_of(lines: Iterable[MarkdownLine]) -> list[Part]:
    """Return the parts of one statement, in the order they are written."""
    found: list[Part] = []
    open_part: Part | None = None
    for line in lines:
        matched = BOLD_LABEL_PATTERN.match(line.written) if line.kind == PROSE else None
        name = part_named(matched.group("label")) if matched is not None else None
        if matched is not None and name is not None:
            open_part = Part(name, line.line_number, line.text[matched.end() :].strip())
            found.append(open_part)
        elif open_part is not None and line.kind == PROSE and line.text.strip() and not matched:
            # A part wraps onto the lines that follow it, up to a blank line or the next label.
            widened = Part(
                open_part.name, open_part.line_number, f"{open_part.text} {line.text.strip()}"
            )
            found[-1] = widened
            open_part = widened
        else:
            open_part = None
    return found


def statement_notes(concept: Document, identifier: str, parts: list[Part]) -> list[Note]:
    """Return a note on each part of one problem statement stated as heard with no source."""
    return [
        note(
            concept,
            part.line_number,
            f"the part {part.name} of {identifier} names no source and is not marked"
            f" `{GUESS_MARK}`: a footnote to where it was heard, or `{GUESS_MARK}`",
        )
        for part in parts
        if not part.is_a_guess and not part.names_a_source
    ]


def problem_notes(concept: Document, lines: list[MarkdownLine]) -> list[Note]:
    """Return the notes on a problem concept: each part of a statement stated with no source."""
    return [
        found
        for _line_number, text, section in sections_under(lines, STATEMENT_HEADING_PATTERN)
        for matched in [STATEMENT_HEADING_PATTERN.match(text)]
        if matched is not None
        for found in statement_notes(concept, matched.group("id"), parts_of(section))
    ]


def source_resource_by_id(concept: Document) -> dict[str, str]:
    """Return each source's resource by its id, for the sources that give both."""
    sources = concept.fields.get(SOURCES_KEY)
    if not isinstance(sources, list):
        return {}
    return {
        str(source[ID_KEY]): source[RESOURCE_KEY]
        for source in sources
        if isinstance(source, dict)
        and ID_KEY in source
        and isinstance(source.get(RESOURCE_KEY), str)
    }


def interviews_by_path(bundle: Bundle) -> dict[object, Document]:
    """Return the bundle's interviews by their resolved paths."""
    return {
        resolved: concept
        for concept in bundle.concepts
        if concept.frontmatter_problem is None and type_of(concept) == INTERVIEW_TYPE
        for resolved in [resolved_path(concept.path)]
        if resolved is not None
    }


def cited_interview(bundle: Bundle, concept: Document, resource: str) -> Document | None:
    """Return the interview of the bundle a source's resource names, or nothing."""
    target = linked_path(bundle.directory, concept, resource)
    resolved = resolved_path(target) if target is not None else None
    return interviews_by_path(bundle).get(resolved) if resolved is not None else None


def cites_an_interview(bundle: Bundle, concept: Document) -> bool:
    """Say whether any footnote of the concept names a source that is an interview of the bundle."""
    resources = source_resource_by_id(concept)
    labels = {matched.group("label") for matched in FOOTNOTE_PATTERN.finditer(concept.body)}
    return any(
        cited_interview(bundle, concept, resources[label]) is not None
        for label in labels
        if label in resources
    )


def users_notes(bundle: Bundle, concept: Document) -> list[Note]:
    """Return the note on users that cite no interview."""
    if cites_an_interview(bundle, concept):
        return []
    return [
        note(
            concept,
            concept.body_line_number,
            f"{concept.path.name} cites no interview: every persona and use case is a hypothesis"
            " until someone who is not you confirms it; a footnote to a concept under"
            f" {INTERVIEWS_DIRECTORY}/ is the evidence, and the interview-guide skill plans the"
            " questions",
        )
    ]


def plain(text: str) -> str:
    """Return a text as a quotation is compared: straight quotes, no quote marks, one space."""
    unquoted = "\n".join(
        QUOTE_MARK_PATTERN.sub("", line) for line in text.translate(CURLY_QUOTES).splitlines()
    )
    return SPACE_PATTERN.sub(" ", unquoted).strip()


def quotation_findings(bundle: Bundle, concept: Document) -> list[Finding]:
    """Return a finding for each quotation of an interview that the interview does not hold."""
    resources = source_resource_by_id(concept)
    found: list[Finding] = []
    for line in body_lines(concept):
        if line.kind != PROSE:
            continue
        for matched in QUOTATION_PATTERN.finditer(line.text):
            label = matched.group("label")
            resource = resources.get(label)
            interview = cited_interview(bundle, concept, resource) if resource else None
            words = plain(matched.group("words"))
            if interview is None or words in plain(interview.body):
                continue
            found.append(
                Finding(
                    concept.path,
                    line.line_number,
                    QUOTATION,
                    f'the words "{words}" are not in {resource}, which the footnote [^{label}]'
                    " names: a person's words are quoted as they said them",
                )
            )
    return found


NOTES_BY_TYPE: Final = {PROBLEM_TYPE: problem_notes}
QUOTED_TYPES: Final = (PROBLEM_TYPE, USERS_TYPE)


def concept_notes(
    bundle: Bundle, concept: Document, *, interviews_expected: bool = True
) -> list[Note]:
    """Return the product notes on one concept, by its type.

    A project without the interview layer (`INTERVIEWS=0` in its kit.conf) expects no interview,
    so its users are not noted for citing none.
    """
    if concept.frontmatter_problem is not None:
        return []
    kind = type_of(concept)
    if kind == USERS_TYPE:
        return users_notes(bundle, concept) if interviews_expected else []
    notes_of = NOTES_BY_TYPE.get(kind)
    return notes_of(concept, body_lines(concept)) if notes_of is not None else []


def product_notes(bundle: Bundle, *, interviews_expected: bool = True) -> list[Note]:
    """Return every product note on the bundle's concepts."""
    return [
        found
        for concept in bundle.concepts
        for found in concept_notes(bundle, concept, interviews_expected=interviews_expected)
    ]


def product_findings(bundle: Bundle) -> list[Finding]:
    """Return every quotation of an interview, in a problem or the users, that is not its words."""
    return [
        found
        for concept in bundle.concepts
        if concept.frontmatter_problem is None and type_of(concept) in QUOTED_TYPES
        for found in quotation_findings(bundle, concept)
    ]
