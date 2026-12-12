import {
  and,
  asc,
  count,
  eq,
  inArray,
  isNull,
  sql,
  type Column,
} from "drizzle-orm";
import { schema, type Database } from "@dtm/database";

import { lastClubLeague, splitLeagues } from "@dtm/database/career";

import {
  pickKnownClubs,
  pickKnownNames,
  type CareerSuggestions,
} from "./career-suggestions";
import { NotFoundError } from "./errors";

export type CareerEntry = {
  id: string;
  season: string;
  club: string;
  league: string | null;
  country: string | null;
  /** Still plays there; only the Last club can be. */
  isCurrent: boolean;
  /** Career's "Last club" block; at most one per Client. */
  isLast: boolean;
};

export type Award = {
  id: string;
  title: string;
  detail: string | null;
  year: string | null;
  kind: "team" | "individual";
};

async function assertClient(
  db: Database,
  clientId: string,
): Promise<{ isLegend: boolean }> {
  const client = await db.query.clients.findFirst({
    columns: { isLegend: true },
    where: and(
      eq(schema.clients.id, clientId),
      isNull(schema.clients.trashedAt),
    ),
  });

  if (!client) {
    throw new NotFoundError("Client");
  }
  return client;
}

export async function getClientCareer(
  db: Database,
  clientId: string,
): Promise<{ career: CareerEntry[]; awards: Award[] }> {
  const [career, awards] = await Promise.all([
    db
      .select({
        id: schema.clientCareerEntries.id,
        season: schema.clientCareerEntries.season,
        club: schema.clientCareerEntries.club,
        league: schema.clientCareerEntries.league,
        country: schema.clientCareerEntries.country,
        isCurrent: schema.clientCareerEntries.isCurrent,
        isLast: schema.clientCareerEntries.isLast,
      })
      .from(schema.clientCareerEntries)
      .where(eq(schema.clientCareerEntries.clientId, clientId))
      .orderBy(
        asc(schema.clientCareerEntries.sortOrder),
        asc(schema.clientCareerEntries.createdAt),
      ),
    db
      .select({
        id: schema.clientAwards.id,
        title: schema.clientAwards.title,
        detail: schema.clientAwards.detail,
        year: schema.clientAwards.year,
        kind: schema.clientAwards.kind,
      })
      .from(schema.clientAwards)
      .where(eq(schema.clientAwards.clientId, clientId))
      .orderBy(
        asc(schema.clientAwards.sortOrder),
        asc(schema.clientAwards.createdAt),
      ),
  ]);

  return { career, awards };
}

type ClubFields = Omit<CareerEntry, "id" | "isCurrent" | "isLast">;

/** A previous club. New entries go last; the landing sorts them by season. */
export async function addCareerEntry(
  db: Database,
  clientId: string,
  entry: ClubFields,
): Promise<void> {
  await assertClient(db, clientId);

  const [{ value: sortOrder } = { value: 0 }] = await db
    .select({ value: count() })
    .from(schema.clientCareerEntries)
    .where(eq(schema.clientCareerEntries.clientId, clientId));

  await db
    .insert(schema.clientCareerEntries)
    .values({ clientId, sortOrder, ...entry });
}

/** Previous clubs only: the Last club changes through saveLastClub. */
const previousClub = (clientId: string, entryId: string) =>
  and(
    eq(schema.clientCareerEntries.id, entryId),
    eq(schema.clientCareerEntries.clientId, clientId),
    eq(schema.clientCareerEntries.isLast, false),
  );

export async function updateCareerEntry(
  db: Database,
  clientId: string,
  entryId: string,
  entry: ClubFields,
): Promise<void> {
  const [row] = await db
    .update(schema.clientCareerEntries)
    .set(entry)
    .where(previousClub(clientId, entryId))
    .returning({ id: schema.clientCareerEntries.id });

  if (!row) {
    throw new NotFoundError("Career entry");
  }
}

export async function removeCareerEntry(
  db: Database,
  clientId: string,
  entryId: string,
): Promise<void> {
  const [row] = await db
    .delete(schema.clientCareerEntries)
    .where(previousClub(clientId, entryId))
    .returning({ id: schema.clientCareerEntries.id });

  if (!row) {
    throw new NotFoundError("Career entry");
  }
}

/**
 * Creates or edits the Client's Last club, and copies it to clients.last_club and
 * clients.league (roster card, categories, checklist). One batch: both or neither.
 */
