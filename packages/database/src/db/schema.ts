import { and, eq, isNull, relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgSchema,
  pgTable,
  pgView,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const clientKind = pgEnum("client_kind", ["player", "coach"]);

export const clientVisibility = pgEnum("client_visibility", [
  "public",
  "private",
]);

export const contactRequestReason = pgEnum("contact_request_reason", [
  "seeking_representation",
  "looking_for_a_player",
]);

export const awardKind = pgEnum("award_kind", ["team", "individual"]);

export const contactRequestStatus = pgEnum("contact_request_status", [
  "new",
  "read",
  "archived",
]);

/** One season line of per-game averages and shooting percentages. */
export type SeasonStats = {
  season: string;
  ppg: number | null;
  rpg: number | null;
  apg: number | null;
  mpg: number | null;
  spg: number | null;
  bpg: number | null;
  fgPct: number | null;
  threePct: number | null;
  ftPct: number | null;
};

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("categories_name_lower_key").on(sql`lower(${table.name})`),
  ],
);

export const clients = pgTable(
  "clients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: clientKind("kind").notNull(),
    name: text("name"),
    nationality: text("nationality"),
    lastClub: text("last_club"),
    eurobasketLink: text("eurobasket_link"),
    visibility: clientVisibility("visibility").notNull().default("private"),
    trashedAt: timestamp("trashed_at", { withTimezone: true }),
    heightCm: integer("height_cm"),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "restrict",
    }),
    presentationImageUrl: text("presentation_image_url"),
    presentationImageKey: text("presentation_image_key"),
    birthDate: date("birth_date"),
    league: text("league"),
    bio: text("bio"),
    strengths: text("strengths").array(),
    seasonStats: jsonb("season_stats").$type<SeasonStats>(),
    /** Without "#"; the profile NEWS section shows the agency's posts tagged with it. */
    instagramHashtag: text("instagram_hashtag"),
    /** Profile link (/roster/<slug>), from the name the first time the Client goes public; then fixed. */
    slug: text("slug").unique("clients_slug_key"),
    /** Players only: shows in the landing's DTM Argentina tab instead of Worldwide. */
    dtmArgentina: boolean("dtm_argentina").notNull().default(false),
    /** Players only: shows in the landing's DTMones Fem tab (women) instead of Worldwide. */
    dtmFem: boolean("dtm_fem").notNull().default(false),
    /** The roster card's season stats, in order (dashboard keys: ppg, fgPct...); empty = default four. */
    cardStats: text("card_stats")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    /** A retired Player on the landing's Legends page, not in the roster (migrations/0016_legends.sql). */
    isLegend: boolean("is_legend").notNull().default(false),
    /** Legends: years with DTM, retirement year (optional) and the one-line highlight. */
    dtmFrom: integer("dtm_from"),
    dtmTo: integer("dtm_to"),
    retiredYear: integer("retired_year"),
    legendHighlight: text("legend_highlight"),
    /** Legends page order, Staff's drag; the first one opens on load. */
    legendOrder: integer("legend_order").notNull().default(0),
    /** Legends: the image beside the About text on the profile (migrations/0017). */
    aboutImageUrl: text("about_image_url"),
    aboutImageKey: text("about_image_key"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("clients_id_kind_key").on(table.id, table.kind),
    check(
      "clients_coach_has_no_player_facts",
      sql`${table.kind} <> 'coach' OR (
        ${table.heightCm} IS NULL
        AND ${table.categoryId} IS NULL
      )`,
    ),
    check(
      "clients_dtm_argentina_players_only",
      sql`${table.kind} = 'player' OR NOT ${table.dtmArgentina}`,
    ),
    check(
      "clients_dtm_fem_players_only",
      sql`${table.kind} = 'player' OR NOT ${table.dtmFem}`,
    ),
    check(
      "clients_one_roster_tab",
      sql`NOT (${table.dtmArgentina} AND ${table.dtmFem})`,
    ),
    check(
      "clients_legend_players_only",
      sql`${table.kind} = 'player' OR NOT ${table.isLegend}`,
    ),
  ],
);

export const playerGalleryImages = pgTable(
  "player_gallery_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").notNull(),
    clientKind: clientKind("client_kind").notNull().default("player"),
    url: text("url").notNull(),
    storageKey: text("storage_key"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.clientId, table.clientKind],
      foreignColumns: [clients.id, clients.kind],
      name: "player_gallery_images_client_fkey",
    }).onDelete("cascade"),
  ],
);

