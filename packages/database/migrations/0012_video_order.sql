-- Staff now order a Player's videos by hand (sort_order, 0 = first on the profile).
-- Until now the profile showed the newest first; this numbers every Player's videos
-- in that order so nothing moves on the site. Run ONCE: running it again would undo
-- the order Staff set since.
-- Run with: pnpm db:migrate migrations/0012_video_order.sql

BEGIN;

UPDATE player_videos
SET sort_order = ordered.position
FROM (
  SELECT id,
    row_number() OVER (
      PARTITION BY client_id
      ORDER BY created_at DESC, sort_order DESC
    ) - 1 AS position
  FROM player_videos
) AS ordered
WHERE player_videos.id = ordered.id;

COMMIT;
