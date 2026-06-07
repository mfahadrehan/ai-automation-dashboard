/**
 * db.js  – Listing Website Database
 * Connects to upwork_listing (separate from upwork_main).
 * Data is synced here via the cron job.
 */

import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error('❌ DATABASE_URL is not set. Check listing-website/.env — must point to upwork_listing.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

// Create tables with source_id UNIQUE NOT NULL (required for ON CONFLICT upserts)
async function init() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id          SERIAL PRIMARY KEY,
        source_id   INTEGER UNIQUE NOT NULL,
        name        TEXT NOT NULL,
        description TEXT,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS blogs (
        id          SERIAL PRIMARY KEY,
        source_id   INTEGER UNIQUE NOT NULL,
        title       TEXT NOT NULL,
        content     TEXT,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS services (
        id          SERIAL PRIMARY KEY,
        source_id   INTEGER UNIQUE NOT NULL,
        name        TEXT NOT NULL,
        description TEXT,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Listing DB tables ready (source_id UNIQUE enforced)');
  } finally {
    client.release();
  }
}

init().catch(err => {
  console.error('❌ DB init failed:', err.message);
  process.exit(1);
});

export async function getProducts(limit = 50) {
  const res = await pool.query(
    'SELECT * FROM products ORDER BY created_at DESC LIMIT $1',
    [limit]
  );
  return res.rows;
}

export async function getBlogs(limit = 50) {
  const res = await pool.query(
    'SELECT * FROM blogs ORDER BY created_at DESC LIMIT $1',
    [limit]
  );
  return res.rows;
}

export async function getServices(limit = 50) {
  const res = await pool.query(
    'SELECT * FROM services ORDER BY created_at DESC LIMIT $1',
    [limit]
  );
  return res.rows;
}

export { pool };
