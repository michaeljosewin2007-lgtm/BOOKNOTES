// ============================================================
// models/bookModel.js
// All raw SQL for the `books` table lives here. Controllers call
// these functions instead of writing SQL directly — this keeps
// database logic in one place and makes it easy to test or swap
// the storage layer later.
// ============================================================

const pool = require('../config/db');

// Whitelist of columns that are safe to sort by. Never interpolate
// user input directly into an ORDER BY clause — always map through
// a whitelist like this to prevent SQL injection.
const SORT_MAP = {
  newest: 'created_at DESC',
  oldest: 'created_at ASC',
  rating_high: 'rating DESC, title ASC',
  rating_low: 'rating ASC, title ASC',
  title_az: 'title ASC',
  title_za: 'title DESC',
  author: 'author ASC, title ASC',
  date_read: 'date_read DESC',
};

/**
 * Fetch books with optional search + sort + pagination.
 */
async function getAllBooks({ search = '', sort = 'newest', page = 1, perPage = 9 } = {}) {
  const orderBy = SORT_MAP[sort] || SORT_MAP.newest;
  const offset = (page - 1) * perPage;

  const values = [];
  let where = '';

  if (search && search.trim() !== '') {
    values.push(`%${search.trim()}%`);
    where = `WHERE title ILIKE $1 OR author ILIKE $1 OR isbn ILIKE $1`;
  }

  const countQuery = `SELECT COUNT(*)::int AS total FROM books ${where}`;
  const countResult = await pool.query(countQuery, values);
  const total = countResult.rows[0].total;

  const dataValues = [...values, perPage, offset];
  const limitPlaceholder = `$${values.length + 1}`;
  const offsetPlaceholder = `$${values.length + 2}`;

  const dataQuery = `
    SELECT * FROM books
    ${where}
    ORDER BY ${orderBy}
    LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}
  `;
  const dataResult = await pool.query(dataQuery, dataValues);

  return {
    books: dataResult.rows,
    total,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

async function getBookById(id) {
  const result = await pool.query('SELECT * FROM books WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function createBook(data) {
  const {
    title, author, isbn, rating, review, notes,
    date_read, cover_url, genre, status, is_favorite,
  } = data;

  const result = await pool.query(
    `INSERT INTO books
      (title, author, isbn, rating, review, notes, date_read, cover_url, genre, status, is_favorite)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     RETURNING *`,
    [title, author, isbn, rating, review, notes, date_read, cover_url,
      genre || null, status || 'finished', is_favorite || false]
  );
  return result.rows[0];
}

async function updateBook(id, data) {
  const {
    title, author, isbn, rating, review, notes,
    date_read, cover_url, genre, status, is_favorite,
  } = data;

  const result = await pool.query(
    `UPDATE books SET
      title = $1, author = $2, isbn = $3, rating = $4, review = $5,
      notes = $6, date_read = $7, cover_url = $8, genre = $9,
      status = $10, is_favorite = $11
     WHERE id = $12
     RETURNING *`,
    [title, author, isbn, rating, review, notes, date_read, cover_url,
      genre || null, status || 'finished', is_favorite || false, id]
  );
  return result.rows[0] || null;
}

async function toggleFavorite(id) {
  const result = await pool.query(
    `UPDATE books SET is_favorite = NOT is_favorite WHERE id = $1 RETURNING *`,
    [id]
  );
  return result.rows[0] || null;
}

async function deleteBook(id) {
  const result = await pool.query('DELETE FROM books WHERE id = $1 RETURNING id', [id]);
  return result.rows[0] || null;
}

/**
 * Aggregate numbers for the homepage statistics dashboard.
 */
async function getStats() {
  const totalsQuery = pool.query(`
    SELECT
      COUNT(*)::int AS total_books,
      COALESCE(ROUND(AVG(rating)::numeric, 2), 0) AS average_rating,
      COUNT(*) FILTER (WHERE date_part('year', date_read) = date_part('year', CURRENT_DATE))::int AS books_this_year
    FROM books
  `);

  const topBookQuery = pool.query(`
    SELECT title, author, rating FROM books
    ORDER BY rating DESC, created_at DESC
    LIMIT 1
  `);

  const recentQuery = pool.query(`
    SELECT title, author, created_at FROM books
    ORDER BY created_at DESC
    LIMIT 1
  `);

  const [totals, topBook, recent] = await Promise.all([totalsQuery, topBookQuery, recentQuery]);

  return {
    totalBooks: totals.rows[0].total_books,
    averageRating: totals.rows[0].average_rating,
    booksThisYear: totals.rows[0].books_this_year,
    topBook: topBook.rows[0] || null,
    recentBook: recent.rows[0] || null,
  };
}

module.exports = {
  getAllBooks,
  getBookById,
  createBook,
  updateBook,
  toggleFavorite,
  deleteBook,
  getStats,
  SORT_MAP,
};
