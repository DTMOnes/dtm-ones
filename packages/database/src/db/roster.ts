import {
  and,
  asc,
  desc,
  eq,
  ilike,
  inArray,
  isNotNull,
  sql,
  type SQL,
} from "drizzle-orm";

import type { Database } from "./client";
import {
  roster,
  rosterAwards,
  rosterCareerEntries,
  rosterGalleryImages,
  rosterLegendMoments,
  rosterNationalTeams,
  rosterVideos,
  type SeasonStats,
} from "./schema";

export type RosterPlayer = {
  id: string;
  kind: "player" | "coach";
  name: string;
  nationality: string;
  lastClub: string;
  eurobasketLink: string | null;
  heightCm: number | null;
  categoryId: string | null;
  categoryName: string | null;
  presentationImageUrl: string | null;
  birthDate: string | null;
  league: string | null;
  /** The Last club is where the Client still plays ("Team", not "Last team"). */
  lastClubCurrent: boolean;
  bio: string | null;
  strengths: string[];
  seasonStats: SeasonStats | null;
  /** The card's season stats, in order (dashboard keys); empty = default four. */
  cardStats: string[];
  instagramHashtag: string | null;
  /** Null only for Clients made public before slugs existed and not backfilled. */
  slug: string | null;
  /** Legends page only; the roster never lists a Legend. */
  isLegend: boolean;
  dtmFrom: number | null;
  dtmTo: number | null;
  retiredYear: number | null;
  legendHighlight: string | null;
  /** Legends: the image beside the About text. */
  aboutImageUrl: string | null;
  gallery: { id: string; url: string; sortOrder: number }[];
  /** Legends only: image + caption, in Staff's order. */
  moments: { id: string; imageUrl: string; caption: string }[];
  videos: {
    id: string;
    youtubeUrl: string;
    title: string | null;
    sortOrder: number;
  }[];
  career: {
    id: string;
    season: string;
    club: string;
    league: string | null;
    country: string | null;
    isCurrent: boolean;
    isLast: boolean;
  }[];
  awards: {
    id: string;
    title: string;
    detail: string | null;
    year: string | null;
    kind: "team" | "individual";
  }[];
  /** Ongoing first, then newest. `toYear` null = Present. */
  nationalTeams: {
    id: string;
    countryCode: string;
    team: string;
    fromYear: number;
    toYear: number | null;
  }[];
};

export type RosterCategory = {
  id: string;
  name: string;
};

/**
 * The landing's roster tabs: Players in Worldwide, DTM Argentina or DTM Fem
 * (Staff's pick, one of them), Coaches on their own.
 */
export const ROSTER_TABS = [
  "worldwide",
  "argentina",
  "fem",
  "coaches",
] as const;
export type RosterTab = (typeof ROSTER_TABS)[number];

function tabFilter(tab: RosterTab) {
  return tab === "coaches"
    ? eq(roster.kind, "coach")
    : and(
        eq(roster.kind, "player"),
        eq(roster.dtmArgentina, tab === "argentina"),
        eq(roster.dtmFem, tab === "fem"),
      );
}

/** Legends have their own page: the roster leaves them out. */
const notLegend = eq(roster.isLegend, false);

/** Tabs with at least one public Client, in ROSTER_TABS order. */
export async function listPublicRosterTabs(db: Database): Promise<RosterTab[]> {
  const rows = await db
    .selectDistinct({
      kind: roster.kind,
      dtmArgentina: roster.dtmArgentina,
      dtmFem: roster.dtmFem,
    })
    .from(roster)
    .where(notLegend);
  const tabs = new Set<RosterTab>(
    rows.map((row) =>
      row.kind === "coach"
        ? "coaches"
        : row.dtmArgentina
          ? "argentina"
          : row.dtmFem
            ? "fem"
            : "worldwide",
    ),
  );
  return ROSTER_TABS.filter((tab) => tabs.has(tab));
}

