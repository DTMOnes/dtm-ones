import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { schema, type Database, type SeasonStats } from "@dtm/database";

import type { Coach } from "@/types/coach";
import type { PlayerDetail, PlayerVisibility } from "@/types/player";
import { assignClientSlug } from "./clients";
import { getCoach, isCoachComplete } from "./coaches";
import { ConflictError, NotFoundError } from "./errors";
import { isClientBlobPathname, type ClientBlobKind } from "./player-blob-path";
import { eurobasketOptional, type PlayerRosterTab } from "./roster-tab";

export type DeleteBlobs = (keys: string[]) => Promise<void>;

export type PlayerImageBlob = {
  url: string;
  pathname: string;
};

export type PlayerWrite = {
  name: string;
  nationality: string;
  lastClub: string;
  heightCm?: number | null;
  categoryId?: string | null;
  presentationImageUrl?: string | null;
  eurobasketLink?: string | null;
  birthDate?: string | null;
  league?: string | null;
  bio?: string | null;
  strengths?: string[];
  seasonStats?: SeasonStats | null;
  instagramHashtag?: string | null;
  /** The roster card's stats, in order; empty = the default four. */
  cardStats?: string[];
  /** Legends only. */
  dtmFrom?: number | null;
  dtmTo?: number | null;
  retiredYear?: number | null;
  legendHighlight?: string | null;
};

export type PlayerPatch = Partial<Omit<PlayerWrite, "presentationImageUrl">>;

export type PlayerCompletenessCheck = {
  label: string;
  met: boolean;
};

type PlayerCompletenessInput = {
  name: string | null;
  nationality: string | null;
  lastClub: string | null;
  heightCm: number | null;
  categoryId: string | null;
  presentationImageUrl: string | null;
  eurobasketLink: string | null;
  /** DTM Argentina and DTM Fem Players may go without a Eurobasket link. */
  dtmArgentina?: boolean;
  dtmFem?: boolean;
  /** Legends need their years with DTM, not a Eurobasket link or a video. */
  isLegend?: boolean;
  dtmFrom?: number | null;
  dtmTo?: number | null;
  gallery: { length: number };
  videos: { length: number };
};

export function playerCompletenessChecks(
  player: PlayerCompletenessInput,
): PlayerCompletenessCheck[] {
  if (player.isLegend) {
    return [
      { label: "Name", met: Boolean(player.name?.trim()) },
      { label: "Nationality", met: Boolean(player.nationality?.trim()) },
      {
        label: "Years with DTM",
        met: player.dtmFrom != null && player.dtmTo != null,
      },
      { label: "Category", met: Boolean(player.categoryId) },
      {
        label: "Presentation image",
        met: Boolean(player.presentationImageUrl),
      },
      { label: "Gallery image", met: player.gallery.length > 0 },
    ];
  }
  return [
    { label: "Name", met: Boolean(player.name?.trim()) },
    { label: "Nationality", met: Boolean(player.nationality?.trim()) },
    { label: "Last club", met: Boolean(player.lastClub?.trim()) },
    { label: "Height", met: player.heightCm != null },
    { label: "Category", met: Boolean(player.categoryId) },
    {
      label: "Presentation image",
      met: Boolean(player.presentationImageUrl),
    },
    ...(eurobasketOptional(player)
      ? []
      : [
          {
            label: "Eurobasket link",
            met: Boolean(player.eurobasketLink?.trim()),
          },
        ]),
    { label: "Gallery image", met: player.gallery.length > 0 },
    { label: "Video", met: player.videos.length > 0 },
  ];
}

export function playerCompletenessGaps(
  player: PlayerCompletenessInput,
): string[] {
  return playerCompletenessChecks(player)
    .filter((check) => !check.met)
    .map((check) => check.label);
}

function isPlayerComplete(player: PlayerCompletenessInput): boolean {
  return playerCompletenessGaps(player).length === 0;
}

function postgresError(error: unknown): object | null {
  let current: unknown = error;
  while (typeof current === "object" && current !== null) {
    if ("code" in current && typeof current.code === "string") {
      return current;
    }
    current = "cause" in current ? current.cause : undefined;
  }
  return null;
}

