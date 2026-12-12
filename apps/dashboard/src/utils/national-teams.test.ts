import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { sql } from "drizzle-orm";
import { createDatabase, schema } from "@dtm/database";

import { ConflictError } from "./errors";
import { endNationalTeam, listCurrentNationalTeams } from "./national-teams";
import { testDatabaseUrl } from "@dtm/database/testing";

const root = path.resolve(
  fileURLToPath(new URL(".", import.meta.url)),
  "../../../../",
);
process.loadEnvFile(path.join(root, ".env"));

const db = createDatabase(testDatabaseUrl());

before(async () => {
  await db.execute(sql`select 1`);
});

beforeEach(async () => {
  await db.execute(
    sql`truncate table client_national_teams, clients restart identity cascade`,
  );
});

async function client(
  name: string,
  extra: Partial<typeof schema.clients.$inferInsert> = {},
) {
  const [row] = await db
    .insert(schema.clients)
    .values({ kind: "player", name, ...extra })
    .returning({ id: schema.clients.id });
  return row!.id;
}

async function period(clientId: string, toYear: number | null) {
  const [row] = await db
    .insert(schema.clientNationalTeams)
    .values({
      clientId,
      countryCode: "ar",
      team: "Argentina",
      fromYear: 2020,
      toYear,
    })
    .returning({ id: schema.clientNationalTeams.id });
  return row!.id;
}

async function allPeriods() {
  return db
    .select()
    .from(schema.clientNationalTeams)
    .orderBy(schema.clientNationalTeams.id);
}

test("National teams list only ongoing periods of active, non-Legend Clients, and ending one takes it off", async () => {
  const ongoing = await period(await client("Bruno Ongoing"), null);
  await period(await client("Ana Ended"), 2023);
  await period(await client("Carl Trashed", { trashedAt: new Date() }), null);
  await period(await client("Dan Legend", { isLegend: true }), null);

  const listed = await listCurrentNationalTeams(db);
  assert.deepEqual(
    listed.map((row) => row.name),
    ["Bruno Ongoing"],
  );

  await assert.rejects(endNationalTeam(db, ongoing, 2019), ConflictError);
  const before = await allPeriods();
  await endNationalTeam(db, ongoing, 2026);
  const after = await allPeriods();
  // Only that period's end year changed; every other row and column is as it was.
  assert.deepEqual(
    after,
    before.map((row) => (row.id === ongoing ? { ...row, toYear: 2026 } : row)),
  );
  assert.deepEqual(await listCurrentNationalTeams(db), []);
  await assert.rejects(endNationalTeam(db, ongoing, 2026), ConflictError);
});
