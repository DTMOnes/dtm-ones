import { and, asc, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { schema, type Database } from "@dtm/database";

import { ConflictError, NotFoundError } from "./errors";

/** A national team stint. `toYear` null = Present. */
export type NationalTeamPeriod = {
  id: string;
  countryCode: string;
  team: string;
  fromYear: number;
  toYear: number | null;
};

export type NationalTeamInput = Omit<NationalTeamPeriod, "id">;

const columns = {
  id: schema.clientNationalTeams.id,
  countryCode: schema.clientNationalTeams.countryCode,
  team: schema.clientNationalTeams.team,
  fromYear: schema.clientNationalTeams.fromYear,
  toYear: schema.clientNationalTeams.toYear,
};

/** Ongoing first, then newest. */
export async function listNationalTeams(
  db: Database,
  clientId: string,
): Promise<NationalTeamPeriod[]> {
  return db
    .select(columns)
    .from(schema.clientNationalTeams)
    .where(eq(schema.clientNationalTeams.clientId, clientId))
    .orderBy(
      sql`${schema.clientNationalTeams.toYear} IS NULL DESC`,
      desc(schema.clientNationalTeams.fromYear),
    );
}

/** Only one stint can be ongoing: say so instead of hitting the unique index. */
async function assertOneOngoing(
  db: Database,
  clientId: string,
  input: NationalTeamInput,
  exceptId?: string,
): Promise<void> {
  if (input.toYear !== null) return;
  const [other] = await db
    .select({ id: schema.clientNationalTeams.id })
    .from(schema.clientNationalTeams)
    .where(
      and(
        eq(schema.clientNationalTeams.clientId, clientId),
        isNull(schema.clientNationalTeams.toYear),
        exceptId ? ne(schema.clientNationalTeams.id, exceptId) : undefined,
      ),
    );
  if (other) {
    throw new ConflictError(
      "Another period is already ongoing. Give it an end year first.",
    );
  }
}

async function assertClient(db: Database, clientId: string): Promise<void> {
  const client = await db.query.clients.findFirst({
    columns: { id: true },
    where: and(
      eq(schema.clients.id, clientId),
      isNull(schema.clients.trashedAt),
    ),
  });
  if (!client) {
    throw new NotFoundError("Client");
  }
}

export async function addNationalTeam(
  db: Database,
  clientId: string,
  input: NationalTeamInput,
): Promise<void> {
  await assertClient(db, clientId);
  await assertOneOngoing(db, clientId, input);
  await db.insert(schema.clientNationalTeams).values({ clientId, ...input });
}

export async function updateNationalTeam(
  db: Database,
  clientId: string,
  periodId: string,
  input: NationalTeamInput,
): Promise<void> {
  await assertOneOngoing(db, clientId, input, periodId);
  const [row] = await db
    .update(schema.clientNationalTeams)
    .set(input)
    .where(
      and(
        eq(schema.clientNationalTeams.id, periodId),
        eq(schema.clientNationalTeams.clientId, clientId),
      ),
    )
    .returning({ id: schema.clientNationalTeams.id });
  if (!row) {
    throw new NotFoundError("National team period");
  }
}

export async function removeNationalTeam(
  db: Database,
  clientId: string,
  periodId: string,
): Promise<void> {
  await db
    .delete(schema.clientNationalTeams)
    .where(
      and(
        eq(schema.clientNationalTeams.id, periodId),
        eq(schema.clientNationalTeams.clientId, clientId),
      ),
    );
}

/** "2015 – 2018", "2023 – Present", "2019" for a single year. */
export function nationalTeamYears(period: {
  fromYear: number;
  toYear: number | null;
}): string {
  if (period.toYear === null) return `${period.fromYear} – Present`;
  if (period.toYear === period.fromYear) return String(period.fromYear);
  return `${period.fromYear} – ${period.toYear}`;
}

export type CurrentNationalTeamRow = NationalTeamPeriod & {
  clientId: string;
  kind: "player" | "coach";
  name: string | null;
};

/** Every ongoing stint of a Client not in Trash and not a Legend, by name. */
export async function listCurrentNationalTeams(
  db: Database,
): Promise<CurrentNationalTeamRow[]> {
  return db
    .select({
      ...columns,
      clientId: schema.clients.id,
      kind: schema.clients.kind,
      name: schema.clients.name,
    })
    .from(schema.clientNationalTeams)
    .innerJoin(
      schema.clients,
      eq(schema.clients.id, schema.clientNationalTeams.clientId),
    )
    .where(
      and(
        isNull(schema.clientNationalTeams.toYear),
        isNull(schema.clients.trashedAt),
        eq(schema.clients.isLegend, false),
      ),
    )
    .orderBy(asc(schema.clients.name));
}

/** Give an ongoing stint its end year. */
export async function endNationalTeam(
  db: Database,
  periodId: string,
  toYear: number,
): Promise<{ clientId: string }> {
  const [period] = await db
    .select({ fromYear: schema.clientNationalTeams.fromYear })
    .from(schema.clientNationalTeams)
    .where(
      and(
        eq(schema.clientNationalTeams.id, periodId),
        isNull(schema.clientNationalTeams.toYear),
      ),
    );
  if (!period) {
    throw new ConflictError(
      "This period already has an end year, or was removed. Reload the page.",
    );
  }
  if (toYear < period.fromYear) {
    throw new ConflictError(
      `The end year comes before the start (${period.fromYear}).`,
    );
  }
  const [row] = await db
    .update(schema.clientNationalTeams)
    .set({ toYear })
    .where(
      and(
        eq(schema.clientNationalTeams.id, periodId),
        isNull(schema.clientNationalTeams.toYear),
      ),
    )
    .returning({ clientId: schema.clientNationalTeams.clientId });
  if (!row) {
    throw new ConflictError(
      "This period already has an end year, or was removed. Reload the page.",
    );
  }
  return row;
}