function isForeignKeyViolation(error: unknown): boolean {
  const pgError = postgresError(error);
  return pgError !== null && "code" in pgError && pgError.code === "23503";
}

export async function getPlayer(
  db: Database,
  id: string,
): Promise<PlayerDetail | null> {
  const row = await db.query.clients.findFirst({
    columns: {
      id: true,
      name: true,
      nationality: true,
      lastClub: true,
      eurobasketLink: true,
      visibility: true,
      heightCm: true,
      categoryId: true,
      presentationImageUrl: true,
      birthDate: true,
      league: true,
      bio: true,
      strengths: true,
      seasonStats: true,
      instagramHashtag: true,
      dtmArgentina: true,
      dtmFem: true,
      cardStats: true,
      isLegend: true,
      dtmFrom: true,
      dtmTo: true,
      retiredYear: true,
      legendHighlight: true,
      aboutImageUrl: true,
    },
    where: and(
      eq(schema.clients.id, id),
      eq(schema.clients.kind, "player"),
      isNull(schema.clients.trashedAt),
    ),
    with: {
      category: {
        columns: {
          name: true,
        },
      },
      galleryImages: {
        columns: {
          id: true,
          url: true,
        },
        orderBy: [
          asc(schema.playerGalleryImages.sortOrder),
          asc(schema.playerGalleryImages.createdAt),
        ],
      },
      videos: {
        columns: {
          id: true,
          youtubeUrl: true,
          title: true,
        },
        // Staff's order; ties: newest first (same as the landing).
        orderBy: [
          asc(schema.playerVideos.sortOrder),
          desc(schema.playerVideos.createdAt),
        ],
      },
      legendMoments: {
        columns: {
          id: true,
          imageUrl: true,
          caption: true,
        },
        orderBy: [
          asc(schema.legendMoments.sortOrder),
          asc(schema.legendMoments.createdAt),
        ],
      },
    },
  });

  if (!row) {
    return null;
  }

  const { category, galleryImages, videos, legendMoments, ...player } = row;
  return {
    ...player,
    categoryName: category?.name ?? null,
    gallery: galleryImages,
    moments: legendMoments,
    videos,
  };
}

export async function createPlayer(
  db: Database,
  input: PlayerWrite,
): Promise<PlayerDetail> {
  try {
    const [row] = await db
      .insert(schema.clients)
      .values({
        kind: "player",
        name: input.name,
        nationality: input.nationality,
        lastClub: input.lastClub,
        visibility: "private",
        heightCm: input.heightCm ?? null,
        categoryId: input.categoryId ?? null,
        presentationImageUrl: input.presentationImageUrl ?? null,
        eurobasketLink: input.eurobasketLink ?? null,
        birthDate: input.birthDate ?? null,
        league: input.league ?? null,
        bio: input.bio ?? null,
        strengths: input.strengths ?? [],
        seasonStats: input.seasonStats ?? null,
        instagramHashtag: input.instagramHashtag ?? null,
      })
      .returning({ id: schema.clients.id });

    if (!row) {
      throw new Error("createPlayer returned no row");
    }

    const player = await getPlayer(db, row.id);
    if (!player) {
      throw new Error("createPlayer could not load player");
    }

    return player;
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      throw new NotFoundError("Category");
    }

    throw error;
  }
}

