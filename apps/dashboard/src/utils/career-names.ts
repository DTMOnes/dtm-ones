import { asc, countDistinct, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { schema, type Database } from "@dtm/database";
import { lastClubLeague, splitLeagues } from "@dtm/database/career";

import type { NameKind } from "@/lib/validation/career-names";
import { renameInLeagues } from "@/utils/name-duplicates";

export type SavedName = {
  name: string;
  /** Clients with this name anywhere in their Career or titles. */
  clients: number;
  countries: string[];
};

const entries = schema.clientCareerEntries;
const awards = schema.clientAwards;

/** Every name of this kind, spelled exactly as saved, A to Z. */
export async function listNames(
  db: Database,
  kind: NameKind,
): Promise<SavedName[]> {
  if (kind === "club") {
    const rows = await db
      .select({
        name: entries.club,
        clients: countDistinct(entries.clientId),
        countries: sql<
          string[]
        >`coalesce(array_agg(distinct ${entries.country}) filter (where ${entries.country} is not null and ${entries.country} <> ''), '{}')`,
      })
      .from(entries)
      .groupBy(entries.club)
      .orderBy(asc(entries.club));
    return rows.map((row) => ({ ...row, clients: Number(row.clients) }));
  }

  if (kind === "title") {
    const rows = await db
      .select({ name: awards.title, clients: countDistinct(awards.clientId) })
      .from(awards)
      .groupBy(awards.title)
      .orderBy(asc(awards.title));
    return rows.map((row) => ({
      ...row,
      clients: Number(row.clients),
      countries: [],
    }));
  }

  // An entry's leagues are one string, "LNB / Champions League".
  const rows = await db
    .select({
      league: entries.league,
      country: entries.country,
      clientId: entries.clientId,
    })
    .from(entries)
    .where(isNotNull(entries.league));
  const byName = new Map<
    string,
    { clients: Set<string>; countries: Set<string> }
  >();
  for (const row of rows) {
    for (const name of splitLeagues(row.league)) {
      const seen = byName.get(name) ?? {
        clients: new Set(),
        countries: new Set(),
      };
      seen.clients.add(row.clientId);
      if (row.country?.trim()) seen.countries.add(row.country.trim());
      byName.set(name, seen);
    }
  }
  return [...byName]
    .map(([name, seen]) => ({
      name,
      clients: seen.clients.size,
      countries: [...seen.countries].sort(),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Saves every use of the names in `from` as `to`; renaming to a name already
 * saved merges the two. Clubs and leagues also update the Last club copy on the
 * Client. Returns how many Career entries or titles changed.
 */
export async function renameName(
  db: Database,
  kind: NameKind,
  from: string[],
  to: string,
): Promise<number> {
  const names = from.filter((name) => name !== to);
  if (names.length === 0) return 0;

  if (kind === "club") {
    const [changed] = await db.batch([
      db
        .update(entries)
        .set({ club: to })
        .where(inArray(entries.club, names))
        .returning({ id: entries.id }),
      db
        .update(schema.clients)
        .set({ lastClub: to, updatedAt: new Date() })
        .where(inArray(schema.clients.lastClub, names)),
    ]);
    return changed.length;
  }

  if (kind === "title") {
    const changed = await db
      .update(awards)
      .set({ title: to })
      .where(inArray(awards.title, names))
      .returning({ id: awards.id });
    return changed.length;
  }

  const rows = await db
    .select({
      id: entries.id,
      clientId: entries.clientId,
      league: entries.league,
      country: entries.country,
      isLast: entries.isLast,
    })
    .from(entries)
    .where(isNotNull(entries.league));
  const changed = rows.flatMap((row) => {
    const league = renameInLeagues(row.league, names, to);
    return league === null ? [] : [{ ...row, league }];
  });
  // One batch: every entry and its Last club copy, or none.
  const [first, ...rest] = [
    ...changed.map((row) =>
      db
        .update(entries)
        .set({ league: row.league })
        .where(eq(entries.id, row.id)),
    ),
    ...changed
      .filter((row) => row.isLast)
      .map((row) =>
        db
          .update(schema.clients)
          .set({ league: lastClubLeague(row), updatedAt: new Date() })
          .where(eq(schema.clients.id, row.clientId)),
      ),
  ];
  if (first) await db.batch([first, ...rest]);
  return changed.length;
}
