
-- Run this against your MAIN database (upwork_main) if the table already exists
ALTER TABLE jobs_selected
ADD COLUMN IF NOT EXISTS viability TEXT DEFAULT 'Yes';
