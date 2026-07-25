// ============================================================
// config/db.js
// Sets up and exports a single shared PostgreSQL connection pool.
// Every model imports this pool instead of opening its own
// connection — pooling lets many requests share a small number
// of real database connections efficiently.
// ============================================================

require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_DATABASE,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

// Fail loudly (but don't crash silently) if PostgreSQL is unreachable.
pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

// Quick startup check so connection problems are obvious immediately.
pool.query('SELECT NOW()')
  .then(() => console.log('✅ Connected to PostgreSQL database:', process.env.DB_DATABASE))
  .catch((err) => console.error('❌ Could not connect to PostgreSQL:', err.message));

module.exports = pool;
