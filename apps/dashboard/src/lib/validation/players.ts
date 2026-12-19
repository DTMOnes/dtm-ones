import { z } from "zod";
import {
  CARD_STATS,
  CARD_STATS_MAX,
  type CardStatKey,
} from "@/config/card-stats";
import { PLAYER_BLOB_SLOTS } from "@/utils/player-blob-path";

const requiredText = z.string().trim().min(1);

const optionalCategoryId = z.preprocess(
  (value) => (value === "" || value === undefined ? null : value),
  z.uuid().nullable(),
);

const optionalHeightCm = z.preprocess((value) => {
  if (value == null || value === "") {
    return null;
  }

  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? null : Number(trimmed);
  }

  return value;
}, z.number().int().positive().nullable());

const optionalUrl = z.preprocess(
  (value) => (value === "" || value === undefined ? null : value),
  z.url().nullable(),
);

const optionalText = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? null : (value ?? null),
  z.string().trim().nullable(),
);

/** Staff types DD-MM-YYYY (or with / or .); the database keeps YYYY-MM-DD. */
const optionalDate = z.preprocess((value) => {
  if (typeof value !== "string") return value ?? null;
  const text = value.trim();
  if (text === "") return null;
  const match = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  return match
    ? `${match[3]}-${match[2]!.padStart(2, "0")}-${match[1]!.padStart(2, "0")}`
    : text;
}, z.iso.date("Use the format DD-MM-YYYY.").nullable());

const optionalStat = z.preprocess((value) => {
  if (value == null || value === "") {
    return null;
  }

  return typeof value === "string" ? Number(value.trim()) : value;
}, z.number("Enter a number.").nonnegative().nullable());

/** One strength per line; blank lines are dropped. */
const strengthsList = z.preprocess(
  (value) =>
    typeof value === "string"
      ? value
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
      : (value ?? []),
  // Checked on the whole list, so the error sits on the Strengths field (the form
  // shows "strengths", not "strengths.1").
  z
    .array(z.string())
    .max(8, "Up to 8 strengths.")
    .refine((lines) => lines.every((line) => line.length <= 200), {
      message: "Each strength can be up to 200 characters.",
    }),
);

/** All stat fields empty means no season line; any stat requires a season. */
const seasonStats = z.preprocess(
  (value) => value ?? {},
  z
    .object({
      season: optionalText,
      ppg: optionalStat,
      rpg: optionalStat,
      apg: optionalStat,
      mpg: optionalStat,
      spg: optionalStat,
      bpg: optionalStat,
      fgPct: optionalStat,
      threePct: optionalStat,
      ftPct: optionalStat,
    })
    .refine(
      (stats) =>
        stats.season !== null ||
        Object.values(stats).every((value) => value === null),
      { message: "Enter the season for these stats.", path: ["season"] },
    )
    .transform((stats) =>
      stats.season === null ? null : { ...stats, season: stats.season },
    ),
);

/** Instagram hashtag without "#": letters, numbers and underscores only. */
export const instagramHashtag = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value ?? null;
    const tag = value.trim().replace(/^#+/, "");
    return tag === "" ? null : tag;
  },
  z
    .string()
    .regex(/^[\p{L}\p{N}_]+$/u, "Use letters, numbers and _ only, no spaces.")
    .max(100)
    .nullable(),
);

export const youtubeUrlSchema = z
  .string()
  .trim()
  .refine((value) => {
    if (!URL.canParse(value)) {
      return false;
    }

    const host = new URL(value).hostname.replace(/^www\./, "").toLowerCase();
    return (
      host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be"
    );
  }, "Enter a YouTube URL.");

/** A four-digit year, or empty. */
const optionalYear = z
  .preprocess((value) => {
    if (typeof value !== "string") return value;
    return value.trim() === "" ? null : Number(value.trim());
  }, z.number("Enter a year, like 2015.").int("Enter a year, like 2015.").min(1900, "Enter a year, like 2015.").max(2100, "Enter a year, like 2015.").nullable())
  .optional();

export const updatePlayerSchema = z
  .object({
    id: z.uuid(),
    name: requiredText,
    nationality: requiredText,
    heightCm: optionalHeightCm,
    categoryId: optionalCategoryId,
    eurobasketLink: optionalUrl,
    birthDate: optionalDate,
    bio: optionalText,
    strengths: strengthsList,
    seasonStats,
    instagramHashtag,
    // The roster card's stats, in order; empty means the default four.
    cardStats: z
      .array(
        z.enum(
          CARD_STATS.map(({ key }) => key) as [CardStatKey, ...CardStatKey[]],
        ),
      )
      .max(CARD_STATS_MAX, `Up to ${CARD_STATS_MAX} stats on the card.`)
      .optional(),
    // Legends only; a Player's form leaves them out.
    dtmFrom: optionalYear,
    dtmTo: optionalYear,
    retiredYear: optionalYear,
    legendHighlight: z
      .preprocess(
        (value) =>
          typeof value === "string" && value.trim() === "" ? null : value,
        z.string().trim().max(120, "Up to 120 characters.").nullable(),
      )
      .optional(),
  })
  .refine(
    (player) =>
      player.dtmFrom == null ||
      player.dtmTo == null ||
      player.dtmTo >= player.dtmFrom,
    { message: "The last year can't be before the first.", path: ["dtmTo"] },
  );

export const setPlayerVisibilitySchema = z.object({
  id: z.uuid(),
  visibility: z.enum(["public", "private"]),
});

export const setPlayerRosterTabSchema = z.object({
  id: z.uuid(),
  rosterTab: z.enum(["worldwide", "argentina", "fem"]),
});

export const addPlayerVideoSchema = z.object({
  playerId: z.uuid(),
  youtubeUrl: youtubeUrlSchema,
  title: optionalText,
});

export const updatePlayerVideoSchema = addPlayerVideoSchema.extend({
  videoId: z.uuid(),
});

export const removePlayerVideoSchema = z.object({
  playerId: z.uuid(),
  videoId: z.uuid(),
});

export const reorderPlayerVideosSchema = z.object({
  playerId: z.uuid(),
  videoIds: z.array(z.uuid()).max(100),
});

export const playerBlobClientPayloadSchema = z.object({
  clientId: z.uuid(),
  kind: z.enum(["player", "coach"]),
  slot: z.enum(PLAYER_BLOB_SLOTS),
});

export const commitPlayerImageSchema = z.object({
  clientId: z.uuid(),
  url: z.url(),
  pathname: z.string().trim().min(1),
});

export const clearPresentationImageSchema = z.object({
  clientId: z.uuid(),
});

export const updateLegendMomentSchema = z
  .object({
    clientId: z.uuid(),
    momentId: z.uuid(),
    title: z.string().trim().max(120, "Up to 120 characters."),
    description: z.string().trim().max(2000, "Up to 2000 characters."),
  })
  .refine((moment) => moment.title || !moment.description, {
    message: "Write a title for this text.",
    path: ["title"],
  });

export const removeLegendMomentSchema = z.object({
  clientId: z.uuid(),
  momentId: z.uuid(),
});

export const reorderLegendMomentsSchema = z.object({
  clientId: z.uuid(),
  momentIds: z.array(z.uuid()).max(100),
});

export const removePlayerGalleryImageSchema = z.object({
  clientId: z.uuid(),
  imageId: z.uuid(),
});
