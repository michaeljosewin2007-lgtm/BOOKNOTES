-- ============================================================
-- Book Notes & Review App — PostgreSQL Schema
-- ============================================================
-- Run this once to create the database and table structure.
-- Usage:
--   createdb book_notes
--   psql -d book_notes -f database/schema.sql
-- ============================================================

-- Enable case-insensitive text search helper (optional, safe if already installed)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

DROP TABLE IF EXISTS books CASCADE;

CREATE TABLE books (
    id              SERIAL PRIMARY KEY,
    title           VARCHAR(255) NOT NULL,
    author          VARCHAR(255) NOT NULL,
    isbn            VARCHAR(30)  NOT NULL,
    rating          INTEGER      NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review          TEXT,
    notes           TEXT,
    date_read       DATE         NOT NULL,
    cover_url       TEXT,
    genre           VARCHAR(100),
    status          VARCHAR(20)  DEFAULT 'finished' CHECK (status IN ('finished', 'reading', 'want_to_read')),
    is_favorite     BOOLEAN      DEFAULT FALSE,
    created_at      TIMESTAMP    DEFAULT NOW(),
    updated_at      TIMESTAMP    DEFAULT NOW()
);

-- Speed up search & sort queries
CREATE INDEX idx_books_title       ON books (title);
CREATE INDEX idx_books_author      ON books (author);
CREATE INDEX idx_books_rating      ON books (rating);
CREATE INDEX idx_books_date_read   ON books (date_read);
CREATE INDEX idx_books_title_trgm  ON books USING gin (title gin_trgm_ops);
CREATE INDEX idx_books_author_trgm ON books USING gin (author gin_trgm_ops);

-- Automatically bump updated_at on every UPDATE
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_books_updated_at
BEFORE UPDATE ON books
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- Sample seed data (optional — comment out if not wanted)
-- ============================================================
INSERT INTO books (title, author, isbn, rating, review, notes, date_read, cover_url, genre, status, is_favorite)
VALUES
('Man''s Search for Meaning', 'Viktor E. Frankl', '9780807014295', 5,
 'A short, devastating, and ultimately hopeful account of survival and purpose.',
 'Logotherapy: meaning can be found in work, love, and suffering. "He who has a why to live can bear almost any how."',
 '2024-01-12', 'https://covers.openlibrary.org/b/isbn/9780807014295-L.jpg', 'Philosophy', 'finished', TRUE),

('Sapiens', 'Yuval Noah Harari', '9780062316097', 4,
 'Sweeping and occasionally overreaching, but a genuinely fresh way to look at human history.',
 'Shared myths (money, nations, religion) are what let strangers cooperate at scale.',
 '2024-03-02', 'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg', 'History', 'finished', FALSE),

('Deep Work', 'Cal Newport', '9781455586691', 4,
 'Practical and a little repetitive, but changed how I block my calendar.',
 'Shallow work crowds out deep work by default — you have to defend focus time deliberately.',
 '2024-05-20', 'https://covers.openlibrary.org/b/isbn/9781455586691-L.jpg', 'Productivity', 'finished', FALSE);