export type ListPublicRosterPlayersParams = {
  q?: string;
  categoryIds?: string[];
  kind?: "player" | "coach";
  tab?: RosterTab;
  limit?: number;
  offset?: number;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

const rosterColumns = {
  id: roster.id,
  kind: roster.kind,
  name: roster.name,
  nationality: roster.nationality,
  lastClub: roster.lastClub,
  eurobasketLink: roster.eurobasketLink,
  heightCm: roster.heightCm,
  categoryId: roster.categoryId,
  categoryName: roster.categoryName,
  presentationImageUrl: roster.presentationImageUrl,
  birthDate: roster.birthDate,
  league: roster.league,
  lastClubCurrent: roster.lastClubCurrent,
  bio: roster.bio,
  strengths: roster.strengths,
  seasonStats: roster.seasonStats,
  cardStats: roster.cardStats,
  instagramHashtag: roster.instagramHashtag,
  slug: roster.slug,
  isLegend: roster.isLegend,
  dtmFrom: roster.dtmFrom,
  dtmTo: roster.dtmTo,
  retiredYear: roster.retiredYear,
  legendHighlight: roster.legendHighlight,
  aboutImageUrl: roster.aboutImageUrl,
} as const;

export async function listPublicRosterPlayers(
  db: Database,
  params: ListPublicRosterPlayersParams = {},
): Promise<RosterPlayer[]> {
  const filters: Array<SQL | undefined> = [notLegend];

  if (params.kind) {
    filters.push(eq(roster.kind, params.kind));
  }
  if (params.tab) {
    filters.push(tabFilter(params.tab));
  }

  const trimmed = params.q?.trim() ?? "";
  if (trimmed.length > 0) {
    filters.push(ilike(roster.name, `%${trimmed}%`));
  }

  const categoryIds = (params.categoryIds ?? []).filter(isUuid);
  if (categoryIds.length > 0) {
    filters.push(inArray(roster.categoryId, categoryIds));
  }

  let query = db
    .select(rosterColumns)
    .from(roster)
    .where(and(...filters))
    .orderBy(asc(roster.name))
    .$dynamic();

  if (params.limit !== undefined) {
    query = query.limit(params.limit);
  }
  if (params.offset !== undefined) {
    query = query.offset(params.offset);
  }

  const rows = await query;

  return rows.map((row) => ({
    ...row,
    name: row.name ?? "",
    nationality: row.nationality ?? "",
    lastClub: row.lastClub ?? "",
    strengths: row.strengths ?? [],
    cardStats: row.cardStats ?? [],
    gallery: [],
    moments: [],
    videos: [],
    career: [],
    awards: [],
    nationalTeams: [],
  }));
}

/**
 * By profile slug, or by id for links shared before slugs existed. A Legend only
 * with `legend: true` (its own profile page), any other Client only without.
 */
export async function getPublicRosterPlayer(
  db: Database,
  slugOrId: string,
  { legend = false }: { legend?: boolean } = {},
): Promise<RosterPlayer | null> {
  const [row] = await db
    .select(rosterColumns)
    .from(roster)
    .where(
      and(
        isUuid(slugOrId) ? eq(roster.id, slugOrId) : eq(roster.slug, slugOrId),
        eq(roster.isLegend, legend),
      ),
    )
    .limit(1);

  if (!row) {
    return null;
  }

  const id = row.id;

  const gallery = await db
    .select({
      id: rosterGalleryImages.id,
      url: rosterGalleryImages.url,
      sortOrder: rosterGalleryImages.sortOrder,
    })
    .from(rosterGalleryImages)
    .where(eq(rosterGalleryImages.clientId, id))
    .orderBy(asc(rosterGalleryImages.sortOrder));

  const moments = row.isLegend
    ? await db
        .select({
          id: rosterLegendMoments.id,
          imageUrl: rosterLegendMoments.imageUrl,
          caption: rosterLegendMoments.caption,
        })
        .from(rosterLegendMoments)
        .where(eq(rosterLegendMoments.clientId, id))
        .orderBy(
          asc(rosterLegendMoments.sortOrder),
          asc(rosterLegendMoments.createdAt),
        )
    : [];

  const videos = await db
    .select({
      id: rosterVideos.id,
      youtubeUrl: rosterVideos.youtubeUrl,
      title: rosterVideos.title,
      sortOrder: rosterVideos.sortOrder,
    })
    .from(rosterVideos)
    .where(eq(rosterVideos.clientId, id))
    // Staff's order (dashboard); ties: newest first.
    .orderBy(asc(rosterVideos.sortOrder), desc(rosterVideos.createdAt));

  const career = await db
    .select({
      id: rosterCareerEntries.id,
      season: rosterCareerEntries.season,
      club: rosterCareerEntries.club,
      league: rosterCareerEntries.league,
      country: rosterCareerEntries.country,
      isCurrent: rosterCareerEntries.isCurrent,
      isLast: rosterCareerEntries.isLast,
    })
    .from(rosterCareerEntries)
    .where(eq(rosterCareerEntries.clientId, id))
    .orderBy(asc(rosterCareerEntries.sortOrder));

  const awards = await db
    .select({
      id: rosterAwards.id,
      title: rosterAwards.title,
      detail: rosterAwards.detail,
      year: rosterAwards.year,
      kind: rosterAwards.kind,
    })
    .from(rosterAwards)
    .where(eq(rosterAwards.clientId, id))
    .orderBy(asc(rosterAwards.sortOrder));

  const nationalTeams = await db
    .select({
      id: rosterNationalTeams.id,
      countryCode: rosterNationalTeams.countryCode,
      team: rosterNationalTeams.team,
      fromYear: rosterNationalTeams.fromYear,
      toYear: rosterNationalTeams.toYear,
    })
    .from(rosterNationalTeams)
    .where(eq(rosterNationalTeams.clientId, id))
    .orderBy(
      sql`${rosterNationalTeams.toYear} IS NULL DESC`,
      desc(rosterNationalTeams.fromYear),
    );

  return {
    ...row,
    name: row.name ?? "",
    nationality: row.nationality ?? "",
    lastClub: row.lastClub ?? "",
    strengths: row.strengths ?? [],
    cardStats: row.cardStats ?? [],
    gallery,
    moments,
    videos,
    career,
    awards,
    nationalTeams,
  };
}

export type PublicLegend = {
  id: string;
  slug: string;
  name: string;
  nationality: string;
  categoryName: string | null;
  presentationImageUrl: string | null;
  dtmFrom: number | null;
  dtmTo: number | null;
  retiredYear: number | null;
  highlight: string | null;
  /** Different clubs in the Career. */
  clubs: number;
  /** Titles and awards. */
  titles: number;
};

/** The Legends page, in Staff's order. */
export async function listPublicLegends(db: Database): Promise<PublicLegend[]> {
  const rows = await db
    .select({
      id: roster.id,
      slug: roster.slug,
      name: roster.name,
      nationality: roster.nationality,
      categoryName: roster.categoryName,
      presentationImageUrl: roster.presentationImageUrl,
      dtmFrom: roster.dtmFrom,
      dtmTo: roster.dtmTo,
      retiredYear: roster.retiredYear,
      highlight: roster.legendHighlight,
    })
    .from(roster)
    .where(eq(roster.isLegend, true))
    .orderBy(asc(roster.legendOrder), asc(roster.name));
  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);
  const [clubs, titles] = await Promise.all([
    db
      .select({
        clientId: rosterCareerEntries.clientId,
        count: sql<number>`count(distinct lower(trim(${rosterCareerEntries.club})))::int`,
      })
      .from(rosterCareerEntries)
      .where(inArray(rosterCareerEntries.clientId, ids))
      .groupBy(rosterCareerEntries.clientId),
    db
      .select({
        clientId: rosterAwards.clientId,
        count: sql<number>`count(*)::int`,
      })
      .from(rosterAwards)
      .where(inArray(rosterAwards.clientId, ids))
      .groupBy(rosterAwards.clientId),
  ]);
  const count = (list: { clientId: string; count: number }[], id: string) =>
    list.find((row) => row.clientId === id)?.count ?? 0;

  return rows.map((row) => ({
    ...row,
    slug: row.slug ?? row.id,
    name: row.name ?? "",
    nationality: row.nationality ?? "",
    clubs: count(clubs, row.id),
    titles: count(titles, row.id),
  }));
}

