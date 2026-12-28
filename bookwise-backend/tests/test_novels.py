"""Splitting Project Gutenberg novels into chapters, and the list of novels."""
import re

from app.novels.catalogue import NOVELS
from app.novels.text import split_chapters
from app.scripts.add_novels import CATEGORIES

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
    assert len({novel.slug for novel in NOVELS}) == len(NOVELS)
    for novel in NOVELS:
        assert re.fullmatch(r"[a-z0-9-]+", novel.slug)
        assert set(novel.categories) <= set(CATEGORIES)
        assert novel.chapters > 0 and len(novel.description) > 60