export async function saveLastClub(
  db: Database,
  clientId: string,
  input: ClubFields & { isCurrent: boolean },
): Promise<void> {
  const { isLegend } = await assertClient(db, clientId);
  // A Legend is retired: their Last club is never Current.
  const entry = isLegend ? { ...input, isCurrent: false } : input;

  await db.batch([
    db
      .insert(schema.clientCareerEntries)
      .values({ clientId, ...entry, isLast: true })
      .onConflictDoUpdate({
        target: schema.clientCareerEntries.clientId,
        targetWhere: sql`${schema.clientCareerEntries.isLast}`,
        set: entry,
      }),
    db
      .update(schema.clients)
      .set({
        lastClub: entry.club,
        league: lastClubLeague(entry),
        updatedAt: new Date(),
      })
      .where(eq(schema.clients.id, clientId)),
  ]);
}

/**
 * The Client moved on: the Last club joins the previous clubs and the block is
 * empty again, ready for the new one.
 */
export async function moveLastClubToPrevious(
  db: Database,
  clientId: string,
): Promise<void> {
  await assertClient(db, clientId);

  await db.batch([
    db
      .update(schema.clientCareerEntries)
      .set({ isLast: false, isCurrent: false })
      .where(
        and(
          eq(schema.clientCareerEntries.clientId, clientId),
          eq(schema.clientCareerEntries.isLast, true),
        ),
      ),
    db
      .update(schema.clients)
      .set({ lastClub: null, league: null, updatedAt: new Date() })
      .where(eq(schema.clients.id, clientId)),
  ]);
}

export async function addAward(
  db: Database,
  clientId: string,
  award: Omit<Award, "id">,
): Promise<void> {
  await assertClient(db, clientId);

  const [{ value: sortOrder } = { value: 0 }] = await db
    .select({ value: count() })
    .from(schema.clientAwards)
    .where(eq(schema.clientAwards.clientId, clientId));

  await db
    .insert(schema.clientAwards)
    .values({ clientId, sortOrder, ...award });
}

export async function updateAward(
  db: Database,
  clientId: string,
  awardId: string,
  award: Omit<Award, "id">,
): Promise<void> {
  const [row] = await db
    .update(schema.clientAwards)
    .set(award)
    .where(
      and(
        eq(schema.clientAwards.id, awardId),
        eq(schema.clientAwards.clientId, clientId),
      ),
    )
    .returning({ id: schema.clientAwards.id });

  if (!row) {
    throw new NotFoundError("Award");
  }
}

export async function removeAward(
  db: Database,
  clientId: string,
  awardId: string,
): Promise<void> {
  const [row] = await db
    .delete(schema.clientAwards)
    .where(
      and(
        eq(schema.clientAwards.id, awardId),
        eq(schema.clientAwards.clientId, clientId),
      ),
    )
    .returning({ id: schema.clientAwards.id });

  if (!row) {
    throw new NotFoundError("Award");
  }
}

/**
 * The clubs, leagues and award titles already in a Career, once per name
 * (case and spaces ignored). Clubs carry the league and country they are saved
 * with most often. Feeds the Career fields' suggestions. Legends and the other
 * Clients each see only their own names (`legends`).
 */
export async function listCareerSuggestions(
  db: Database,
  { legends }: { legends: boolean },
): Promise<CareerSuggestions> {
  const ofGroup = (clientId: Column) =>
    inArray(
      clientId,
      db
        .select({ id: schema.clients.id })
        .from(schema.clients)
        .where(eq(schema.clients.isLegend, legends)),
    );
  const [clubs, titles] = await Promise.all([
    db
      .select({
        club: schema.clientCareerEntries.club,
        league: schema.clientCareerEntries.league,
        country: schema.clientCareerEntries.country,
        uses: count(),
      })
      .from(schema.clientCareerEntries)
      .where(ofGroup(schema.clientCareerEntries.clientId))
      .groupBy(
        schema.clientCareerEntries.club,
        schema.clientCareerEntries.league,
        schema.clientCareerEntries.country,
      ),
    db
      .select({ name: schema.clientAwards.title, uses: count() })
      .from(schema.clientAwards)
      .where(ofGroup(schema.clientAwards.clientId))
      .groupBy(schema.clientAwards.title),
  ]);
  return {
    clubs: pickKnownClubs(clubs),
    // An entry's leagues are one string, "LNB / Champions League".
    leagues: pickKnownNames(
      clubs.flatMap(({ league, uses }) =>
        splitLeagues(league).map((name) => ({ name, uses })),
      ),
    ),
    titles: pickKnownNames(titles),
  };
}
