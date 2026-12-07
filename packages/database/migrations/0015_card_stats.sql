-- Card stats: Staff pick which season stats (up to four, in order) a Player's
-- roster card shows. Empty means the card's default four (Pts, Reb, Ast, FG%).
-- Additive and idempotent.
-- Run with: pnpm db:migrate migrations/0015_card_stats.sql

BEGIN;

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS card_stats text[] NOT NULL DEFAULT '{}';

-- New view column goes last so CREATE OR REPLACE keeps existing grants.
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
    clients.card_stats
  FROM clients
    LEFT JOIN categories ON clients.category_id = categories.id
  WHERE clients.visibility = 'public'::client_visibility AND clients.trashed_at IS NULL;

COMMIT;
