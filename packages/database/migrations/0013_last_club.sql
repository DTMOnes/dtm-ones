-- Career's "Last club": Staff marks one career entry per Client as the Last club;
-- is_current now means the Client still plays there (only the Last club can be).
-- clients.last_club and clients.league stay, as a copy the Last club block writes.
-- Additive and idempotent.
-- Run with: pnpm db:migrate migrations/0013_last_club.sql

BEGIN;

ALTER TABLE client_career_entries
  ADD COLUMN IF NOT EXISTS is_last boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS client_career_entries_one_last
  ON client_career_entries (client_id) WHERE is_last;

-- New view columns go last so CREATE OR REPLACE keeps existing grants.
CREATE OR REPLACE VIEW roster_career_entries AS
  SELECT client_career_entries.id,
    client_career_entries.client_id,
    client_career_entries.season,
    client_career_entries.club,
    client_career_entries.league,
    client_career_entries.country,
    client_career_entries.sort_order,
    client_career_entries.is_current,
    client_career_entries.is_last
  FROM client_career_entries
    JOIN clients ON client_career_entries.client_id = clients.id
  WHERE clients.visibility = 'public'::client_visibility AND clients.trashed_at IS NULL;

CREATE OR REPLACE VIEW roster AS
  SELECT clients.id,
    clients.kind,
    clients.name,
    clients.nationality,
    clients.last_club,
    clients.eurobasket_link,
    clients.visibility,
    clients.height_cm,
    clients.category_id,
    categories.name AS category_name,
    clients.presentation_image_url,
    clients.presentation_image_key,
    clients.created_at,
    clients.updated_at,
    clients.birth_date,
    clients.league,
    clients.bio,
    clients.strengths,
    clients.season_stats,
    clients.instagram_hashtag,
    clients.slug,
    EXISTS (
      SELECT 1 FROM client_career_entries
      WHERE client_career_entries.client_id = clients.id
        AND client_career_entries.is_last
        AND client_career_entries.is_current
    ) AS last_club_current
  FROM clients
    LEFT JOIN categories ON clients.category_id = categories.id
  WHERE clients.visibility = 'public'::client_visibility AND clients.trashed_at IS NULL;

COMMIT;
