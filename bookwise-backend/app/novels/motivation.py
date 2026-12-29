"""Public-domain self-motivation books from Project Gutenberg.

Every author here, and the translator of the Enchiridion, died in 1932 or earlier, so their
work is out of copyright in India (60 years after the author's death) and in the United States.

The Gutenberg file of the Enchiridion is a 1955 printing. Its introduction, bibliography and
editor's notes are left out: Albert Salomon, who wrote the introduction, died in December 1966.
"""
from __future__ import annotations

from app.novels.catalogue import Novel
from app.novels.chapters import Heading as H

MARDEN = ("orison-swett-marden", "Orison Swett Marden")


def _roman(number: int) -> str:
    result = ""
    for value, letters in ((50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")):
        while number >= value:
            result, number = result + letters, number - value
    return result


def _numbered(match: str, label: str, names: list[str | tuple[str, str]], *, first: int = 1) -> list[H]:
    """Chapters with a number and a name. A name is ("AS PRINTED", "As shown") or just "As shown"."""
    result = []
    for number, name in enumerate(names, first):
        printed, shown = name if isinstance(name, tuple) else (name.upper(), name)
        result.append(H(match.format(_roman(number), printed), f"{label} {_roman(number)}: {shown}"))
    return result


MOTIVATION = [
    Novel(59844, "the-science-of-getting-rich", "The Science of Getting Rich", ("wallace-d-wattles", "Wallace D. Wattles"),
          1910, ("personal-development", "finance"), 4.0,
          "A short, practical guide from 1910 on using clear goals, gratitude and steady work to build a better life. "
          "Its confident ideas about thought and success still shape self-help books today. It is not financial advice.",
          18, "", headings=[
              H("PREFACE", "Preface"),
              *_numbered("CHAPTER {}. {}", "Chapter", [
                  "The Right to Be Rich", "There Is a Science of Getting Rich",
                  ("IS OPPORTUNITY MONOPOLIZED?", "Is Opportunity Monopolized?"),
                  "The First Principle in the Science of Getting Rich", "Increasing Life", "How Riches Come to You",
                  "Gratitude", "Thinking in the Certain Way", "How to Use the Will", "Further Use of the Will",
                  "Acting in the Certain Way", "Efficient Action", "Getting into the Right Business",
                  "The Impression of Increase", "The Advancing Man", "Some Cautions, and Concluding Observations",
                  "Summary of the Science of Getting Rich"]),
          ], split={"end": "FURTHER AIDS TOWARD GETTING RICH RIGHT"}),
    Novel(935, "self-help", "Self-Help", ("samuel-smiles", "Samuel Smiles"), 1859,
          ("personal-development", "classics"), 4.0,
          "The book that gave self-help its name. Samuel Smiles tells how inventors, artists, scientists and soldiers, "
          "many of them born poor, succeeded through hard work, patience and good character.",
          16, "", headings=[
              H("PREFACE", "Preface"), H("INTRODUCTION TO THE FIRST EDITION", "Introduction to the First Edition"),
              *_numbered("CHAPTER {}. {}", "Chapter", [
                  "Self-Help—National and Individual", "Leaders of Industry—Inventors and Producers",
                  ("HE GREAT POTTERS—PALISSY, BÖTTGHER, WEDGWOOD", "Three Great Potters—Palissy, Böttgher, Wedgwood"),
                  "Application and Perseverance", "Helps and Opportunities—Scientific Pursuits", "Workers in Art",
                  "Industry and the Peerage", "Energy and Courage", "Men of Business", "Money—Its Use and Abuse",
                  "Self-Culture—Facilities and Difficulties", "Example—Models", "Character—The True Gentleman"]),
          ], split={"notes_after": "FOOTNOTES", "opening_capitals": True,
                    "cut": ("CONTENTS. CHAPTER I.", "CHAPTER I. SELF-HELP—NATIONAL AND INDIVIDUAL. “The worth")}),
    Novel(20513, "how-to-succeed", "How to Succeed", MARDEN, 1896,
          ("personal-development",), 4.0,
          "Twenty-five lively chapters on choosing your work, seizing chances and refusing to give up, filled with true "
          "stories of people who began with nothing. By the founder of Success magazine.",
          25, "", headings=_numbered("CHAPTER {}. {}", "Chapter", [
              "First, Be a Man", "Seize Your Opportunity", ("HOW DID HE BEGIN?", "How Did He Begin?"), "Out of Place",
              ("WHAT SHALL I DO?", "What Shall I Do?"), ("WILL YOU PAY THE PRICE?", "Will You Pay the Price?"),
              "Foundation Stones", "The Conquest of Obstacles", "Dead in Earnest", "To Be Great, Concentrate", "At Once",
              "Thoroughness", "Trifles", "Courage", "Will-Power", "Guard Your Weak Point", "Stick", "Save", "Live Upward",
              ('"SAND."', "“Sand”"), "Above Rubies", "Moral Sunshine", "Hold Up Your Head", "Books and Success",
              "Riches Without Wings"]),
          split={"start": "HOW TO SUCCEED.", "end": "PUSHING TO THE FRONT"}),
    Novel(18394, "cheerfulness-as-a-life-power", "Cheerfulness as a Life Power", MARDEN, 1899,
          ("personal-development",), 4.0,
          "A warm little book about why cheerful people work better, worry less and are easier to live with. Short stories "
          "and gentle advice help you find something good in every ordinary day.",
          9, "", headings=[
              H("A FOREWORD", "A Foreword"),
              *_numbered("{}. {}", "Chapter", [
                  "What Vanderbilt Paid for Twelve Laughs", "The Cure for Americanitis", "Oiling Your Business Machinery",
                  "Taking Your Fun Every Day as You Do Your Work", "Finding What You Do Not Seek",
                  ('"LOOKING PLEASANT"--SOMETHING TO BE WORKED FROM THE INSIDE',
                   "“Looking Pleasant”—Something to Be Worked from the Inside"), "The Sunshine-Man"]),
          ], split={"subheadings": True, "cut": ("TABLE OF CONTENTS.", "I. WHAT VANDERBILT PAID FOR TWELVE LAUGHS.")}),
    Novel(2274, "how-to-live-on-24-hours-a-day", "How to Live on 24 Hours a Day", ("arnold-bennett", "Arnold Bennett"),
          1908, ("personal-development",), 4.0,
          "Everyone gets the same twenty-four hours. With dry humour, Arnold Bennett shows busy working people how to win "
          "back a little time each day for reading, thinking and enjoying life.",
          13, "", headings=[
              H("PREFACE TO THIS EDITION", "Preface to This Edition"),
              *_numbered("{} {}", "Chapter", [
                  "The Daily Miracle", "The Desire to Exceed One's Programme", "Precautions Before Beginning",
                  "The Cause of the Troubles", "Tennis and the Immortal Soul", "Remember Human Nature",
                  "Controlling the Mind", "The Reflective Mood", "Interest in the Arts", "Nothing in Life Is Humdrum",
                  "Serious Reading", "Dangers to Avoid"]),
          ], split={"cut": ("CONTENTS PREFACE", "I THE DAILY MIRACLE \"Yes,")}),
    Novel(368, "acres-of-diamonds", "Acres of Diamonds", ("russell-h-conwell", "Russell H. Conwell"), 1915,
          ("personal-development",), 4.0,
          "A farmer sells his land to search the world for diamonds, and they are found in the field he left behind. The "
          "famous lecture on finding opportunity where you are, with the story of the life of the man who gave it.",
          14, "", headings=[
              H("AN APPRECIATION", "An Appreciation"),
              H("_Friends_.--This lecture has been delivered", "A Note to Friends", keep=True),
              H("ACRES OF DIAMONDS", "Acres of Diamonds"),
              *_numbered("{}. {}", "His Life and Achievements", [
                  "The Story of the Sword", "The Beginning at Old Lexington", "Story of the Fifty-Seven Cents",
                  "His Power as Orator and Preacher", "Gift for Inspiring Others", "Millions of Hearers",
                  "How a University Was Founded", "His Splendid Efficiency", "The Story of Acres of Diamonds"]),
              H("FIFTY YEARS ON THE LECTURE PLATFORM", "Fifty Years on the Lecture Platform"),
          ], split={
              "opening_capitals": True,
              "replace": ((" {signature}", ""), ("ACRES OF DIAMONDS\n\n\n_Friends_", "_Friends_"),
                          ("ACRES OF DIAMONDS\n[1]\n\n\nWHEN going", "ACRES OF DIAMONDS\n\n\n\n¹ When going"),
                          ("SWORD\n[2]\n\n\nI SHALL", "SWORD\n\n\n\nBy Robert Shackleton\n\n² I shall"),
                          ("HIS LIFE AND ACHIEVEMENTS\n\nBy Robert Shackleton\n", "")),
          }),
    Novel(1570, "the-power-of-concentration", "The Power of Concentration",
          ("william-walker-atkinson", "William Walker Atkinson"), 1918, ("personal-development", "psychology"), 4.0,
          "Twenty lessons, with simple daily exercises, for training a wandering mind to stay on one thing. First published "
          "under the pen name Theron Q. Dumont, it links attention with courage, calm and better habits.",
          21, "", headings=[
              H("INTRODUCTORY", "Introductory"),
              *_numbered("LESSON {}. {}", "Lesson", [
                  "Concentration Finds the Way", "The Self-Mastery: Self-Direction Power of Concentration",
                  "How to Gain What You Want Through Concentration",
                  "Concentration, the Silent Force That Produces Results in All Business",
                  "How Concentrated Thought Links All Humanity Together", "The Training of the Will to Do",
                  "The Concentrated Mental Demand", "Concentration Gives Mental Poise", "Concentration Can Overcome Bad Habits",
                  "Business Results Through Concentration", "Concentrate on Courage", "Concentrate on Wealth",
                  ("YOU CAN CONCENTRATE, BUT WILL YOU?", "You Can Concentrate, but Will You?"),
                  "The Art of Concentrating by Means of Practical Exercises", "Concentrate So You Will Not Forget",
                  "How Concentration Can Fulfill Your Desire", "Ideals Developed by Concentration",
                  "Mental Control Through Creation", "A Concentrated Will Development", "Concentration Reviewed"]),
          ], credit="William Walker Atkinson\nwriting as Theron Q. Dumont"),
    Novel(148, "the-autobiography-of-benjamin-franklin", "The Autobiography of Benjamin Franklin",
          ("benjamin-franklin", "Benjamin Franklin"), 1791, ("biography", "personal-development", "classics"), 4.0,
          "A runaway printer's boy becomes a writer, inventor and statesman. Franklin tells his own story with humour, "
          "including his famous plan to practise thirteen virtues, one week at a time.",
          7, "", headings=[
              H("INTRODUCTORY NOTE", "Introductory Note"),
              H("BENJAMIN FRANKLIN HIS AUTOBIOGRAPHY 1706-1757", "Part One (begun at Twyford, 1771)"),
              H("Memo. Thus far was written", "Part Two (continued at Passy, 1784)", keep=True),
              H('["I am now about to write at home', "Part Three (continued at Philadelphia, 1788)", keep=True),
              H("As soon as I was settled in a lodging", "Part Four (the last pages)", keep=True),
              H("CHIEF EVENTS IN FRANKLIN'S LIFE", "Chief Events in Franklin's Life"),
          ], split={"end": "On Franklin's Autobiography", "dated_lines": True},
          credit="Benjamin Franklin\nEdited by Charles W. Eliot"),
    Novel(45109, "the-enchiridion", "The Enchiridion", ("epictetus", "Epictetus"), 1865,
          ("personal-development", "philosophy", "classics"), 4.0,
          "A pocket handbook of Stoic advice from a teacher who was once a slave: care about what you can control and let the "
          "rest go. Fifty-one short sections, in Thomas Wentworth Higginson's clear translation.",
          52, "", headings=[H(_roman(number), f"Section {_roman(number)}") for number in range(1, 52)],
          split={"start": "THE ENCHIRIDION", "end": "The Library of Liberal Arts Aeschylus:", "notes_after": "Footnotes",
                 "skip_notes": ("2", "4", "6", "7")},
          credit="Epictetus\nTranslated by Thomas Wentworth Higginson"),
    Novel(205, "walden", "Walden, and On the Duty of Civil Disobedience",
          ("henry-david-thoreau", "Henry David Thoreau"), 1854, ("personal-development", "philosophy", "classics"), 4.0,
          "Thoreau builds a small house beside a pond and lives there for two years to learn what he really needs. A classic "
          "on simple living and nature, with the essay on conscience that inspired Mahatma Gandhi.",
          20, "", headings=[
              H('_"I do not propose to write an ode', "Epigraph", keep=True),
              *[H(name, name) for name in (
                  "Economy", "Where I Lived, and What I Lived For", "Reading", "Sounds", "Solitude", "Visitors",
                  "The Bean-Field", "The Village", "The Ponds", "Baker Farm", "Higher Laws", "Brute Neighbors",
                  "House-Warming", "Former Inhabitants and Winter Visitors", "Winter Animals", "The Pond in Winter",
                  "Spring", "Conclusion")],
              H("ON THE DUTY OF CIVIL DISOBEDIENCE", "On the Duty of Civil Disobedience"),
          ], split={"replace": (("neighbors up.\"_\n\n\n\n\nWALDEN\n", "neighbors up.\"_\n"), ("walden_pond_map\n", ""),
                              ("\nTHE END\n", "\n"))}),
]