export async function updatePlayer(
  db: Database,
  id: string,
  patch: PlayerPatch,
): Promise<PlayerDetail> {
  const existing = await getPlayer(db, id);
  if (!existing) {
    throw new NotFoundError("Player");
  }

  const next = {
    name: patch.name ?? existing.name,
    nationality: patch.nationality ?? existing.nationality,
    lastClub: patch.lastClub ?? existing.lastClub,
    heightCm: patch.heightCm === undefined ? existing.heightCm : patch.heightCm,
    categoryId:
      patch.categoryId === undefined ? existing.categoryId : patch.categoryId,
    presentationImageUrl: existing.presentationImageUrl,
    eurobasketLink:
      patch.eurobasketLink === undefined
        ? existing.eurobasketLink
        : patch.eurobasketLink,
    dtmArgentina: existing.dtmArgentina,
    dtmFem: existing.dtmFem,
    isLegend: existing.isLegend,
    dtmFrom: patch.dtmFrom === undefined ? existing.dtmFrom : patch.dtmFrom,
    dtmTo: patch.dtmTo === undefined ? existing.dtmTo : patch.dtmTo,
    gallery: existing.gallery,
    videos: existing.videos,
  };

  if (existing.visibility === "public" && !isPlayerComplete(next)) {
    throw new ConflictError(
      "A Player cannot be public unless the profile is complete.",
    );
  }

  try {
    await db
      .update(schema.clients)
      .set({
        name: next.name,
        nationality: next.nationality,
        lastClub: next.lastClub,
        heightCm: next.heightCm,
        categoryId: next.categoryId,
        presentationImageUrl: next.presentationImageUrl,
        eurobasketLink: next.eurobasketLink,
        birthDate:
          patch.birthDate === undefined ? existing.birthDate : patch.birthDate,
        league: patch.league === undefined ? existing.league : patch.league,
        bio: patch.bio === undefined ? existing.bio : patch.bio,
        strengths: patch.strengths ?? existing.strengths,
        seasonStats:
          patch.seasonStats === undefined
            ? existing.seasonStats
            : patch.seasonStats,
        instagramHashtag:
          patch.instagramHashtag === undefined
            ? existing.instagramHashtag
            : patch.instagramHashtag,
        cardStats: patch.cardStats ?? existing.cardStats,
        dtmFrom: next.dtmFrom,
        dtmTo: next.dtmTo,
        retiredYear:
          patch.retiredYear === undefined
            ? existing.retiredYear
            : patch.retiredYear,
        legendHighlight:
          patch.legendHighlight === undefined
            ? existing.legendHighlight
            : patch.legendHighlight,
        updatedAt: new Date(),
      })
      .where(eq(schema.clients.id, id));
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      throw new NotFoundError("Category");
    }

    throw error;
  }

  const player = await getPlayer(db, id);
  if (!player) {
    throw new NotFoundError("Player");
  }

  return player;
}

/** The landing tab: Worldwide, DTM Argentina or DTM Fem (only there). */
export async function setPlayerRosterTab(
  db: Database,
  id: string,
  rosterTab: PlayerRosterTab,
): Promise<void> {
  const tabs = {
    dtmArgentina: rosterTab === "argentina",
    dtmFem: rosterTab === "fem",
  };
  // Worldwide needs the Eurobasket link, so a public Player can't move there without it.
  const existing = await getPlayer(db, id);
  if (
    existing?.visibility === "public" &&
    !isPlayerComplete({ ...existing, ...tabs })
  ) {
    throw new ConflictError(
      "Add the Eurobasket link before moving this public Player to Worldwide.",
    );
  }

  const [row] = await db
    .update(schema.clients)
    .set({ ...tabs, updatedAt: new Date() })
    .where(
      and(
        eq(schema.clients.id, id),
        eq(schema.clients.kind, "player"),
        isNull(schema.clients.trashedAt),
      ),
    )
    .returning({ id: schema.clients.id });

  if (!row) {
    throw new NotFoundError("Player");
  }
}

export async function setPlayerVisibility(
  db: Database,
  id: string,
  visibility: PlayerVisibility,
): Promise<PlayerDetail> {
  const existing = await getPlayer(db, id);
  if (!existing) {
    throw new NotFoundError("Player");
  }

  if (visibility === "public" && !isPlayerComplete(existing)) {
    throw new ConflictError(
      "A Player cannot be public unless the profile is complete.",
    );
  }

  await db
    .update(schema.clients)
    .set({ visibility, updatedAt: new Date() })
    .where(eq(schema.clients.id, id));
  if (visibility === "public") {
    await assignClientSlug(db, id);
  }

  const player = await getPlayer(db, id);
  if (!player) {
    throw new NotFoundError("Player");
  }

  return player;
}

