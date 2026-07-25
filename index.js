// ============================================================
// index.js
// Application entry point: configures Express, middleware,
// view engine, static assets, routes, and error handling.
// ============================================================

require('dotenv').config();
const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');

const bookRoutes = require('./routes/bookRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- View engine ----------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ---------- Middleware ----------
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Make the current path available to every view (for active nav states)
app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  next();
});

// ---------- Routes ----------
app.use('/', bookRoutes);

// ---------- 404 handler ----------
// Runs only if no route above matched.
app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Page Not Found',
    statusCode: 404,
    message: "The page you're looking for doesn't exist. It may have been moved or the link is out of date.",
  });
});

// ---------- Central error handler ----------
// Catches errors passed via next(err) from any route/controller,
// plus thrown errors in synchronous middleware.
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);

  // Distinguish common PostgreSQL error codes for friendlier messages.
  let message = 'Something went wrong on our end. Please try again.';
  if (err.code === '23505') message = 'That entry already exists.';
  if (err.code === '23502') message = 'A required field was missing.';
  if (err.code === 'ECONNREFUSED') message = 'Could not reach the database. Please try again shortly.';

  res.status(500).render('error', {
    title: 'Something Went Wrong',
    statusCode: 500,
    message,
  });
});

app.listen(PORT, () => {
  console.log(`📚 Book Notes running at http://localhost:${PORT}`);
});
