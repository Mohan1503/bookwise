"""Public-domain novels from Project Gutenberg, and how each one marks its chapters.

Every author and translator here died more than 60 years ago, or published before 1885,
so the books are out of copyright in India as well as in the United States.
"""
from __future__ import annotations

from dataclasses import dataclass, field

ROMAN = r"[IVXL]+"


@dataclass(frozen=True)
class Novel:
    gutenberg_id: int
    slug: str
    title: str
    author: tuple[str, str]  # slug, name
    year: int
    categories: tuple[str, ...]
    rating: float
    description: str
    chapters: int  # how many the splitter must find
    chapter: str  # regex for a chapter heading
    isbn: str | None = None  # an edition whose cover Open Library has
    split: dict = field(default_factory=dict)  # other options for split_chapters (or split_headings)
    headings: list | None = None  # name every heading instead of giving a `chapter` pattern
    credit: str | None = None  # for the title page, if it says more than the author's name


DOYLE = ("arthur-conan-doyle", "Arthur Conan Doyle")
STEVENSON = ("robert-louis-stevenson", "Robert Louis Stevenson")
VERNE = ("jules-verne", "Jules Verne")
DICKENS = ("charles-dickens", "Charles Dickens")

NOVELS = [
    Novel(1661, "the-adventures-of-sherlock-holmes", "The Adventures of Sherlock Holmes", DOYLE, 1892,
          ("mystery", "classics"), 4.3,
          "Twelve cases for the world's most famous detective. From a rooftop in Baker Street to a lonely country "
          "house, Sherlock Holmes and Dr Watson follow the smallest clues to the strangest answers.",
          12, rf"^{ROMAN}\. [A-Z]{{1,}}[A-Z’' -]", "9780192835086"),
    Novel(2852, "the-hound-of-the-baskervilles", "The Hound of the Baskervilles", DOYLE, 1902,
          ("mystery", "thriller", "classics"), 4.1,
          "A family curse, a sudden death and the footprints of a gigantic hound. Sherlock Holmes sends Watson to "
          "the misty moors of Devon to protect the last of the Baskervilles.",
          15, r"^Chapter \d+\.$", "9780140437867", {"title_below": True, "indented": True}),
    Novel(345, "dracula", "Dracula", ("bram-stoker", "Bram Stoker"), 1897,
          ("horror", "classics"), 4.0,
          "Jonathan Harker travels to a castle in Transylvania and finds that his host is not what he seems. Told in "
          "diaries and letters, this is the book that made the vampire famous.",
          27, rf"^CHAPTER {ROMAN}$", "9780553212716", {"title_below": True, "end": r"There's More to Follow|_There"}),
    Novel(84, "frankenstein", "Frankenstein", ("mary-shelley", "Mary Shelley"), 1818,
          ("horror", "science-fiction", "classics"), 3.9,
          "Victor Frankenstein discovers how to create life, then runs from what he has made. Mary Shelley was only "
          "eighteen when she began this story of ambition, loneliness and revenge.",
          28, r"^(?:Letter|Chapter) \d+$", "9780743487580"),
    Novel(43, "dr-jekyll-and-mr-hyde", "Dr. Jekyll and Mr. Hyde", STEVENSON, 1886,
          ("horror", "mystery", "classics"), 3.8,
          "Why has the respected Dr Jekyll left everything to the cruel Mr Hyde? A London lawyer looks for the answer "
          "in this short, chilling tale about the two sides of one man.",
          10, r"^(?:STORY OF THE DOOR|SEARCH FOR MR\. HYDE|DR\. JEKYLL WAS QUITE AT EASE|THE CAREW MURDER CASE"
              r"|INCIDENT OF THE LETTER|INCIDENT OF DR\. LANYON|INCIDENT AT THE WINDOW|THE LAST NIGHT"
              r"|DR\. LANYON’S NARRATIVE|HENRY JEKYLL’S FULL STATEMENT OF THE CASE)$", "9780553212778"),
    Novel(174, "the-picture-of-dorian-gray", "The Picture of Dorian Gray", ("oscar-wilde", "Oscar Wilde"), 1890,
          ("horror", "fiction", "classics"), 4.1,
          "Dorian Gray wishes that his portrait would grow old instead of him, and it does. As he stays young and "
          "beautiful, the hidden picture shows what he has really become.",
          21, rf"^(?:THE PREFACE|CHAPTER {ROMAN}\.)$", "9780141439570"),
    Novel(1260, "jane-eyre", "Jane Eyre", ("charlotte-bronte", "Charlotte Brontë"), 1847,
          ("romance", "classics"), 4.2,
          "An orphan with a mind of her own becomes a governess at Thornfield Hall and falls in love with its master, "
          "Mr Rochester. But someone is laughing behind a locked door upstairs.",
          38, rf"^CHAPTER {ROMAN}(?:—CONCLUSION)?$", "9780141441146"),
    Novel(768, "wuthering-heights", "Wuthering Heights", ("emily-bronte", "Emily Brontë"), 1847,
          ("romance", "classics"), 3.9,
          "Heathcliff and Catherine grow up together on the wild Yorkshire moors. When she marries another man, his "
          "love turns into a revenge that reaches the next generation.",
          34, rf"^CHAPTER {ROMAN}$", "9780141439556"),
    Novel(103, "around-the-world-in-eighty-days", "Around the World in Eighty Days", VERNE, 1873,
          ("adventure", "classics"), 3.9,
          "Phileas Fogg bets his fortune that he can circle the globe in eighty days. With his servant Passepartout he "
          "races by train, steamer and elephant, including a daring rescue in India.",
          37, rf"^CHAPTER {ROMAN}\.$", "9780140449068", {"title_below": True}),
    Novel(164, "twenty-thousand-leagues-under-the-sea", "Twenty Thousand Leagues Under the Sea", VERNE, 1870,
          ("adventure", "science-fiction", "classics"), 3.9,
          "Hunting a sea monster, Professor Aronnax is captured by the mysterious Captain Nemo and taken aboard the "
          "Nautilus, a submarine far ahead of its time, to see the wonders of the deep.",
          46, rf"^CHAPTER {ROMAN}$", "9780140367218",
          {"title_below": True, "part": r"^PART (?:ONE|TWO)$"}),
    Novel(215, "the-call-of-the-wild", "The Call of the Wild", ("jack-london", "Jack London"), 1903,
          ("adventure", "classics"), 3.9,
          "Buck, a family dog stolen from sunny California, is sold to pull sleds in the frozen north. To survive he "
          "must learn the law of the wild, and in the end he hears it calling.",
          7, rf"^Chapter {ROMAN}\. ", "9780486264721"),
    Novel(36, "the-war-of-the-worlds", "The War of the Worlds", ("h-g-wells", "H. G. Wells"), 1898,
          ("science-fiction", "classics"), 3.8,
          "Strange cylinders fall from Mars onto the quiet English countryside. As the Martians march on London, one "
          "man tries to stay alive and find his wife in the first great alien invasion story.",
          27, rf"^{ROMAN}\.$", "9780141441030", {"title_below": True, "part": r"^BOOK (?:ONE|TWO)$"}),
    Novel(11, "alices-adventures-in-wonderland", "Alice's Adventures in Wonderland",
          ("lewis-carroll", "Lewis Carroll"), 1865, ("childrens", "fantasy", "classics"), 4.0,
          "Alice follows a White Rabbit down a hole and lands in a world where cats vanish, tea parties never end and "
          "the Queen of Hearts shouts \"Off with their heads!\"",
          12, rf"^CHAPTER {ROMAN}\.$", "9780486275437", {"title_below": True}),
    Novel(113, "the-secret-garden", "The Secret Garden", ("frances-hodgson-burnett", "Frances Hodgson Burnett"),
          1911, ("childrens", "classics"), 4.2,
          "Sent from India to a gloomy house in Yorkshire, lonely Mary Lennox finds the key to a garden that has been "
          "locked for ten years. Bringing it back to life changes everyone around her.",
          27, rf"^CHAPTER {ROMAN}\.?$", "9780064401883", {"title_below": True}),
    Novel(45, "anne-of-green-gables", "Anne of Green Gables", ("l-m-montgomery", "L. M. Montgomery"), 1908,
          ("childrens", "fiction", "classics"), 4.3,
          "The Cuthberts asked for a boy to help on the farm. They got Anne Shirley: red-haired, talkative and full of "
          "imagination, and Green Gables is never quiet again.",
          38, rf"^CHAPTER {ROMAN}\. ", "9780553213133", {"opening_capitals": True}),
    Novel(74, "the-adventures-of-tom-sawyer", "The Adventures of Tom Sawyer", ("mark-twain", "Mark Twain"), 1876,
          ("childrens", "adventure", "classics"), 3.9,
          "Tom Sawyer would rather do anything than school or chores. With Huck Finn he sees a murder in a graveyard, "
          "runs away to be a pirate and hunts for buried treasure.",
          36, rf"^(?:CHAPTER {ROMAN}|CONCLUSION)$", "9780143039563"),
    Novel(1400, "great-expectations", "Great Expectations", DICKENS, 1861,
          ("fiction", "classics"), 3.8,
          "Pip, a poor orphan, helps an escaped convict and later receives a fortune from someone unknown. He goes to "
          "London to become a gentleman and learns what really matters.",
          59, rf"^Chapter {ROMAN}\.$", "9780141439563"),
    Novel(98, "a-tale-of-two-cities", "A Tale of Two Cities", DICKENS, 1859,
          ("fiction", "classics"), 3.9,
          "London and Paris in the years of the French Revolution. Two men who look alike love the same woman, and one "
          "of them will make an extraordinary sacrifice.",
          45, rf"^CHAPTER {ROMAN}\.$", "9780141439600",
          {"title_below": True, "part": r"^Book the (?:First|Second|Third)--"}),
    Novel(46, "a-christmas-carol", "A Christmas Carol", DICKENS, 1843,
          ("fiction", "classics"), 4.1,
          "On Christmas Eve the miser Ebenezer Scrooge is visited by the ghost of his old partner and by three spirits, "
          "who show him his past, his present and what is still to come.",
          5, rf"^STAVE {ROMAN}: ", "9780140439052", {"opening_capitals": True}),
    Novel(17455, "the-poison-tree", "The Poison Tree", ("bankim-chandra-chatterjee", "Bankim Chandra Chatterjee"),
          1873, ("indian-literature", "fiction", "classics"), 3.9,
          "Nagendra, a wealthy landowner in Bengal, brings home the young widow Kunda and slowly falls in love with "
          "her, planting a poison tree in a happy marriage. By the author of Vande Mataram.",
          40, rf"^CHAPTER {ROMAN}\.$", None,
          {"title_below": True, "start": r"^GLOSSARY OF HINDU WORDS", "end": r"^GLOSSARY OF HINDU WORDS"}),
]