export async function addPlayerVideo(
  db: Database,
  playerId: string,
  youtubeUrl: string,
  title: string | null = null,
): Promise<{ id: string; youtubeUrl: string; title: string | null }> {
  const existing = await getPlayer(db, playerId);
  if (!existing) {
    throw new NotFoundError("Player");
  }

  const [row] = await db
    .insert(schema.playerVideos)
    .values({
      clientId: playerId,
      clientKind: "player",
      youtubeUrl,
      title,
      // New videos go first; Staff can drag them down.
      sortOrder: sql`(select coalesce(min(${schema.playerVideos.sortOrder}), 1) - 1 from ${schema.playerVideos} where ${schema.playerVideos.clientId} = ${playerId})`,
    })
    .returning({
      id: schema.playerVideos.id,
      youtubeUrl: schema.playerVideos.youtubeUrl,
      title: schema.playerVideos.title,
    });

  if (!row) {
    throw new Error("addPlayerVideo returned no row");
  }

  return row;
}

export async function updatePlayerVideo(
  db: Database,
  playerId: string,
  videoId: string,
  youtubeUrl: string,
  title: string | null = null,
): Promise<void> {
  const [row] = await db
    .update(schema.playerVideos)
    .set({ youtubeUrl, title })
    .where(
      and(
        eq(schema.playerVideos.id, videoId),
        eq(schema.playerVideos.clientId, playerId),
      ),
    )
    .returning({ id: schema.playerVideos.id });

  if (!row) {
    throw new NotFoundError("Video");
  }
}

export async function removePlayerVideo(
  db: Database,
  playerId: string,
  videoId: string,
): Promise<void> {
  const existing = await getPlayer(db, playerId);
  const nextVideos = existing?.videos.filter((video) => video.id !== videoId);
  if (
    existing?.visibility === "public" &&
    nextVideos &&
    !isPlayerComplete({ ...existing, videos: nextVideos })
  ) {
    throw new ConflictError(
      "A Player cannot be public unless the profile is complete.",
    );
  }

  const [row] = await db
    .delete(schema.playerVideos)
    .where(
      and(
        eq(schema.playerVideos.id, videoId),
        eq(schema.playerVideos.clientId, playerId),
      ),
    )
    .returning({ id: schema.playerVideos.id });

  if (!row) {
    throw new NotFoundError("Video");
  }
}

/**
 * Saves the order Staff dragged the videos into: `videoIds[0]` shows first on the
 * profile. The ids must be exactly the Player's videos.
 */
export async function reorderPlayerVideos(
  db: Database,
  playerId: string,
  videoIds: string[],
): Promise<void> {
  const existing = await getPlayer(db, playerId);
  if (!existing) {
    throw new NotFoundError("Player");
  }
  const current = new Set(existing.videos.map((video) => video.id));
  if (
    videoIds.length !== current.size ||
    new Set(videoIds).size !== videoIds.length ||
    !videoIds.every((id) => current.has(id))
  ) {
    throw new ConflictError(
      "The videos changed. Reload the page and try again.",
    );
  }
  if (videoIds.length === 0) return;

  // One statement, so the order is never half saved.
  const position = sql.join(
    videoIds.map((id, index) => sql`when ${id}::uuid then ${index}::integer`),
    sql` `,
  );
  await db
    .update(schema.playerVideos)
    .set({ sortOrder: sql`case ${schema.playerVideos.id} ${position} end` })
    .where(
      and(
        eq(schema.playerVideos.clientId, playerId),
        inArray(schema.playerVideos.id, videoIds),
      ),
    );
}

function imageBlobKind(
  clientId: string,
  slot: "presentation" | "gallery",
  pathname: string,
): ClientBlobKind | null {
  if (isClientBlobPathname("player", clientId, slot, pathname)) {
    return "player";
  }
  if (isClientBlobPathname("coach", clientId, slot, pathname)) {
    return "coach";
  }
  return null;
}

