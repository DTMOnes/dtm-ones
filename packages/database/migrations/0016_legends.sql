-- Legends: retired Players shown on the landing's Legends page, apart from the
-- roster. Staff load them like a Player; these columns hold what only a Legend has.
-- Additive and idempotent.
-- Run with: pnpm db:migrate migrations/0016_legends.sql

BEGIN;

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS is_legend boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS dtm_from integer,
  ADD COLUMN IF NOT EXISTS dtm_to integer,
  ADD COLUMN IF NOT EXISTS retired_year integer,
  ADD COLUMN IF NOT EXISTS legend_highlight text,
  ADD COLUMN IF NOT EXISTS legend_order integer NOT NULL DEFAULT 0;

ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_legend_players_only;
ALTER TABLE clients
  ADD CONSTRAINT clients_legend_players_only CHECK (kind = 'player' OR NOT is_legend);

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
    clients.legend_order
  FROM clients
    LEFT JOIN categories ON clients.category_id = categories.id
  WHERE clients.visibility = 'public'::client_visibility AND clients.trashed_at IS NULL;

COMMIT;
