// ============================================================
// controllers/bookController.js
// Handles the request/response cycle for every book-related route:
// validates input, talks to the model layer, generates cover URLs
// via the Open Library Covers API, and renders the right view.
// ============================================================

const bookModel = require('../models/bookModel');

const PLACEHOLDER_COVER = '/images/placeholder-cover.svg';
const PER_PAGE = 9;

/**
 * Builds an Open Library cover URL from an ISBN.
 * We don't verify the image actually exists server-side (that would
 * mean an extra HTTP round trip per book) — instead the <img> tag's
 * onerror handler in the browser swaps in the placeholder if the
 * cover 404s. This keeps page loads fast.
 */
function buildCoverUrl(isbn) {
  const cleanIsbn = (isbn || '').replace(/[^0-9Xx]/g, '');
  if (!cleanIsbn) return PLACEHOLDER_COVER;
  return `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-L.jpg`;
}

/**
 * Shared validation for create/update. Returns an array of
 * human-friendly error messages (empty array = valid).
 */
function validateBookInput(body) {
  const errors = [];

  if (!body.title || body.title.trim().length === 0) {
    errors.push('Title is required.');
  } else if (body.title.length > 255) {
    errors.push('Title must be under 255 characters.');
  }

  if (!body.author || body.author.trim().length === 0) {
    errors.push('Author is required.');
  }

  const cleanIsbn = (body.isbn || '').replace(/[^0-9Xx]/g, '');
  if (!body.isbn || body.isbn.trim().length === 0) {
    errors.push('ISBN is required.');
  } else if (cleanIsbn.length !== 10 && cleanIsbn.length !== 13) {
    errors.push('ISBN must be 10 or 13 digits (X allowed as the final check digit).');
  }

  const rating = parseInt(body.rating, 10);
  if (!body.rating || Number.isNaN(rating) || rating < 1 || rating > 5) {
    errors.push('Rating must be a number between 1 and 5.');
  }

  if (!body.date_read) {
    errors.push('Date read is required.');
  } else {
    const d = new Date(body.date_read);
    if (Number.isNaN(d.getTime())) {
      errors.push('Date read is not a valid date.');
    } else if (d > new Date()) {
      errors.push('Date read cannot be in the future.');
    }
  }

  return errors;
}

// ---------------- HOME / LIST ----------------

async function listBooks(req, res, next) {
  try {
    const search = req.query.q || '';
    const sort = req.query.sort || 'newest';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);

    const { books, total, totalPages } = await bookModel.getAllBooks({
      search, sort, page, perPage: PER_PAGE,
    });
    const stats = await bookModel.getStats();

    res.render('index', {
      books,
      stats,
      search,
      sort,
      page,
      totalPages,
      total,
      title: 'My Book Library',
    });
  } catch (err) {
    next(err);
  }
}

// ---------------- ADD ----------------

function showAddForm(req, res) {
  res.render('add', {
    title: 'Add a Book',
    errors: [],
    formData: {},
  });
}

async function createBook(req, res, next) {
  try {
    const errors = validateBookInput(req.body);
    if (errors.length > 0) {
      return res.status(400).render('add', {
        title: 'Add a Book',
        errors,
        formData: req.body,
      });
    }

    const cover_url = buildCoverUrl(req.body.isbn);

    await bookModel.createBook({
      title: req.body.title.trim(),
      author: req.body.author.trim(),
      isbn: req.body.isbn.trim(),
      rating: parseInt(req.body.rating, 10),
      review: (req.body.review || '').trim(),
      notes: (req.body.notes || '').trim(),
      date_read: req.body.date_read,
      cover_url,
      genre: (req.body.genre || '').trim(),
      status: req.body.status || 'finished',
      is_favorite: req.body.is_favorite === 'on',
    });

    res.redirect('/?added=1');
  } catch (err) {
    next(err);
  }
}

// ---------------- EDIT ----------------

async function showEditForm(req, res, next) {
  try {
    const book = await bookModel.getBookById(req.params.id);
    if (!book) {
      return res.status(404).render('error', {
        title: 'Book Not Found',
        statusCode: 404,
        message: "That book doesn't exist — it may already have been deleted.",
      });
    }
    res.render('edit', { title: 'Edit Book', book, errors: [] });
  } catch (err) {
    next(err);
  }
}

async function updateBook(req, res, next) {
  try {
    const errors = validateBookInput(req.body);
    const existing = await bookModel.getBookById(req.params.id);

    if (!existing) {
      return res.status(404).render('error', {
        title: 'Book Not Found',
        statusCode: 404,
        message: "That book doesn't exist — it may already have been deleted.",
      });
    }

    if (errors.length > 0) {
      return res.status(400).render('edit', {
        title: 'Edit Book',
        errors,
        book: { ...existing, ...req.body, id: req.params.id },
      });
    }

    // Regenerate the cover only if the ISBN actually changed.
    const cover_url = req.body.isbn.trim() === existing.isbn
      ? existing.cover_url
      : buildCoverUrl(req.body.isbn);

    await bookModel.updateBook(req.params.id, {
      title: req.body.title.trim(),
      author: req.body.author.trim(),
      isbn: req.body.isbn.trim(),
      rating: parseInt(req.body.rating, 10),
      review: (req.body.review || '').trim(),
      notes: (req.body.notes || '').trim(),
      date_read: req.body.date_read,
      cover_url,
      genre: (req.body.genre || '').trim(),
      status: req.body.status || 'finished',
      is_favorite: req.body.is_favorite === 'on',
    });

    res.redirect(`/books/${req.params.id}?updated=1`);
  } catch (err) {
    next(err);
  }
}

// ---------------- DETAILS ----------------

async function showBookDetails(req, res, next) {
  try {
    const book = await bookModel.getBookById(req.params.id);
    if (!book) {
      return res.status(404).render('error', {
        title: 'Book Not Found',
        statusCode: 404,
        message: "That book doesn't exist — it may already have been deleted.",
      });
    }
    res.render('details', { title: book.title, book });
  } catch (err) {
    next(err);
  }
}

// ---------------- DELETE ----------------

async function deleteBook(req, res, next) {
  try {
    const deleted = await bookModel.deleteBook(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }
    res.json({ success: true, id: deleted.id });
  } catch (err) {
    next(err);
  }
}

// ---------------- FAVORITE TOGGLE ----------------

async function toggleFavorite(req, res, next) {
  try {
    const book = await bookModel.toggleFavorite(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }
    res.json({ success: true, is_favorite: book.is_favorite });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listBooks,
  showAddForm,
  createBook,
  showEditForm,
  updateBook,
  showBookDetails,
  deleteBook,
  toggleFavorite,
};