export async function commitPresentationImage(
  db: Database,
  clientId: string,
  blob: PlayerImageBlob,
  deleteBlobs: DeleteBlobs,
): Promise<PlayerDetail | Coach> {
  const kind = imageBlobKind(clientId, "presentation", blob.pathname);
  if (!kind) {
    await deleteBlobs([blob.pathname]);
    throw new ConflictError(
      "This image does not belong to this Client. Reload the page and try again.",
    );
  }

  const existing = await db.query.clients.findFirst({
    columns: {
      id: true,
      presentationImageKey: true,
    },
    where: and(
      eq(schema.clients.id, clientId),
      eq(schema.clients.kind, kind),
      isNull(schema.clients.trashedAt),
    ),
  });

  if (!existing) {
    await deleteBlobs([blob.pathname]);
    throw new NotFoundError(kind === "player" ? "Player" : "Coach");
  }

  try {
    await db
      .update(schema.clients)
      .set({
        presentationImageUrl: blob.url,
        presentationImageKey: blob.pathname,
        updatedAt: new Date(),
      })
      .where(eq(schema.clients.id, clientId));
  } catch (error) {
    await deleteBlobs([blob.pathname]);
    throw error;
  }

  const previousKey = existing.presentationImageKey;
  if (previousKey && previousKey !== blob.pathname) {
    try {
      await deleteBlobs([previousKey]);
    } catch {
      // ponytail: old object may linger until Trash; the new URL is already stored.
    }
  }

  if (kind === "player") {
    const player = await getPlayer(db, clientId);
    if (!player) {
      throw new NotFoundError("Player");
    }

    return player;
  }

  const coach = await getCoach(db, clientId);
  if (!coach) {
    throw new NotFoundError("Coach");
  }

  return coach;
}

export async function clearPresentationImage(
  db: Database,
  clientId: string,
  deleteBlobs: DeleteBlobs,
): Promise<PlayerDetail | Coach> {
  const existing = await db.query.clients.findFirst({
    columns: {
      id: true,
      kind: true,
      presentationImageKey: true,
    },
    where: and(
      eq(schema.clients.id, clientId),
      isNull(schema.clients.trashedAt),
    ),
  });

  if (!existing) {
    throw new NotFoundError("Client");
  }

  if (existing.kind === "player") {
    const player = await getPlayer(db, clientId);
    if (!player) {
      throw new NotFoundError("Player");
    }

    if (
      player.visibility === "public" &&
      !isPlayerComplete({ ...player, presentationImageUrl: null })
    ) {
      throw new ConflictError(
        "A Player cannot be public unless the profile is complete.",
      );
    }
  } else {
    const coach = await getCoach(db, clientId);
    if (!coach) {
      throw new NotFoundError("Coach");
    }

    if (
      coach.visibility === "public" &&
      !isCoachComplete({ ...coach, presentationImageUrl: null })
    ) {
      throw new ConflictError(
        "A Coach cannot be public unless the profile is complete.",
      );
    }
  }

  await db
    .update(schema.clients)
    .set({
      presentationImageUrl: null,
      presentationImageKey: null,
      updatedAt: new Date(),
    })
    .where(eq(schema.clients.id, clientId));

  if (existing.presentationImageKey) {
    await deleteBlobs([existing.presentationImageKey]);
  }

  if (existing.kind === "player") {
    const player = await getPlayer(db, clientId);
    if (!player) {
      throw new NotFoundError("Player");
    }

    return player;
  }

  const coach = await getCoach(db, clientId);
  if (!coach) {
    throw new NotFoundError("Coach");
  }

  return coach;
}

export async function addPlayerGalleryImage(
  db: Database,
  clientId: string,
  blob: PlayerImageBlob,
  deleteBlobs: DeleteBlobs,
): Promise<{ id: string; url: string }> {
  const kind = imageBlobKind(clientId, "gallery", blob.pathname);
  if (!kind) {
    await deleteBlobs([blob.pathname]);
    throw new ConflictError(
      "This image does not belong to this Client. Reload the page and try again.",
    );
  }

  const existing =
    kind === "player"
      ? await getPlayer(db, clientId)
      : await getCoach(db, clientId);
  if (!existing) {
    await deleteBlobs([blob.pathname]);
    throw new NotFoundError(kind === "player" ? "Player" : "Coach");
  }

  try {
    const [row] = await db
      .insert(schema.playerGalleryImages)
      .values({
        clientId,
        clientKind: kind,
        url: blob.url,
        storageKey: blob.pathname,
        sortOrder: existing.gallery.length,
      })
      .returning({
        id: schema.playerGalleryImages.id,
        url: schema.playerGalleryImages.url,
      });

    if (!row) {
      throw new Error("addPlayerGalleryImage returned no row");
    }

    return row;
  } catch (error) {
    await deleteBlobs([blob.pathname]);
    throw error;
  }
}

