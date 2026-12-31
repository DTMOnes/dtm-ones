-- Contact Test: when Staff last opened each conversation, so the dashboard chat can mark
-- the person's messages that arrived since with a "new messages" line. Only the dashboard
-- uses it; the landing's functions don't read or change it.
--
-- Existing conversations count as read up to now, so nothing old shows as new. That
-- happens only when the column is created: running the file again changes nothing.
-- Run with: pnpm db:migrate migrations/0021_contact_thread_staff_read.sql

BEGIN;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'contact_threads'
      AND column_name = 'staff_read_at'
  ) THEN
    ALTER TABLE contact_threads ADD COLUMN staff_read_at timestamptz;
    UPDATE contact_threads SET staff_read_at = now();
  END IF;
END $$;

COMMIT;