export const playerVideos = pgTable(
  "player_videos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").notNull(),
    clientKind: clientKind("client_kind").notNull().default("player"),
    youtubeUrl: text("youtube_url").notNull(),
    title: text("title"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("player_videos_kind_player", sql`${table.clientKind} = 'player'`),
    foreignKey({
      columns: [table.clientId, table.clientKind],
      foreignColumns: [clients.id, clients.kind],
      name: "player_videos_client_fkey",
    }).onDelete("cascade"),
  ],
);

export const clientCareerEntries = pgTable("client_career_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  season: text("season").notNull(),
  club: text("club").notNull(),
  league: text("league"),
  country: text("country"),
  sortOrder: integer("sort_order").notNull().default(0),
  /** The Client still plays there; only the Last club can be current. */
  isCurrent: boolean("is_current").notNull().default(false),
  /** Career's "Last club" block; at most one per Client (migrations/0013_last_club.sql). */
  isLast: boolean("is_last").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * A Player's stint with a national team (senior or youth). No `toYear` means it is
 * ongoing ("Present"); at most one ongoing stint per Client. `countryCode` is the
 * flag-icons code ("bs", "gb-eng").
 */
export const clientNationalTeams = pgTable(
  "client_national_teams",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    countryCode: text("country_code").notNull(),
    team: text("team").notNull(),
    fromYear: integer("from_year").notNull(),
    toYear: integer("to_year"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "client_national_teams_years",
      sql`${table.toYear} IS NULL OR ${table.toYear} >= ${table.fromYear}`,
    ),
    uniqueIndex("client_national_teams_one_ongoing")
      .on(table.clientId)
      .where(sql`${table.toYear} IS NULL`),
  ],
);

/** Legends: an image with a caption on the profile, in Staff's order (migrations/0018). */
export const legendMoments = pgTable(
  "legend_moments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(),
    imageKey: text("image_key"),
    caption: text("caption").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("legend_moments_client_id").on(table.clientId)],
);

