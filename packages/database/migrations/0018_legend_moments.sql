-- Legends: "Moments" on the profile, each an image with a caption, alternating sides.
-- Additive and idempotent.
-- Run with: pnpm db:migrate migrations/0018_legend_moments.sql

BEGIN;

CREATE TABLE IF NOT EXISTS legend_moments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  image_key text,
  caption text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS legend_moments_client_id ON legend_moments (client_id);

CREATE OR REPLACE VIEW roster_legend_moments AS
  SELECT legend_moments.id,
    legend_moments.client_id,
    legend_moments.image_url,
    legend_moments.caption,
    legend_moments.sort_order,
    legend_moments.created_at
  FROM legend_moments
    JOIN clients ON legend_moments.client_id = clients.id
  WHERE clients.visibility = 'public'::client_visibility AND clients.trashed_at IS NULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dtm_landing') THEN
    GRANT SELECT ON roster_legend_moments TO dtm_landing;
  END IF;
END
$$;

COMMIT;
