"""Split a non-fiction book into named chapters, keeping its notes and tables.

Pure functions, no I/O. split_chapters() in text.py finds chapters by a pattern; here every
heading is listed, because these books mix titled chapters, sections and unnamed parts.
"""
from __future__ import annotations

import re
from dataclasses import dataclass

from app.novels.text import _undo_opening_capitals
from app.stories.text import Story, blocks_from, gutenberg_body, smart_quotes

SUPERSCRIPT = str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹")
_NOTE = re.compile(r"^\s*(?:\[Footnote (\d+): (.*)\]|\[(\d+)\]\s*(\S.*)|\{(\d+\w?)\}\s*(.*))$", re.DOTALL)
_MARK = re.compile(r"\s?(?:\[(\d+)\]|\{(\d+\w?)\})")
_COLUMNS = re.compile(r"\S {3,}\S|\.{4,}|^ {20,}[-—$]")


@dataclass(frozen=True)
class Heading:
    match: str  # the heading's words in the file; line breaks between them do not matter
    title: str  # what readers see
    keep: bool = False  # the words are the book's own text, not a heading: cut before them


def _find(text: str, words: str, start: int, *, prefix: bool) -> re.Match | None:
    body = r"\s+".join(re.escape(word) for word in words.split())
    tail = "" if prefix else r"[ .]*(?=\n)"
    return re.compile(rf"(?:(?<=\n\n)|(?<=\n \n)|\A)[ ]*{body}{tail}").search(text, start)


def _blocks(text: str, *, headings: bool) -> list[dict]:
    """blocks_from(), plus "pre" blocks for tables, whose columns must stay lined up."""
    blocks: list[dict] = []
    prose: list[str] = []

    def flush():
        if prose:
            blocks.extend(blocks_from("\n\n".join(prose).split("\n"), headings=headings))
            prose.clear()

    for para in re.split(r"\n[ \t]*\n", text):
        lines = [line.rstrip() for line in para.split("\n") if line.strip()]
        if sum(bool(_COLUMNS.search(line.replace(". . .", ""))) for line in lines) >= 2:
            flush()
            indent = min(len(line) - len(line.lstrip()) for line in lines)
            blocks.append({"type": "pre", "text": "\n".join(smart_quotes(line[indent:].replace("_", " ")) for line in lines)})
        elif lines:
            prose.append("\n".join(lines))
    flush()
    return blocks


def split_headings(
    text: str, headings: list[Heading], *, start: str | None = None, end: str | None = None,
    cut: tuple[str, str] | None = None, notes_after: str | None = None, skip_notes: tuple[str, ...] = (), replace: tuple[tuple[str, str], ...] = (),
    subheadings: bool = False, opening_capitals: bool = False, dated_lines: bool = False,
) -> list[Story]:
    """The chapters named in `headings`, in order, then a "Notes" chapter if the book has notes.

    `start`: words from which the first chapter is looked for, to skip the contents page.
    `end`: words that begin whatever follows the book, such as advertisements.
    `cut`: leave out everything from the first words up to the second, such as a contents page.
    `notes_after`: words that begin a list of notes at the back (others are found where they stand).
    `skip_notes`: notes to leave out, by the number printed in the file.
    `replace`: exact changes to make first, for scanning marks that are not part of the book.
    `dated_lines`: each line that starts with a year is a paragraph of its own.
    `subheadings`: a line in capitals inside a chapter is a heading of its own.
    Raises ValueError naming any heading that cannot be found.
    """
    text = "\n" + "\n".join(line.rstrip() for line in gutenberg_body(text).split("\n"))
    for old, new in replace:
        if old not in text:
            raise ValueError(f"text to replace not found: {old!r}")
        text = text.replace(old, new)
    if dated_lines:
        text = re.sub(r"(?m)^(\d{4}) {3,}", r"\n\1  ", text)

    def locate(words: str, after: int = 0) -> int:
        found = _find(text, words, after, prefix=True)
        if not found:
            raise ValueError(f"words not found: {words!r}")
        return found.start()

    if cut:
        begin = locate(cut[0])
        text = text[:begin] + text[locate(cut[1], begin):]
    if end:
        text = text[:locate(end, locate(start) if start else 0)]

    # Take the notes out of the text, so none interrupts a sentence.
    notes: list[tuple[str, str]] = []
    if notes_after:
        found = _find(text, notes_after, 0, prefix=False)
        if not found:
            raise ValueError(f"notes not found: {notes_after!r}")
        text, back = text[:found.start()], text[found.end():]
        for para in re.split(r"\n[ \t]*\n", back.strip("\n")):
            note = _NOTE.match(para)
            if note:
                notes.append((next(g for g in note.groups()[::2] if g), next(g for g in note.groups()[1::2] if g)))
            elif para.strip() and notes:
                notes[-1] = (notes[-1][0], f"{notes[-1][1]}\n\n{para}")
    else:
        kept = []
        for para in re.split(r"\n[ \t]*\n", text):
            note = _NOTE.match(para)
            if note:
                notes.append((next(g for g in note.groups()[::2] if g), next(g for g in note.groups()[1::2] if g)))
            elif para.strip() != "FOOTNOTES:":
                kept.append(para)
        text = "\n\n".join(kept)

    # Number the notes from 1 as readers meet them. A number used twice in the file keeps one number.
    numbers: dict[str, str] = {}
    for label, _ in notes:
        if label not in skip_notes and label not in numbers:
            numbers[label] = str(len(numbers) + 1)

    def mark(match: re.Match) -> str:
        label = match.group(1) or match.group(2)
        if label in skip_notes:
            return ""
        return numbers[label].translate(SUPERSCRIPT) if label in numbers else match.group()

    text = _MARK.sub(mark, text)

    position = locate(start) if start else 0
    spans = []
    for heading in headings:
        found = _find(text, heading.match, position, prefix=heading.keep)
        if not found:
            raise ValueError(f"heading not found: {heading.match!r}")
        spans.append((found.start(), found.start() if heading.keep else found.end()))
        position = found.end()

    chapters = []
    for index, heading in enumerate(headings):
        until = spans[index + 1][0] if index + 1 < len(spans) else len(text)
        blocks = _blocks(text[spans[index][1]:until], headings=subheadings)
        if opening_capitals:
            for block in blocks:
                if block["type"] == "p" and re.match(r"[“‘]?(?:[A-Z]{2,}|I [A-Z]{2,}) ", block["text"]):
                    block["text"] = _undo_opening_capitals(block["text"])
                    break
        chapters.append(Story(title=heading.title, blocks=blocks))

    listed = [(numbers[label], body) for label, body in notes if label in numbers]
    if listed:
        blocks = []
        for number, body in listed:
            parts = _blocks(body, headings=False)
            parts[0]["text"] = f"{number}. {parts[0]['text']}"
            blocks += parts
        chapters.append(Story(title="Notes", blocks=blocks))
    return chapters
