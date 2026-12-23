import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { schema, type Database } from "@dtm/database";

import type { LegendMoment } from "@/types/player";
import { ConflictError, NotFoundError } from "./errors";
import { isClientBlobPathname } from "./player-blob-path";
import type { DeleteBlobs, PlayerImageBlob } from "./players";

async function assertLegend(db: Database, clientId: string): Promise<void> {
  const [row] = await db
    .select({ id: schema.clients.id })
    .from(schema.clients)
    .where(
      and(
        eq(schema.clients.id, clientId),
        eq(schema.clients.isLegend, true),
        isNull(schema.clients.trashedAt),
      ),
    );
  if (!row) {
    throw new NotFoundError("Legend");
  }
}

/** A new Moment (image, empty caption) at the end. Deletes the upload if it can't be saved. */
export async function addLegendMoment(
  db: Database,
  clientId: string,
  blob: PlayerImageBlob,
  deleteBlobs: DeleteBlobs,
): Promise<LegendMoment> {
  try {
    await assertLegend(db, clientId);
    if (!isClientBlobPathname("player", clientId, "moments", blob.pathname)) {
      throw new ConflictError(
        "This image does not belong to this Client. Reload the page and try again.",
      );
    }
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.legendMoments)
      .where(eq(schema.legendMoments.clientId, clientId));
    const [moment] = await db
      .insert(schema.legendMoments)
      .values({
        clientId,
        imageUrl: blob.url,
        imageKey: blob.pathname,
        sortOrder: count,
      })
      .returning({
        id: schema.legendMoments.id,
        imageUrl: schema.legendMoments.imageUrl,
        caption: schema.legendMoments.caption,
      });
    return moment!;
  } catch (error) {
    await deleteBlobs([blob.pathname]);
    throw error;
  }
}

export async function updateLegendMomentCaption(
  db: Database,
  clientId: string,
  momentId: string,
  caption: string,
): Promise<void> {
  const [row] = await db
    .update(schema.legendMoments)
    .set({ caption })
    .where(
      and(
        eq(schema.legendMoments.id, momentId),
        eq(schema.legendMoments.clientId, clientId),
      ),
    )
    .returning({ id: schema.legendMoments.id });
  if (!row) {
    throw new NotFoundError("Moment");
  }
}

/** Removes the Moment and its image. */
export async function removeLegendMoment(
  db: Database,
  clientId: string,
  momentId: string,
  deleteBlobs: DeleteBlobs,
): Promise<void> {
  const [row] = await db
    .delete(schema.legendMoments)
    .where(
      and(
        eq(schema.legendMoments.id, momentId),
        eq(schema.legendMoments.clientId, clientId),
      ),
    )
    .returning({ key: schema.legendMoments.imageKey });
  if (!row) {
    throw new NotFoundError("Moment");
  }
  if (row.key) {
    try {
      await deleteBlobs([row.key]);
    } catch {
      // ponytail: the image may linger in Blob; the Moment is already gone.
    }
  }
}

/** Saves Staff's order: `momentIds[0]` shows first. The ids must be exactly the Legend's Moments. */
export async function reorderLegendMoments(
  db: Database,
  clientId: string,
  momentIds: string[],
): Promise<void> {
  const existing = await db
    .select({ id: schema.legendMoments.id })
    .from(schema.legendMoments)
    .where(eq(schema.legendMoments.clientId, clientId));
  const current = new Set(existing.map((moment) => moment.id));
  if (
    momentIds.length !== current.size ||
    new Set(momentIds).size !== momentIds.length ||
    !momentIds.every((id) => current.has(id))
  ) {
    throw new ConflictError(
      "The Moments changed. Reload the page and try again.",
    );
  }
  if (momentIds.length === 0) return;

  // One statement, so the order is never half saved.
  const position = sql.join(
    momentIds.map((id, index) => sql`when ${id}::uuid then ${index}::integer`),
    sql` `,
  );
  await db
    .update(schema.legendMoments)
    .set({ sortOrder: sql`case ${schema.legendMoments.id} ${position} end` })
    .where(
      and(
        eq(schema.legendMoments.clientId, clientId),
        inArray(schema.legendMoments.id, momentIds),
      ),
    );
}
