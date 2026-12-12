import { cache } from "react";
import { connection } from "next/server";
import {
  getPublicRosterPlayer as getRosterPlayer,
  listPublicLegends as listLegends,
  type PublicLegend,
  listPublicRosterCategories as listRosterCategories,
  listPublicRosterPlayers as listRosterPlayers,
  listPublicRosterTabs as listRosterTabs,
  positionName,
  type ListPublicRosterPlayersParams,
  type RosterTab,
  type RosterCategory,
  type RosterPlayer,
} from "@dtm/database";
import { sortAwardsByYear } from "@dtm/database/career";

import { db } from "@/lib/db";
import { ROSTER_PAGE_SIZE } from "@/lib/roster/constants";
import { sortCareer } from "@/utils/player-display";
import type { PublicRosterCategory, PublicRosterPlayer } from "@/types/roster";

export type { ListPublicRosterPlayersParams };

function toPublicPlayer(player: RosterPlayer): PublicRosterPlayer {
  return {
    id: player.id,
    kind: player.kind,
    slug: player.slug ?? player.id,
    full_name: player.name,
    nationality: player.nationality,
    height_cm: player.heightCm,
    last_club: player.lastClub,
    last_club_current: player.lastClubCurrent,
    eurobasket_link: player.eurobasketLink,
    presentation_image_url: player.presentationImageUrl,
    birth_date: player.birthDate,
    league: player.league,
    bio: player.bio,
    strengths: player.strengths,
    season_stats: player.seasonStats
      ? {
          season: player.seasonStats.season,
          ppg: player.seasonStats.ppg,
          rpg: player.seasonStats.rpg,
          apg: player.seasonStats.apg,
          mpg: player.seasonStats.mpg,
          spg: player.seasonStats.spg,
          bpg: player.seasonStats.bpg,
          fg_pct: player.seasonStats.fgPct,
          three_pct: player.seasonStats.threePct,
          ft_pct: player.seasonStats.ftPct,
        }
      : null,
    instagram_hashtag: player.instagramHashtag,
    card_stats: player.cardStats,
    categories:
      player.categoryId && player.categoryName
        ? [
            {
              id: player.categoryId,
              name: positionName(player.categoryName, "profile"),
              slug: player.categoryId,
            },
          ]
        : [],
    gallery_images: player.gallery.map((image) => ({
      id: image.id,
      url: image.url,
      sort_order: image.sortOrder,
    })),
    videos: player.videos.map((video) => ({
      id: video.id,
      youtube_url: video.youtubeUrl,
      title: video.title,
      sort_order: video.sortOrder,
    })),
    career: sortCareer(player.career),
    awards: sortAwardsByYear(player.awards),
    national_teams: player.nationalTeams.map((period) => ({
      id: period.id,
      country_code: period.countryCode,
      team: period.team,
      from_year: period.fromYear,
      to_year: period.toYear,
    })),
    legend: player.isLegend
      ? {
          dtm_from: player.dtmFrom,
          dtm_to: player.dtmTo,
          retired_year: player.retiredYear,
          about_image: player.aboutImageUrl,
          moments: player.moments.map((moment) => ({
            id: moment.id,
            image: moment.imageUrl,
            caption: moment.caption,
          })),
        }
      : null,
  };
}

function toPublicCategory(category: RosterCategory): PublicRosterCategory {
  return {
    id: category.id,
    name: positionName(category.name, "filter"),
    slug: category.id,
    player_count: 0,
  };
}

export const getPublicRosterPlayer = cache(
  async (id: string): Promise<PublicRosterPlayer | null> => {
    await connection();
    const player = await getRosterPlayer(db, id);
    return player ? toPublicPlayer(player) : null;
  },
);

export async function listPublicRosterPlayers(
  params: ListPublicRosterPlayersParams = {},
): Promise<{ clients: PublicRosterPlayer[]; hasMore: boolean }> {
  await connection();
  const limit = params.limit ?? ROSTER_PAGE_SIZE;
  const offset = params.offset ?? 0;
  const rows = await listRosterPlayers(db, {
    ...params,
    limit: limit + 1,
    offset,
  });

  return {
    clients: rows.slice(0, limit).map(toPublicPlayer),
    hasMore: rows.length > limit,
  };
}

export const listPublicRosterCategories = cache(
  async (tab?: RosterTab): Promise<PublicRosterCategory[]> => {
    await connection();
    const categories = await listRosterCategories(db, tab);
    return categories.map(toPublicCategory);
  },
);

export const getPublicLegend = cache(
  async (slug: string): Promise<PublicRosterPlayer | null> => {
    await connection();
    const legend = await getRosterPlayer(db, slug, { legend: true });
    return legend ? toPublicPlayer(legend) : null;
  },
);

export const listPublicLegends = cache(async (): Promise<PublicLegend[]> => {
  await connection();
  return listLegends(db);
});

/** The /players tabs that have public Clients. */
export const listPublicRosterTabs = cache(async (): Promise<RosterTab[]> => {
  await connection();
  return listRosterTabs(db);
});
