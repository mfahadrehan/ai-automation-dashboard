-- ─────────────────────────────────────────────────────────────────────────────
-- migration_unique_constraints.sql
-- Run this ONCE against your existing main DB (upwork_main).
-- Safe to run even if tables already exist — uses IF NOT EXISTS guards.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. jobs_selected — job_id must already be UNIQUE (created with UNIQUE),
--    but add explicitly if missing:
ALTER TABLE jobs_selected
  ADD CONSTRAINT IF NOT EXISTS uq_jobs_selected_job_id UNIQUE (job_id);

-- 2. product — one product per job
ALTER TABLE product
  ADD CONSTRAINT IF NOT EXISTS uq_product_job_id UNIQUE (job_id);

-- 3. blog — one blog post per job
ALTER TABLE blog
  ADD CONSTRAINT IF NOT EXISTS uq_blog_job_id UNIQUE (job_id);

-- 4. services — one service entry per job
ALTER TABLE services
  ADD CONSTRAINT IF NOT EXISTS uq_services_job_id UNIQUE (job_id);

-- ─── Optional: clean up any duplicates BEFORE adding constraints ──────────────
-- Run these first if you get a "duplicate key" error on the ALTER above:

-- DELETE FROM product
--   WHERE id NOT IN (
--     SELECT MIN(id) FROM product GROUP BY job_id
--   );

-- DELETE FROM blog
--   WHERE id NOT IN (
--     SELECT MIN(id) FROM blog GROUP BY job_id
--   );

-- DELETE FROM services
--   WHERE id NOT IN (
--     SELECT MIN(id) FROM services GROUP BY job_id
--   );