export const clientAwards = pgTable("client_awards", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  detail: text("detail"),
  year: text("year"),
  kind: awardKind("kind").notNull().default("team"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const roster = pgView("roster").as((qb) =>
  qb
    .select({
      id: clients.id,
      kind: clients.kind,
      name: clients.name,
      nationality: clients.nationality,
      lastClub: clients.lastClub,
      eurobasketLink: clients.eurobasketLink,
      visibility: clients.visibility,
      heightCm: clients.heightCm,
      categoryId: clients.categoryId,
      categoryName: sql<string | null>`${categories.name}`.as("category_name"),
      presentationImageUrl: clients.presentationImageUrl,
      presentationImageKey: clients.presentationImageKey,
      createdAt: clients.createdAt,
      updatedAt: clients.updatedAt,
      // New columns go last; see migrations/0001_profile_fields.sql.
      birthDate: clients.birthDate,
      league: clients.league,
      bio: clients.bio,
      strengths: clients.strengths,
      seasonStats: clients.seasonStats,
      instagramHashtag: clients.instagramHashtag,
      slug: clients.slug,
      lastClubCurrent: sql<boolean>`EXISTS (
        SELECT 1 FROM client_career_entries
        WHERE client_career_entries.client_id = ${clients.id}
          AND client_career_entries.is_last
          AND client_career_entries.is_current
      )`.as("last_club_current"),
      dtmArgentina: clients.dtmArgentina,
      cardStats: clients.cardStats,
      isLegend: clients.isLegend,
      dtmFrom: clients.dtmFrom,
      dtmTo: clients.dtmTo,
      retiredYear: clients.retiredYear,
      legendHighlight: clients.legendHighlight,
      legendOrder: clients.legendOrder,
      aboutImageUrl: clients.aboutImageUrl,
      dtmFem: clients.dtmFem,
    })
    .from(clients)
    .leftJoin(categories, eq(clients.categoryId, categories.id))
    .where(and(eq(clients.visibility, "public"), isNull(clients.trashedAt))),
);

export const rosterGalleryImages = pgView("roster_gallery_images").as((qb) =>
  qb
    .select({
      id: playerGalleryImages.id,
      clientId: playerGalleryImages.clientId,
      url: playerGalleryImages.url,
      sortOrder: playerGalleryImages.sortOrder,
    })
    .from(playerGalleryImages)
    .innerJoin(clients, eq(playerGalleryImages.clientId, clients.id))
    .where(and(eq(clients.visibility, "public"), isNull(clients.trashedAt))),
);

export const rosterVideos = pgView("roster_videos").as((qb) =>
  qb
    .select({
      id: playerVideos.id,
      clientId: playerVideos.clientId,
      youtubeUrl: playerVideos.youtubeUrl,
      sortOrder: playerVideos.sortOrder,
      title: playerVideos.title,
      createdAt: playerVideos.createdAt,
    })
    .from(playerVideos)
    .innerJoin(clients, eq(playerVideos.clientId, clients.id))
    .where(and(eq(clients.visibility, "public"), isNull(clients.trashedAt))),
);

export const rosterCareerEntries = pgView("roster_career_entries").as((qb) =>
  qb
    .select({
      id: clientCareerEntries.id,
      clientId: clientCareerEntries.clientId,
      season: clientCareerEntries.season,
      club: clientCareerEntries.club,
      league: clientCareerEntries.league,
      country: clientCareerEntries.country,
      sortOrder: clientCareerEntries.sortOrder,
      isCurrent: clientCareerEntries.isCurrent,
      isLast: clientCareerEntries.isLast,
    })
    .from(clientCareerEntries)
    .innerJoin(clients, eq(clientCareerEntries.clientId, clients.id))
    .where(and(eq(clients.visibility, "public"), isNull(clients.trashedAt))),
);

export const rosterLegendMoments = pgView("roster_legend_moments").as((qb) =>
  qb
    .select({
      id: legendMoments.id,
      clientId: legendMoments.clientId,
      imageUrl: legendMoments.imageUrl,
      caption: legendMoments.caption,
      sortOrder: legendMoments.sortOrder,
      createdAt: legendMoments.createdAt,
    })
    .from(legendMoments)
    .innerJoin(clients, eq(legendMoments.clientId, clients.id))
    .where(and(eq(clients.visibility, "public"), isNull(clients.trashedAt))),
);

export const rosterNationalTeams = pgView("roster_national_teams").as((qb) =>
  qb
    .select({
      id: clientNationalTeams.id,
      clientId: clientNationalTeams.clientId,
      countryCode: clientNationalTeams.countryCode,
      team: clientNationalTeams.team,
      fromYear: clientNationalTeams.fromYear,
      toYear: clientNationalTeams.toYear,
    })
    .from(clientNationalTeams)
    .innerJoin(clients, eq(clientNationalTeams.clientId, clients.id))
    .where(and(eq(clients.visibility, "public"), isNull(clients.trashedAt))),
);

export const rosterAwards = pgView("roster_awards").as((qb) =>
  qb
    .select({
      id: clientAwards.id,
      clientId: clientAwards.clientId,
      title: clientAwards.title,
      detail: clientAwards.detail,
      year: clientAwards.year,
      sortOrder: clientAwards.sortOrder,
      kind: clientAwards.kind,
    })
    .from(clientAwards)
    .innerJoin(clients, eq(clientAwards.clientId, clients.id))
    .where(and(eq(clients.visibility, "public"), isNull(clients.trashedAt))),
);

export const contactRequests = pgTable("contact_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  reason: contactRequestReason("reason").notNull(),
  /** Null on messages sent before the form asked for a name. */
  firstName: text("first_name"),
  lastName: text("last_name"),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  message: text("message").notNull(),
  status: contactRequestStatus("status").notNull().default("new"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/*
 * Contact conversations (migrations/0020_contact_threads.sql): started from the /contact
 * form. contact_requests keeps the messages sent with the previous form, read-only in the
 * dashboard as Earlier messages. The landing role has no table grant here, only EXECUTE on the
 * contact_thread_* functions, which find a thread by the hash of its private link.
 */
export const contactThreadLanguage = pgEnum("contact_thread_language", [
  "en",
  "es",
]);

export const contactThreadStatus = pgEnum("contact_thread_status", [
  "new",
  "read",
  "replied",
]);

export const contactMessageAuthor = pgEnum("contact_message_author", [
  "person",
  "staff",
]);

export const contactThreads = pgTable(
  "contact_threads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reason: contactRequestReason("reason").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    /** The language the person writes in; their auto-reply uses it. */
    language: contactThreadLanguage("language").notNull(),
    /** SHA-256 of the private link token: how the landing finds the thread. */
    tokenHash: text("token_hash").notNull().unique(),
    /** The token, encrypted, so reply emails can carry the same link. */
    tokenEncrypted: text("token_encrypted").notNull(),
    status: contactThreadStatus("status").notNull().default("new"),
    /** Null until the landing reports the auto-reply; then whether it went out. */
    autoReplySent: boolean("auto_reply_sent"),
    /** When Staff last opened the conversation; later messages from the person show as new. */
    staffReadAt: timestamp("staff_read_at", { withTimezone: true }),
    /** Set when Staff close the conversation: the person can read it but not reply. */
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "contact_threads_token_hash_format",
      sql`${table.tokenHash} ~ '^[0-9a-f]{64}$'`,
    ),
  ],
);

export const contactThreadMessages = pgTable(
  "contact_thread_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    threadId: uuid("thread_id")
      .notNull()
      .references(() => contactThreads.id, { onDelete: "cascade" }),
    author: contactMessageAuthor("author").notNull(),
    body: text("body").notNull(),
    /** The Better Auth user who wrote a staff message. */
    staffUserId: text("staff_user_id"),
    /** Staff messages: whether the email to the person went out (null while sending). */
    emailSent: boolean("email_sent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("contact_thread_messages_thread").on(table.threadId, table.createdAt),
    check(
      "contact_thread_messages_body_length",
      sql`char_length(${table.body}) BETWEEN 1 AND 5000`,
    ),
  ],
);

/** One row (id 1): the hashed password of the landing Clients list, set by the Owner. */
/**
 * The Instagram API long-lived token (60 days). The dashboard renews it weekly and the
 * landing reads it for the feeds. One row; until it exists the landing uses its env token.
 */
export const instagramToken = pgTable(
  "instagram_token",
  {
    id: integer("id").primaryKey().default(1),
    accessToken: text("access_token").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    refreshedAt: timestamp("refreshed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [check("instagram_token_single_row", sql`${table.id} = 1`)],
);

export const rosterAccess = pgTable(
  "roster_access",
  {
    id: integer("id").primaryKey().default(1),
    passwordHash: text("password_hash").notNull(),
    /** Readable copy for the Owner in the dashboard; the landing role has no grant on it. */
    password: text("password"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [check("roster_access_single_row", sql`${table.id} = 1`)],
);

export const betterAuthSchema = pgSchema("better_auth");

export const user = betterAuthSchema.table("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull(),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  role: text("role"),
  banned: boolean("banned"),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires", { withTimezone: true }),
});

export const session = betterAuthSchema.table("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  impersonatedBy: text("impersonated_by"),
});

export const account = betterAuthSchema.table("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", {
    withTimezone: true,
  }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
    withTimezone: true,
  }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});

export const verification = betterAuthSchema.table("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});

export const categoriesRelations = relations(categories, ({ many }) => ({
  players: many(clients),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  category: one(categories, {
    fields: [clients.categoryId],
    references: [categories.id],
  }),
  galleryImages: many(playerGalleryImages),
  videos: many(playerVideos),
  careerEntries: many(clientCareerEntries),
  nationalTeams: many(clientNationalTeams),
  awards: many(clientAwards),
  legendMoments: many(legendMoments),
}));

export const clientCareerEntriesRelations = relations(
  clientCareerEntries,
  ({ one }) => ({
    client: one(clients, {
      fields: [clientCareerEntries.clientId],
      references: [clients.id],
    }),
  }),
);

export const clientNationalTeamsRelations = relations(
  clientNationalTeams,
  ({ one }) => ({
    client: one(clients, {
      fields: [clientNationalTeams.clientId],
      references: [clients.id],
    }),
  }),
);

export const legendMomentsRelations = relations(legendMoments, ({ one }) => ({
  client: one(clients, {
    fields: [legendMoments.clientId],
    references: [clients.id],
  }),
}));

export const clientAwardsRelations = relations(clientAwards, ({ one }) => ({
  client: one(clients, {
    fields: [clientAwards.clientId],
    references: [clients.id],
  }),
}));

export const playerGalleryImagesRelations = relations(
  playerGalleryImages,
  ({ one }) => ({
    client: one(clients, {
      fields: [playerGalleryImages.clientId, playerGalleryImages.clientKind],
      references: [clients.id, clients.kind],
    }),
  }),
);

export const playerVideosRelations = relations(playerVideos, ({ one }) => ({
  client: one(clients, {
    fields: [playerVideos.clientId, playerVideos.clientKind],
    references: [clients.id, clients.kind],
  }),
}));

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));
