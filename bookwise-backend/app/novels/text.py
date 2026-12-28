"""Split a Project Gutenberg novel into chapters. Pure functions, no I/O."""
from __future__ import annotations

import re

from app.stories.text import Story, _clean_inline, blocks_from, gutenberg_body, title_case

# A match with less text than this after it is a line of the contents page, not a chapter.
MIN_CHAPTER_WORDS = 60


_NUMBER = re.compile(r"^(?:(chapter|stave|letter) )?([IVXL]+|\d+)(?:[.:\s—]+|$)", re.IGNORECASE)


def _heading(value: str) -> str:
    text = _clean_inline(value).strip().rstrip(".")
    letters = [ch for ch in text if ch.isalpha()]
    # "JONATHAN HARKER’S JOURNAL—continued" counts as capitals too.
    capitals = sum(1 for ch in letters if ch.isupper())
    return title_case(text) if letters and capitals > 0.6 * len(letters) else text


def _chapter_title(value: str) -> str:
    """"CHAPTER II. THE FALLING STAR." -> "Chapter II: The Falling Star"."""
    text = _clean_inline(value).strip()
    number = _NUMBER.match(text)
    if not number:
        return _heading(text)
    label = f"{(number.group(1) or 'chapter').capitalize()} {number.group(2).upper()}"
    name = _heading(text[number.end():])
    return f"{label}: {name}" if name else label


def _undo_opening_capitals(text: str) -> str:
    """"MATTHEW Cuthbert and" -> "Matthew Cuthbert and"; "I HAVE been" -> "I have been"."""
    words = text.split(" ")
    for index, word in enumerate(words[:6]):
        letters = re.sub(r"[^A-Za-z]", "", word)
        if len(letters) < 2:
            if letters.isupper():
                continue
            break
        if not letters.isupper():
            break
        words[index] = word.lower() if index else re.sub(r"[A-Z]", lambda m: m.group().upper(), word.lower().replace(
            letters[0].lower(), letters[0], 1))
    return " ".join(words)


def split_chapters(
    text: str, chapter: str, *, start: str | None = None, part: str | None = None, end: str | None = None,
    title_below: bool = False, opening_capitals: bool = False, indented: bool = False,
) -> list[Story]:
    """Cut a novel at every line matching the regex `chapter`.

    `title_below`: the chapter's name is the paragraph under its number.
    `start` matches a line the first chapter comes after, to skip the contents page.
    `part` matches the lines that start a new part ("BOOK TWO"); it is added to the next title.
    `indented`: every paragraph is indented in the file, so indents do not mean verse.
    `end` matches the line after the last chapter, such as advertisements.
    """
    lines = gutenberg_body(text).split("\n")
    is_chapter, is_part = re.compile(chapter), re.compile(part) if part else None
    starts, parts = [], []
    first = next((i for i, line in enumerate(lines) if start and re.search(start, line.strip())), 0)
    for index, line in enumerate(lines):
        if index < first or (index and lines[index - 1].strip()):
            continue
        if is_chapter.search(line.strip()):
            starts.append(index)
        elif is_part and is_part.search(line.strip()):
            parts.append(index)
    stop = len(lines)
    if end and starts:
        stop = next((i for i in range(starts[-1], len(lines)) if re.search(end, lines[i].strip())), stop)

    chapters: list[Story] = []
    previous = 0
    for begin, until in zip(starts, [*starts[1:], stop]):
        after = begin + 1
        title = [lines[begin].strip()]
        while after < until and lines[after].strip():
            title.append(lines[after].strip())  # a long heading continues on the next line
            after += 1
        if title_below and len(title) == 1:
            while after < until and not lines[after].strip():
                after += 1
            while after < until and lines[after].strip():
                title.append(lines[after].strip())
                after += 1
        if sum(len(line.split()) for line in lines[after:until]) < MIN_CHAPTER_WORDS:
            continue
        name = _chapter_title(" ".join(title))
        part_line = next((i for i in reversed(parts) if previous <= i < begin), None)
        if part_line is not None:
            label = _heading(lines[part_line].strip())
            name = f"{label}, {name}"
        body_end = next((p for p in parts if begin < p < until), until)
        body = lines[after:body_end]
        blocks = blocks_from([line.strip() for line in body] if indented else body, headings=False)
        while blocks and re.fullmatch(r"(?:the )?end|finis", blocks[-1]["text"].strip(" ."), re.IGNORECASE):
            blocks.pop()
        if opening_capitals:
            opening = next((block for block in blocks if block["type"] == "p"), None)
            if opening:
                opening["text"] = _undo_opening_capitals(opening["text"])
        chapters.append(Story(title=name, blocks=blocks))
        previous = begin
    return chapters
