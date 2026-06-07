// ─────────────────────────────────────────────────────────────────────────────
// DATABASE FIXES — drop-in replacements for database.js
// Replace: createTables(), saveProduct(), saveBlog(), saveService()
// ─────────────────────────────────────────────────────────────────────────────

// ── 1. createTables() — add UNIQUE constraints ────────────────────────────────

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
    console.log('✅ Tables created/verified');
  } finally {
    client.release();
  }
}

// ── 2. saveProduct() — ON CONFLICT (job_id) DO UPDATE ────────────────────────

async saveProduct(jobId, name, description) {
  const result = await this.query(
    `INSERT INTO product (job_id, name, description)
     VALUES ($1, $2, $3)
     ON CONFLICT (job_id) DO UPDATE
       SET name        = EXCLUDED.name,
           description = EXCLUDED.description
     RETURNING *`,
    [jobId, name, description]
  );
  return result.rows[0];
}

// ── 3. saveBlog() — ON CONFLICT (job_id) DO UPDATE ───────────────────────────

async saveBlog(jobId, title, content) {
  const result = await this.query(
    `INSERT INTO blog (job_id, title, content)
     VALUES ($1, $2, $3)
     ON CONFLICT (job_id) DO UPDATE
       SET title   = EXCLUDED.title,
           content = EXCLUDED.content
     RETURNING *`,
    [jobId, title, content]
  );
  return result.rows[0];
}

// ── 4. saveService() — ON CONFLICT (job_id) DO UPDATE ────────────────────────

async saveService(jobId, name, description) {
  const result = await this.query(
    `INSERT INTO services (job_id, name, description)
     VALUES ($1, $2, $3)
     ON CONFLICT (job_id) DO UPDATE
       SET name        = EXCLUDED.name,
           description = EXCLUDED.description
     RETURNING *`,
    [jobId, name, description]
  );
  return result.rows[0];
}
