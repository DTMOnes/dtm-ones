-- Legends: an image next to the About text on the Legend's profile, and a Legend's
-- Last club is never Current (they are retired).
-- Additive and idempotent.
-- Run with: pnpm db:migrate migrations/0017_legend_about_image.sql

BEGIN;

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS about_image_url text,
  ADD COLUMN IF NOT EXISTS about_image_key text;

UPDATE client_career_entries SET is_current = false
WHERE is_current AND client_id IN (SELECT id FROM clients WHERE is_legend);

-- New view columns go last so CREATE OR REPLACE keeps existing grants.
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
    ) AS last_club_current,
    clients.dtm_argentina,
    clients.card_stats,
    clients.is_legend,
    clients.dtm_from,
    clients.dtm_to,
    clients.retired_year,
    clients.legend_highlight,
    clients.legend_order,
    clients.about_image_url
  FROM clients
    LEFT JOIN categories ON clients.category_id = categories.id
  WHERE clients.visibility = 'public'::client_visibility AND clients.trashed_at IS NULL;

COMMIT;
