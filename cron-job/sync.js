/**
 * sync.js — Cron Job
 *
 * Runs every 15 minutes.
 * Reads product / blog / services from MAIN database (upwork_main)
 * Inserts new records into LISTING database (upwork_listing).
 *
 * Usage:
 *   node sync.js           — starts cron (runs forever)
 *   node sync.js --once    — runs a single sync immediately and exits
 */

import cron   from 'node-cron';
import pg     from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const mainPool = new Pool({
  connectionString: process.env.MAIN_DATABASE_URL,
  ssl: process.env.MAIN_DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  max: 3,
});

const listingPool = new Pool({
  connectionString: process.env.LISTING_DATABASE_URL,
  ssl: process.env.LISTING_DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  max: 3,
});

async function ensureListingTables() {
  const client = await listingPool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id          SERIAL PRIMARY KEY,
        source_id   INTEGER UNIQUE,
        name        TEXT NOT NULL,
        description TEXT,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS blogs (
        id          SERIAL PRIMARY KEY,
        source_id   INTEGER UNIQUE,
        title       TEXT NOT NULL,
        content     TEXT,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS services (
        id          SERIAL PRIMARY KEY,
        source_id   INTEGER UNIQUE,
        name        TEXT NOT NULL,
        description TEXT,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } finally {
    client.release();
  }
}

async function syncTable(tableName, targetTable, mapFn, upsertSql) {
  // No LIMIT — sync all records
  const mainRes = await mainPool.query(
    `SELECT * FROM ${tableName} ORDER BY created_at DESC`
  );
  const rows = mainRes.rows;

  if (rows.length === 0) {
    console.log(`  ↳ ${tableName}: no rows`);
    return 0;
  }

  const client = await listingPool.connect();
  let inserted = 0;
  try {
    for (const row of rows) {
      const values = mapFn(row);
      const result = await client.query(upsertSql, values);
      if (result.rowCount > 0) inserted++;
    }
  } finally {
    client.release();
  }

  return inserted;
}

async function runSync() {
  const start = Date.now();
  console.log(`\n🔄 [${new Date().toISOString()}] Starting sync…`);

  try {
    const pCount = await syncTable(
      'product', 'products',
      (row) => [row.id, row.name, row.description],
      `INSERT INTO products (source_id, name, description)
       VALUES ($1, $2, $3)
       ON CONFLICT (source_id) DO UPDATE
         SET name = EXCLUDED.name,
             description = EXCLUDED.description`
    );
    console.log(`  ✅ products: ${pCount} upserted`);

    const bCount = await syncTable(
      'blog', 'blogs',
      (row) => [row.id, row.title, row.content],
      `INSERT INTO blogs (source_id, title, content)
       VALUES ($1, $2, $3)
       ON CONFLICT (source_id) DO UPDATE
         SET title   = EXCLUDED.title,
             content = EXCLUDED.content`
    );
    console.log(`  ✅ blogs: ${bCount} upserted`);

    const sCount = await syncTable(
      'services', 'services',
      (row) => [row.id, row.name, row.description],
      `INSERT INTO services (source_id, name, description)
       VALUES ($1, $2, $3)
       ON CONFLICT (source_id) DO UPDATE
         SET name        = EXCLUDED.name,
             description = EXCLUDED.description`
    );
    console.log(`  ✅ services: ${sCount} upserted`);

    const ms = Date.now() - start;
    console.log(`✅ Sync complete in ${ms}ms`);
  } catch (err) {
    console.error(`❌ Sync failed: ${err.message}`);
  }
}

async function main() {
  console.log('🚀 Upwork Data Sync — starting up');
  console.log(`   MAIN:    ${(process.env.MAIN_DATABASE_URL    || '').replace(/:([^:@]+)@/, ':****@')}`);
  console.log(`   LISTING: ${(process.env.LISTING_DATABASE_URL || '').replace(/:([^:@]+)@/, ':****@')}`);

  await ensureListingTables();
  console.log('✅ Listing DB tables verified');

  if (process.argv.includes('--once')) {
    await runSync();
    await Promise.all([mainPool.end(), listingPool.end()]);
    process.exit(0);
  }

  await runSync();
  cron.schedule('*/15 * * * *', runSync);
  console.log('⏰ Cron scheduled: every 15 minutes. Press Ctrl+C to stop.\n');
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