export async function removePlayerGalleryImage(
  db: Database,
  clientId: string,
  imageId: string,
  deleteBlobs: DeleteBlobs,
): Promise<void> {
  const image = await db.query.playerGalleryImages.findFirst({
    columns: {
      id: true,
      storageKey: true,
    },
    where: and(
      eq(schema.playerGalleryImages.id, imageId),
      eq(schema.playerGalleryImages.clientId, clientId),
    ),
  });

  if (!image) {
    throw new NotFoundError("Image");
  }

  const player = await getPlayer(db, clientId);
  if (player) {
    const nextGallery = player.gallery.filter((item) => item.id !== imageId);
    if (
      player.visibility === "public" &&
      !isPlayerComplete({ ...player, gallery: nextGallery })
    ) {
      throw new ConflictError(
        "A Player cannot be public unless the profile is complete.",
      );
    }
  } else {
    const coach = await getCoach(db, clientId);
    if (coach) {
      const nextGallery = coach.gallery.filter((item) => item.id !== imageId);
      if (
        coach.visibility === "public" &&
        !isCoachComplete({ ...coach, gallery: nextGallery })
      ) {
        throw new ConflictError(
          "A Coach cannot be public unless the profile is complete.",
        );
      }
    }
  }

  await db
    .delete(schema.playerGalleryImages)
    .where(eq(schema.playerGalleryImages.id, imageId));

  if (image.storageKey) {
    await deleteBlobs([image.storageKey]);
  }
}

/** A Legend's image beside the About text: stores it and deletes the one it replaces. */
export async function commitAboutImage(
  db: Database,
  clientId: string,
  blob: PlayerImageBlob,
  deleteBlobs: DeleteBlobs,
): Promise<PlayerDetail> {
  const existing = await db.query.clients.findFirst({
    columns: { aboutImageKey: true },
    where: and(
      eq(schema.clients.id, clientId),
      eq(schema.clients.isLegend, true),
      isNull(schema.clients.trashedAt),
    ),
  });
  if (
    !existing ||
    !isClientBlobPathname("player", clientId, "about", blob.pathname)
  ) {
    await deleteBlobs([blob.pathname]);
    throw existing
      ? new ConflictError(
          "This image does not belong to this Client. Reload the page and try again.",
        )
      : new NotFoundError("Legend");
  }

  try {
    await db
      .update(schema.clients)
      .set({
        aboutImageUrl: blob.url,
        aboutImageKey: blob.pathname,
        updatedAt: new Date(),
      })
      .where(eq(schema.clients.id, clientId));
  } catch (error) {
    await deleteBlobs([blob.pathname]);
    throw error;
  }

  if (existing.aboutImageKey && existing.aboutImageKey !== blob.pathname) {
    try {
      await deleteBlobs([existing.aboutImageKey]);
    } catch {
      // ponytail: old object may linger until Trash; the new URL is already stored.
    }
  }

  const player = await getPlayer(db, clientId);
  if (!player) {
    throw new NotFoundError("Legend");
  }
  return player;
}

/** Removes a Legend's About image. Optional, so it never blocks Visibility. */
export async function clearAboutImage(
  db: Database,
  clientId: string,
  deleteBlobs: DeleteBlobs,
): Promise<void> {
  const [row] = await db
    .select({ key: schema.clients.aboutImageKey })
    .from(schema.clients)
    .where(
      and(eq(schema.clients.id, clientId), isNull(schema.clients.trashedAt)),
    );
  if (!row) {
    throw new NotFoundError("Legend");
  }

  await db
    .update(schema.clients)
    .set({ aboutImageUrl: null, aboutImageKey: null, updatedAt: new Date() })
    .where(eq(schema.clients.id, clientId));

  if (row.key) {
    await deleteBlobs([row.key]);
  }
}
