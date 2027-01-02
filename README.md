# Bookoleaf

[![Tests](https://github.com/Mohan1503/bookwise/actions/workflows/tests.yml/badge.svg)](https://github.com/Mohan1503/bookwise/actions/workflows/tests.yml)

An online library where readers sign in, read books in the browser and ask an AI
questions that are answered **from the book's own text, with page references**.

**[Open the live site](https://bookoleaf.vercel.app)**

![Bookoleaf home page](docs/screenshots/home.webp)

## What it does

- **Read in the browser:** a two-page PDF reader with bookmarks, highlights, listen
  mode, light, sepia and night themes, and nature backgrounds. It reopens at your page.
- **Ask the AI Reader:** summaries, key ideas and questions about a book. Answers cite
  the pages they came from.
- **Study help in the reader:** explain or translate a selected sentence into Telugu,
  summarise a chapter, or take a quiz on it.
- **Famous novels:** 20 public-domain classics, from Sherlock Holmes to Dracula, set as clean pages with a chapter list.
- **Stories from India:** 10 collections with 255 public-domain stories to read or listen to, with pages that turn like paper.
- **Kids mode:** stories as picture cards with large text, reading aloud and a star at the end.
- **Reading habit:** a daily streak, an activity calendar and a yearly goal.
- **Catalogue:** search, categories and a wishlist.
- **Search engines and link previews:** each build writes a page for every book, a sitemap and
  `robots.txt` (see `bookwise-frontend/site-pages.js`). New books are included at the next deploy.
- **My books:** readers can add their own PDFs and read them in the same reader. The files stay in the browser
  (IndexedDB) and are never uploaded, unless the reader chooses to contribute one. Asking the AI about a selection sends only that text and a little around it.
- **Requests and contributions:** readers can ask for a book, share an idea, or send a book of their own
  with its PDF and cover. An admin replies, and accepted books name their contributor.
- **Admin portal:** a protected area to manage books, covers, PDFs, authors,
  categories and reading backgrounds.

Everything is free. Books that can't be read here are listed as recommendations, with links
to find a copy in a library or bookshop.

| Reader | Stories |
|---|---|
| ![Two-page reader with a lake background](docs/screenshots/reader.webp) | ![Illustrated story covers](docs/screenshots/stories.webp) |
| **Streak and goal** | **Dark mode** |
| ![Profile with streak and activity calendar](docs/screenshots/profile.webp) | ![Catalogue in dark mode](docs/screenshots/explore-dark.webp) |

**Kids mode**

![A story card in Kids mode: a monkey and a crocodile by a river](docs/screenshots/kids-mode.webp)

## How it is built

```mermaid
flowchart LR
  Reader([Reader]) --> Web["React + Vite<br/>(Vercel)"]
  Web -->|REST, streamed AI answers| API["FastAPI<br/>(Render)"]
  API --> DB[("PostgreSQL + pgvector<br/>(Neon)")]
  API --> Files[("Private PDFs and covers<br/>(Filebase, S3)")]
  API --> LLM["Claude or Groq"]
```

| Part | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, PDF.js |
| Backend | FastAPI, SQLAlchemy 2, Alembic, Pydantic |
| Database | PostgreSQL with pgvector |
| AI search | Local embeddings (fastembed), vector search and full-text search |
| Tests | pytest, ESLint, GitHub Actions |

### How the AI Reader answers a question

1. **Prepare:** a book's PDF is split into passages of about 280 words that keep their
   page numbers. A small model on the server turns each one into a vector.
2. **Rewrite:** the question becomes a few search phrases, so follow-ups such as
   "what happens next?" still work.
3. **Search:** vector search finds passages with a similar meaning, and full-text
   search adds exact word matches.
4. **Answer:** only those passages go to the language model. The answer streams back
   with links to the pages it used.

The AI Reader keeps to the chosen book. Books without full text aren't offered, and
questions about anything else are politely turned down.

### Decisions worth knowing

- **pgvector instead of a separate vector database:** vectors sit beside the books, so
  there is one database to run, and deleting a book deletes its passages.
- **Embeddings run on the server:** searching costs nothing per question. Indexing uses
  about 410 MB, which fits a 512 MB server.
- **The database enforces the rules:** unique constraints stop two saves arriving
  together from creating duplicate progress or wishlist rows.
- **Files stay private:** PDFs are only sent through the API. Visitors can open public-domain books; the site lets them
  try one, then asks them to join.

## Run it locally

You need Python 3.14 and Node 22 (the versions the tests use), plus a PostgreSQL database with pgvector (a free
[Neon](https://neon.tech) database works).

**Backend** (PowerShell):

```powershell
cd bookwise-backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env    # then set DATABASE_URL and AUTH_SECRET_KEY
python -m alembic upgrade head
python -m uvicorn app.main:app --reload
```

**Frontend**, in a second terminal:

```powershell
cd bookwise-frontend
npm install
npm run dev
```

Open http://localhost:5173. The API documentation is at http://127.0.0.1:8000/docs.
A new database has no books yet: create an admin with
`python -m app.scripts.create_superadmin`, then add books at `/admin/login`.
AI answers also need an `ANTHROPIC_API_KEY` or `GROQ_API_KEY`.

## Tests

```powershell
cd bookwise-backend
python -m pytest
```

```powershell
cd bookwise-frontend
npm run lint
npm run build
```

GitHub runs all of these on every push to `main` and every pull request. It also applies
every database migration to a new PostgreSQL database.

## Project layout

```text
bookwise-backend/    API, AI search, database models, migrations and tests
bookwise-frontend/   React app: library, readers, profile and admin portal
docs/screenshots/    Images used in this README
```

More detail: [backend guide](bookwise-backend/README.md) ·
[frontend guide](bookwise-frontend/README.md) ·
[photo credits](bookwise-frontend/src/assets/backgrounds/CREDITS.md)

## Planned next

- Frontend tests
