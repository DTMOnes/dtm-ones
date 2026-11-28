-- A Player's stints with a national team, shown on the profile above the clubs.
-- No to_year means ongoing ("Present"); at most one ongoing stint per Client.
-- Additive and idempotent. Run with: pnpm db:migrate migrations/0011_national_teams.sql

BEGIN;

CREATE TABLE IF NOT EXISTS client_national_teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  country_code text NOT NULL,
  team text NOT NULL,
  from_year integer NOT NULL,
  to_year integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT client_national_teams_years CHECK (to_year IS NULL OR to_year >= from_year)
);

CREATE UNIQUE INDEX IF NOT EXISTS client_national_teams_one_ongoing
  ON client_national_teams (client_id) WHERE to_year IS NULL;

CREATE OR REPLACE VIEW roster_national_teams AS
  SELECT client_national_teams.id,
    client_national_teams.client_id,
    client_national_teams.country_code,
    client_national_teams.team,
    client_national_teams.from_year,
    client_national_teams.to_year
  FROM client_national_teams
    JOIN clients ON client_national_teams.client_id = clients.id
  WHERE clients.visibility = 'public'::client_visibility AND clients.trashed_at IS NULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dtm_landing') THEN
    GRANT SELECT ON roster_national_teams TO dtm_landing;
  END IF;
END
$$;

COMMIT;
