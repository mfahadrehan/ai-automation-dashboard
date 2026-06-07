/**
 * database.js — PostgreSQL database layer (CommonJS)
 */

const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

class Database {
  constructor() {
    this.pool = null;
    this._connected = false;
  }

  async connect() {
    if (this._connected && this.pool) return;
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set. Configure it in .env or Settings.');
    }
    this.pool = new Pool({
      connectionString,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });
    const client = await this.pool.connect();
    client.release();
    this._connected = true;
    await this.createTables();
  }

  async disconnect() {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      this._connected = false;
    }
  }

  async query(sql, params = []) {
    if (!this._connected || !this.pool) await this.connect();
    return this.pool.query(sql, params);
  }

  async createTables() {
    const client = await this.pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS jobs_selected (
          id          SERIAL PRIMARY KEY,
          job_id      TEXT UNIQUE NOT NULL,
          title       TEXT,
          description TEXT,
          budget      INTEGER,
          viability   TEXT DEFAULT 'Yes',
          created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS product (
          id          SERIAL PRIMARY KEY,
          job_id      TEXT UNIQUE NOT NULL REFERENCES jobs_selected(job_id) ON DELETE CASCADE,
          name        TEXT,
          description TEXT,
          created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS blog (
          id          SERIAL PRIMARY KEY,
          job_id      TEXT UNIQUE NOT NULL REFERENCES jobs_selected(job_id) ON DELETE CASCADE,
          title       TEXT,
          content     TEXT,
          created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS services (
          id          SERIAL PRIMARY KEY,
          job_id      TEXT UNIQUE NOT NULL REFERENCES jobs_selected(job_id) ON DELETE CASCADE,
          name        TEXT,
          description TEXT,
          created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Migration: add viability column if it doesn't exist on older DBs
      await client.query(`
        ALTER TABLE jobs_selected ADD COLUMN IF NOT EXISTS viability TEXT DEFAULT 'Yes';
      `);

      console.log('✅ Tables created/verified');
    } finally {
      client.release();
    }
  }

  // ── Read methods ──────────────────────────────────────────────────────────

  async getSelectedJobs(limit = 20) {
    const res = await this.query(
      'SELECT * FROM jobs_selected ORDER BY created_at DESC LIMIT $1',
      [limit]
    );
    return res.rows;
  }

  async getProducts(limit = 20) {
    const res = await this.query(
      'SELECT * FROM product ORDER BY created_at DESC LIMIT $1',
      [limit]
    );
    return res.rows;
  }

  async getBlogs(limit = 20) {
    const res = await this.query(
      'SELECT * FROM blog ORDER BY created_at DESC LIMIT $1',
      [limit]
    );
    return res.rows;
  }

  async getServices(limit = 20) {
    const res = await this.query(
      'SELECT * FROM services ORDER BY created_at DESC LIMIT $1',
      [limit]
    );
    return res.rows;
  }

  async isJobProcessed(jobId) {
    const res = await this.query(
      'SELECT 1 FROM jobs_selected WHERE job_id = $1 LIMIT 1',
      [jobId]
    );
    return res.rows.length > 0;
  }

  // ── Write methods ─────────────────────────────────────────────────────────

  async saveSelectedJob({ job_id, title, description, budget }) {
    const res = await this.query(
      `INSERT INTO jobs_selected (job_id, title, description, budget, viability)
       VALUES ($1, $2, $3, $4, 'Yes')
       ON CONFLICT (job_id) DO UPDATE
         SET title       = EXCLUDED.title,
             description = EXCLUDED.description,
             budget      = EXCLUDED.budget,
             viability   = 'Yes'
       RETURNING *`,
      [job_id, title, description, budget]
    );
    return res.rows[0];
  }

  async saveProduct(jobId, name, description) {
    const res = await this.query(
      `INSERT INTO product (job_id, name, description)
       VALUES ($1, $2, $3)
       ON CONFLICT (job_id) DO UPDATE
         SET name        = EXCLUDED.name,
             description = EXCLUDED.description
       RETURNING *`,
      [jobId, name, description]
    );
    return res.rows[0];
  }

  async saveBlog(jobId, title, content) {
    const res = await this.query(
      `INSERT INTO blog (job_id, title, content)
       VALUES ($1, $2, $3)
       ON CONFLICT (job_id) DO UPDATE
         SET title   = EXCLUDED.title,
             content = EXCLUDED.content
       RETURNING *`,
      [jobId, title, content]
    );
    return res.rows[0];
  }

  async saveService(jobId, name, description) {
    const res = await this.query(
      `INSERT INTO services (job_id, name, description)
       VALUES ($1, $2, $3)
       ON CONFLICT (job_id) DO UPDATE
         SET name        = EXCLUDED.name,
             description = EXCLUDED.description
       RETURNING *`,
      [jobId, name, description]
    );
    return res.rows[0];
  }
}

const db = new Database();
module.exports = { db, Database };
