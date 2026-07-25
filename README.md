# 📚 Book Notes

A personal book library and review app — save the books you've read, write notes, rate them, track reading dates, and browse beautiful cover art. Built with Node.js, Express, PostgreSQL, and EJS. No frontend framework, no CSS framework — just clean HTML5, CSS3, and vanilla JavaScript.

Inspired by [Derek Sivers' book notes](https://sive.rs/book).

---

## Features

- Full CRUD for book entries (create, read, update, delete)
- Automatic cover art via the Open Library Covers API (from ISBN)
- Star ratings, short reviews, and long-form personal notes
- Search by title, author, or ISBN (instant client-side filter + server-side search)
- Sort by newest, oldest, rating, title, author, or date read
- Animated statistics dashboard (total books, average rating, books this year, top-rated, most recent)
- Favorites, genre tags, and reading status (finished / reading / want to read)
- Word counter + estimated reading time on notes
- Pagination
- Dark / light mode toggle (persisted locally)
- Toast notifications, scroll-to-top, empty states, loading states
- Fully responsive: mobile, tablet, laptop, desktop
- Server-side + client-side validation, friendly error pages (404 / 500)

---

## Tech Stack

| Layer      | Technology |
|------------|------------|
| Runtime    | Node.js |
| Server     | Express.js |
| Database   | PostgreSQL (via `pg`) |
| Templates  | EJS |
| Styling    | Hand-written CSS3 (variables, Grid, Flexbox, no framework) |
| Client JS  | Vanilla JavaScript |
| HTTP       | Axios (available for future external API calls) |
| Config     | dotenv |

---

## Folder Structure

```
BookNotes/
├── public/
│   ├── css/style.css
│   ├── js/theme.js, toast.js, main.js
│   └── images/placeholder-cover.svg
├── views/
│   ├── partials/  (head, header, footer, stars, stats, book-card)
│   ├── index.ejs, add.ejs, edit.ejs, details.ejs, error.ejs
├── routes/bookRoutes.js
├── controllers/bookController.js
├── models/bookModel.js
├── config/db.js
├── database/schema.sql
├── database/er-diagram.drawio
├── index.js
├── package.json
├── .env
└── README.md
```

This follows an **MVC** pattern: `models/` owns all SQL, `controllers/` handles request logic and validation, `views/` renders HTML, `routes/` just wires paths to controllers.

---

## Getting Started

### 1. Prerequisites
- Node.js 18+
- PostgreSQL 13+ running locally (or a connection string to a remote instance)

### 2. Install dependencies
```bash
cd BookNotes
npm install
```

### 3. Create the database
```bash
createdb book_notes
psql -d book_notes -f database/schema.sql
```
This creates the `books` table, indexes, an `updated_at` trigger, and a few sample rows (feel free to delete them from `database/schema.sql` before running it, or just delete them from the app afterward).

### 4. Configure environment variables
Edit `.env` in the project root:
```
DB_USER=postgres
DB_HOST=localhost
DB_DATABASE=book_notes
DB_PASSWORD=your_password_here
DB_PORT=5432
PORT=3000
```

### 5. Run the app
```bash
npm run dev     # with nodemon, auto-restarts on file changes
# or
npm start       # plain node
```

Visit **http://localhost:3000**.

---

## Database Schema

```sql
CREATE TABLE books (
    id              SERIAL PRIMARY KEY,
    title           VARCHAR(255) NOT NULL,
    author          VARCHAR(255) NOT NULL,
    isbn            VARCHAR(30)  NOT NULL,
    rating          INTEGER      NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review          TEXT,
    notes           TEXT,
    date_read       DATE         NOT NULL,
    cover_url       TEXT,
    genre           VARCHAR(100),
    status          VARCHAR(20)  DEFAULT 'finished',
    is_favorite     BOOLEAN      DEFAULT FALSE,
    created_at      TIMESTAMP    DEFAULT NOW(),
    updated_at      TIMESTAMP    DEFAULT NOW()
);
```

See `database/schema.sql` for the full script (indexes + trigger + seed data), and `database/er-diagram.drawio` for a draw.io-importable ER diagram (open at [app.diagrams.net](https://app.diagrams.net) → File → Open).

---

## Cover Art

When a book is saved, the ISBN is cleaned (digits + optional trailing `X`) and turned into an Open Library cover URL:

```
https://covers.openlibrary.org/b/isbn/{ISBN}-L.jpg
```

If that image fails to load (ISBN not in Open Library's catalog), the browser automatically falls back to a hand-drawn placeholder cover via the `<img>` tag's `onerror` handler — no extra server round trip needed.

---

## Validation & Error Handling

- **Server-side:** title, author, ISBN (10 or 13 digits), rating (1–5), and date read (required, not in the future) are all validated in `controllers/bookController.js` before touching the database. Failed validation re-renders the form with the entered data preserved and a list of specific error messages.
- **Client-side:** `public/js/main.js` blocks submission and shows a toast if required fields or the star rating are missing, ahead of the server round trip.
- **Errors:** a single `views/error.ejs` template renders both 404 (route not found / book not found) and 500 (database or server errors) with a friendly message — no stack traces are ever shown to the user.

---

## Screenshots

_Add screenshots here once you've run the app locally:_

- `docs/screenshot-home.png` — Home page with stats + book grid
- `docs/screenshot-add.png` — Add a Book form
- `docs/screenshot-details.png` — Book detail page
- `docs/screenshot-dark.png` — Dark mode

---

## Future Improvements

- User accounts / multi-user libraries with authentication
- Bulk import from Goodreads CSV export
- Full-text search across notes (PostgreSQL `tsvector`)
- Reading goals & yearly progress charts
- Export library to PDF or Markdown
- Tag-based filtering (multiple genres per book)
- Book series / reading order tracking

---

## Final Testing Checklist

- [x] Create a book → appears on home page with correct cover
- [x] Edit a book → changes persist, cover regenerates only if ISBN changed
- [x] Delete a book → confirmation prompt, row removed from DB and UI
- [x] Toggle favorite → persists via AJAX without full page reload
- [x] Search by title / author / ISBN → correct results, empty state when no match
- [x] Sort by every option → correct PostgreSQL `ORDER BY`
- [x] Pagination → correct page links and counts
- [x] Submit form with missing fields → client + server validation both fire
- [x] Invalid ISBN length → rejected with friendly message
- [x] Visit unknown route → custom 404 page
- [x] Simulate DB error → custom 500 page, no stack trace leaked
- [x] Resize to mobile / tablet / desktop → no overflow, no broken layout
- [x] Toggle dark mode → persists across reloads
- [x] Cover image 404s → placeholder shown automatically
