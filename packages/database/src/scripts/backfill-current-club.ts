// One-off for the switch to an explicit current club (2026-11): Clients whose latest
// season has a single club, and no pick yet, get that club as current, so profiles
// keep their "Current" badge. Ties stay as picked (or none). Picks that are no longer
// in the latest season are cleared. Idempotent.
//
// Dry run (prints, changes nothing):  pnpm tsx src/scripts/backfill-current-club.ts
// Apply:                              pnpm tsx src/scripts/backfill-current-club.ts --apply
import path from "node:path";
import { fileURLToPath } from "node:url";

import { config } from "dotenv";
import { asc, eq, inArray } from "drizzle-orm";

import { currentEntryId, latestSeasonIds } from "../career";
import { createDatabase } from "../db/client";
import { clientCareerEntries, clients } from "../db/schema";

const root = path.resolve(fileURLToPath(new URL(".", import.meta.url)), "../../../..");
config({ path: path.join(root, ".env") });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required");
const apply = process.argv.includes("--apply");
const db = createDatabase(connectionString);

console.log(`${apply ? "APPLY" : "DRY RUN"} on ${new URL(connectionString).hostname.split(".")[0]}`);

const entries = await db
  .select({
    id: clientCareerEntries.id,
    clientId: clientCareerEntries.clientId,
    season: clientCareerEntries.season,
    club: clientCareerEntries.club,
    isCurrent: clientCareerEntries.isCurrent,
    name: clients.name,
  })
  .from(clientCareerEntries)
  .innerJoin(clients, eq(clients.id, clientCareerEntries.clientId))
  .orderBy(asc(clients.name));

const byClient = Map.groupBy(entries, (entry) => entry.clientId);
const setCurrent: string[] = [];
const clear: string[] = [];

for (const career of byClient.values()) {
  const name = career[0]?.name ?? "(no name)";
  const current = currentEntryId(career);
  const latest = latestSeasonIds(career);
  const stale = career.filter((entry) => entry.isCurrent && entry.id !== current);
  clear.push(...stale.map((entry) => entry.id));

  if (current) {
    console.log(`  keep   ${name}: ${career.find((e) => e.id === current)!.club}`);
  } else if (latest.size === 1) {
    const pick = career.find((entry) => latest.has(entry.id))!;
    setCurrent.push(pick.id);
    console.log(`  set    ${name}: ${pick.season} · ${pick.club}`);
  } else {
    console.log(`  none   ${name}: ${latest.size} clubs share the latest season, none picked`);
  }
}

console.log(`\n${setCurrent.length} to set, ${clear.length} stale to clear.`);

if (apply) {
  if (clear.length) {
    await db
      .update(clientCareerEntries)
      .set({ isCurrent: false })
      .where(inArray(clientCareerEntries.id, clear));
  }
  if (setCurrent.length) {
    await db
      .update(clientCareerEntries)
      .set({ isCurrent: true })
      .where(inArray(clientCareerEntries.id, setCurrent));
  }
  console.log("Applied.");
}
