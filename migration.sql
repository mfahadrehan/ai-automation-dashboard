-- Run this against upwork_main to apply all schema fixes

-- 1. Add viability column if missing
ALTER TABLE jobs_selected ADD COLUMN IF NOT EXISTS viability TEXT DEFAULT 'Yes';

-- 2. Ensure UNIQUE constraints exist (safe no-ops if already present)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'jobs_selected_job_id_key'
  ) THEN
    ALTER TABLE jobs_selected ADD CONSTRAINT jobs_selected_job_id_key UNIQUE (job_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'product_job_id_key'
  ) THEN
    ALTER TABLE product ADD CONSTRAINT product_job_id_key UNIQUE (job_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'blog_job_id_key'
  ) THEN
    ALTER TABLE blog ADD CONSTRAINT blog_job_id_key UNIQUE (job_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'services_job_id_key'
  ) THEN
    ALTER TABLE services ADD CONSTRAINT services_job_id_key UNIQUE (job_id);
  END IF;
END $$;

-- 3. Update all existing rows to have viability = 'Yes'
UPDATE jobs_selected SET viability = 'Yes' WHERE viability IS NULL;
