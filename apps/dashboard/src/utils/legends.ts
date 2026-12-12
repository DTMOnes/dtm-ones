import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { schema, type Database } from "@dtm/database";

import { ConflictError } from "./errors";

/** Legends are Players flagged `isLegend`: same editor, own list and landing page. */
const isActiveLegend = and(
  eq(schema.clients.isLegend, true),
  isNull(schema.clients.trashedAt),
);

export type LegendListRow = {
  id: string;
  name: string | null;
  visibility: "public" | "private";
  presentationImageUrl: string | null;
  dtmFrom: number | null;
  dtmTo: number | null;
  legendHighlight: string | null;
};

/** In the Legends page order: the first one opens on load. */
export async function listLegends(db: Database): Promise<LegendListRow[]> {
  return db
    .select({
      id: schema.clients.id,
      name: schema.clients.name,
      visibility: schema.clients.visibility,
      presentationImageUrl: schema.clients.presentationImageUrl,
      dtmFrom: schema.clients.dtmFrom,
      dtmTo: schema.clients.dtmTo,
      legendHighlight: schema.clients.legendHighlight,
    })
    .from(schema.clients)
    .where(isActiveLegend)
    .orderBy(asc(schema.clients.legendOrder), asc(schema.clients.createdAt));
}

/** A new private Legend, last in the order. */
export async function createLegend(db: Database): Promise<{ id: string }> {
  const [row] = await db
    .insert(schema.clients)
    .values({
      kind: "player",
      visibility: "private",
      isLegend: true,
      legendOrder: sql`(select coalesce(max(${schema.clients.legendOrder}), -1) + 1 from ${schema.clients} where ${schema.clients.isLegend})`,
    })
    .returning({ id: schema.clients.id });
  if (!row) {
    throw new Error("createLegend returned no row");
  }
  return row;
}

/** Saves Staff's drag: `ids[0]` is first on the page. The ids must be every Legend. */
export async function reorderLegends(
  db: Database,
  ids: string[],
): Promise<void> {
  const current = new Set((await listLegends(db)).map((legend) => legend.id));
  if (
    ids.length !== current.size ||
    new Set(ids).size !== ids.length ||
    !ids.every((id) => current.has(id))
  ) {
    throw new ConflictError(
      "The Legends changed. Reload the page and try again.",
    );
  }
  if (ids.length === 0) return;

  // One statement, so the order is never half saved.
  const position = sql.join(
    ids.map((id, index) => sql`when ${id}::uuid then ${index}::integer`),
    sql` `,
  );
  await db
    .update(schema.clients)
    .set({ legendOrder: sql`case ${schema.clients.id} ${position} end` })
    .where(and(isActiveLegend, inArray(schema.clients.id, ids)));
}
