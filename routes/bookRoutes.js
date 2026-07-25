// ============================================================
// routes/bookRoutes.js
// Maps URLs + HTTP verbs to controller functions. No business
// logic lives here — routes just wire paths to handlers.
// ============================================================

const express = require('express');
const router = express.Router();
const bookController = require('../controllers/bookController');

// Home — list, search, sort, paginate
router.get('/', bookController.listBooks);

// Add
router.get('/books/add', bookController.showAddForm);
router.post('/books/add', bookController.createBook);

// Edit
router.get('/books/:id/edit', bookController.showEditForm);
router.post('/books/:id/edit', bookController.updateBook);

// Details
router.get('/books/:id', bookController.showBookDetails);

// Delete (AJAX)
router.delete('/books/:id', bookController.deleteBook);

// Favorite toggle (AJAX)
router.post('/books/:id/favorite', bookController.toggleFavorite);

module.exports = router;
