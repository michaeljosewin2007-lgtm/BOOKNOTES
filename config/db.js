// ============================================================
// config/db.js
// ============================================================

require("dotenv").config();
const { Pool } = require("pg");

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_DATABASE,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl:
    process.env.NODE_ENV === "production"
      ? { rejectUnauthorized: false }
      : false,
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err.message);
});

pool.query("SELECT NOW()")
  .then(() =>
    console.log(
      "✅ Connected to PostgreSQL database:",
      process.env.DB_DATABASE
    )
  )
  .catch((err) =>
    console.error("❌ Could not connect to PostgreSQL:", err.message)
  );

module.exports = pool;