import { asc, countDistinct, inArray, sql } from "drizzle-orm";
import { schema, type Database } from "@dtm/database";

export type SavedClub = {
  club: string;
  /** Clients with this club anywhere in their Career. */
  clients: number;
  countries: string[];
};

/** Every club name saved in a Career, spelled exactly as saved. */
export async function listClubs(db: Database): Promise<SavedClub[]> {
  const entries = schema.clientCareerEntries;
  const rows = await db
    .select({
      club: entries.club,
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

/**
 * Saves every Career entry under `from` as `to`, and the Last club copy on the
 * Client with it. Renaming to a club already saved merges the two.
 */
export async function renameClub(
  db: Database,
  from: string[],
  to: string,
): Promise<number> {
  const names = from.filter((name) => name !== to);
  if (names.length === 0) return 0;
  const [entries] = await db.batch([
    db
      .update(schema.clientCareerEntries)
      .set({ club: to })
      .where(inArray(schema.clientCareerEntries.club, names))
      .returning({ id: schema.clientCareerEntries.id }),
    db
      .update(schema.clients)
      .set({ lastClub: to, updatedAt: new Date() })
      .where(inArray(schema.clients.lastClub, names)),
  ]);
  return entries.length;
}
