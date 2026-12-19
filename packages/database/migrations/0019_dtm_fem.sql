-- DTMones Fem: Staff picks which Players (women) show in the landing's DTMones Fem
-- tab, only there. Players only, and in one tab at most (not also DTM Argentina).
-- Additive and idempotent.
-- Run with: pnpm db:migrate migrations/0019_dtm_fem.sql

BEGIN;

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS dtm_fem boolean NOT NULL DEFAULT false;

DO $$ BEGIN
  ALTER TABLE clients ADD CONSTRAINT clients_dtm_fem_players_only
    CHECK (kind = 'player' OR NOT dtm_fem);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE clients ADD CONSTRAINT clients_one_roster_tab
    CHECK (NOT (dtm_argentina AND dtm_fem));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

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
    clients.card_stats,
    clients.is_legend,
    clients.dtm_from,
    clients.dtm_to,
    clients.retired_year,
    clients.legend_highlight,
    clients.legend_order,
    clients.about_image_url,
    clients.dtm_fem
  FROM clients
    LEFT JOIN categories ON clients.category_id = categories.id
  WHERE clients.visibility = 'public'::client_visibility AND clients.trashed_at IS NULL;

COMMIT;
