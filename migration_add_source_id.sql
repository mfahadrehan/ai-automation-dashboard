-- migration_add_source_id.sql
-- Run this against upwork_listing if the DB already exists and is missing source_id
-- Safe to run multiple times (IF NOT EXISTS guards)

-- products
ALTER TABLE products ADD COLUMN IF NOT EXISTS source_id INTEGER;
UPDATE products SET source_id = id WHERE source_id IS NULL;
ALTER TABLE products ALTER COLUMN source_id SET NOT NULL;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'products_source_id_key'
  ) THEN
    ALTER TABLE products ADD CONSTRAINT products_source_id_key UNIQUE (source_id);
  END IF;
END $$;

-- blogs
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS source_id INTEGER;
UPDATE blogs SET source_id = id WHERE source_id IS NULL;
ALTER TABLE blogs ALTER COLUMN source_id SET NOT NULL;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'blogs_source_id_key'
  ) THEN
    ALTER TABLE blogs ADD CONSTRAINT blogs_source_id_key UNIQUE (source_id);
  END IF;
END $$;

-- services
ALTER TABLE services ADD COLUMN IF NOT EXISTS source_id INTEGER;
UPDATE services SET source_id = id WHERE source_id IS NULL;
ALTER TABLE services ALTER COLUMN source_id SET NOT NULL;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'services_source_id_key'
  ) THEN
    ALTER TABLE services ADD CONSTRAINT services_source_id_key UNIQUE (source_id);
  END IF;
END $$;