/** Player positions in use; with a tab, only the ones its Players have. */
export async function listPublicRosterCategories(
  db: Database,
  tab?: RosterTab,
): Promise<RosterCategory[]> {
  const rows = await db
    .select({
      id: roster.categoryId,
      name: roster.categoryName,
    })
    .from(roster)
    .where(
      and(
        eq(roster.kind, "player"),
        notLegend,
        isNotNull(roster.categoryId),
        tab ? tabFilter(tab) : undefined,
      ),
    )
    .groupBy(roster.categoryId, roster.categoryName)
    .orderBy(asc(roster.categoryName));

  const categories: RosterCategory[] = [];
  for (const row of rows) {
    if (row.id && row.name) {
      categories.push({ id: row.id, name: row.name });
    }
  }
  return sortByPosition(categories);
}

/**
 * Positions from the 1 to the 5: the filter chip name, the name on a profile, then
 * other spellings. A Category saved under any of them gets both names.
 */
const POSITIONS = [
  ["Guards", "Guard"],
  ["Wings", "Swingman", "Wing", "Swingmen"],
  ["Forwards", "Forward"],
  ["Bigs", "Big"],
  ["Bases", "Base"],
  ["Escoltas", "Escolta"],
  ["Aleros", "Alero"],
  ["Ala-Pivot", "Ala-Pivot", "Ala-Pivots"],
  ["Pivots", "Pivot"],
];

const positionKey = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s*-\s*|\s+/g, "-");

function positionIndex(name: string): number {
  const key = positionKey(name);
  return POSITIONS.findIndex((names) =>
    names.some((known) => positionKey(known) === key),
  );
}

/** A position's name on the filter chips ("Guards") or on a profile ("Guard"). */
export function positionName(name: string, on: "filter" | "profile"): string {
  const names = POSITIONS[positionIndex(name)];
  return names ? names[on === "filter" ? 0 : 1] : name;
}

/** Position chips run from the 1 to the 5; any other Category follows, A to Z. */
export function sortByPosition<T extends { name: string }>(items: T[]): T[] {
  const rank = (name: string) => {
    const i = positionIndex(name);
    return i === -1 ? POSITIONS.length : i;
  };
  // Stable sort: the rest keep the A to Z order of the query.
  return [...items].sort((a, b) => rank(a.name) - rank(b.name));
}
