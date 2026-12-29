"""Splitting Project Gutenberg novels into chapters, and the list of novels."""
import re

import pytest

from app.novels.chapters import Heading, split_headings
from app.novels.text import split_chapters
from app.scripts.add_novels import CATEGORIES, LIBRARY

BODY = "It was a long day and nothing much happened, " * 10


def _book(text: str) -> str:
    return f"Header\n*** START OF THE PROJECT GUTENBERG EBOOK X ***\n\n{text}\n\n*** END OF THE PROJECT GUTENBERG EBOOK X ***\nLicence"


def test_chapters_skip_the_contents_page_and_join_the_name_below():
    text = _book(
        "CHAPTER I.\n\nCHAPTER II.\n\n"
        f"CHAPTER I.\nThe Start\n\n{BODY}\n\nHELP!\n\nCHAPTER II.\n\nTHE LONG\nROAD HOME.\n\n{BODY}\n\nTHE END"
    )
    chapters = split_chapters(text, r"^CHAPTER [IVX]+\.$", title_below=True)

    assert [item.title for item in chapters] == ["Chapter I: The Start", "Chapter II: The Long Road Home"]
    assert chapters[0].blocks[-1] == {"type": "p", "text": "HELP!"}  # a shout, not a heading
    assert chapters[1].blocks[-1]["text"].startswith("It was a long day")  # "THE END" is dropped


def test_parts_are_named_on_their_first_chapter_only():
    text = _book("\n\n".join(["PART ONE", f"I.\n\n{BODY}", f"II.\n\n{BODY}", "PART TWO", f"I.\n\n{BODY}"]))
    chapters = split_chapters(text, r"^[IVX]+\.$", part=r"^PART (?:ONE|TWO)$")

    assert [item.title for item in chapters] == ["Part One, Chapter I", "Chapter II", "Part Two, Chapter I"]
    assert "PART TWO" not in str(chapters[1].blocks)


def test_opening_capitals_become_normal_words():
    chapters = split_chapters(_book(f"CHAPTER I\n\nMATTHEW Cuthbert left. {BODY}"), r"^CHAPTER I$", opening_capitals=True)
    assert chapters[0].blocks[0]["text"].startswith("Matthew Cuthbert left.")


def test_catalogue_entries_are_complete():
    assert len({novel.slug for novel in LIBRARY}) == len(LIBRARY)
    for novel in LIBRARY:
        assert re.fullmatch(r"[a-z0-9-]+", novel.slug)
        assert set(novel.categories) <= set(CATEGORIES)
        assert novel.chapters > 0 and len(novel.description) > 60


def test_named_headings_keep_notes_tables_and_every_word():
    text = _book(
        "CONTENTS\n\nI. FIRST THINGS   7\n\nI. FIRST\nTHINGS\n\nHe kept accounts, [1] as shown:\n\n"
        "    Rice,.......  $1.73\n    Rye meal,...  1.04    Cheaper\n\n[1] A printed note.\n\n"
        "And so he went on.\n\nII\n\nLAST THINGS.\n\nShort.\n\nADVERTISEMENTS\n\nBuy more books"
    )
    chapters = split_headings(
        text, [Heading("I. FIRST THINGS", "Chapter I"), Heading("II LAST THINGS", "Chapter II")], end="ADVERTISEMENTS")

    assert [item.title for item in chapters] == ["Chapter I", "Chapter II", "Notes"]
    assert [block["type"] for block in chapters[0].blocks] == ["p", "pre", "p"]
    assert chapters[0].blocks[0]["text"] == "He kept accounts,¹ as shown:"
    assert chapters[0].blocks[1]["text"].split("\n")[1] == "Rye meal,...  1.04    Cheaper"
    assert chapters[1].blocks == [{"type": "p", "text": "Short."}]
    assert chapters[2].blocks == [{"type": "p", "text": "1. A printed note."}]


def test_a_missing_heading_is_an_error():
    with pytest.raises(ValueError, match="CHAPTER X"):
        split_headings(_book(BODY), [Heading("CHAPTER X", "Chapter X")])


def test_skipped_notes_leave_no_mark():
    text = _book("ONE\n\nFirst[1] and second.[2]\n\nNOTES\n\n[1]An editor's note.\n\n[2]The author's note.")
    chapters = split_headings(text, [Heading("ONE", "One")], notes_after="NOTES", skip_notes=("1",))
    assert chapters[0].blocks[0]["text"] == "First and second.¹"
    assert "editor" not in str(chapters)
