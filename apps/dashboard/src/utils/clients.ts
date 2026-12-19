import {
  and,
  asc,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  isNull,
  like,
  or,
  sql,
  type AnyColumn,
} from "drizzle-orm";
import { schema, type Database } from "@dtm/database";

import { clubSearchKey } from "@/utils/career-suggestions";
import { slugify } from "@/utils/categories";
import type { PlayerRosterTab } from "@/utils/roster-tab";

export type ClientKind = "player" | "coach";

export type ClientListItem = {
  id: string;
  kind: ClientKind;
  name: string | null;
  visibility: "public" | "private";
};

export function clientDisplayName(
  kind: ClientKind,
  name: string | null,
): string {
  const trimmed = name?.trim();
  if (trimmed) {
    return trimmed;
  }

  return kind === "player" ? "Untitled Player" : "Untitled Coach";
}

export function kindLabel(kind: ClientKind): string {
  return kind === "player" ? "Player" : "Coach";
}

export async function createClient(
  db: Database,
  input: { kind: ClientKind },
): Promise<ClientListItem> {
  const [row] = await db
    .insert(schema.clients)
    .values({
      kind: input.kind,
      visibility: "private",
    })
    .returning({
      id: schema.clients.id,
      kind: schema.clients.kind,
      name: schema.clients.name,
      visibility: schema.clients.visibility,
    });

  if (!row) {
    throw new Error("createClient returned no row");
  }

  return row;
}

/**
 * Gives a Client its profile link (/roster/<slug>) from its name, once: later
 * renames keep the slug so shared links keep working. Repeated names get -2, -3.
 */
export async function assignClientSlug(
  db: Database,
  id: string,
): Promise<void> {
  const client = await db.query.clients.findFirst({
    columns: { name: true, slug: true },
    where: eq(schema.clients.id, id),
  });
  const base = slugify(client?.name ?? "");
  if (!client || client.slug || !base) {
    return;
  }

  const taken = new Set(
    (
      await db
        .select({ slug: schema.clients.slug })
        .from(schema.clients)
        .where(like(schema.clients.slug, `${base}%`))
    ).map((row) => row.slug),
  );
  let slug = base;
  for (let n = 2; taken.has(slug); n++) {
    slug = `${base}-${n}`;
  }

  await db
    .update(schema.clients)
    .set({ slug })
    .where(and(eq(schema.clients.id, id), isNull(schema.clients.slug)));
}

/** A Clients list row: what the list and grid views show. */
export type ClientListRow = ClientListItem & {
  presentationImageUrl: string | null;
  categoryName: string | null;
  dtmArgentina: boolean;
  dtmFem: boolean;
  /**
   * What the search matched in Career: "Boca Juniors · 2024/2025", with the
   * league when that matched, or an award, "🏆 LNB Champion · 2023".
   */
  careerMatches: string[];
};

// Without the unaccent extension: the accents a club name is likely to carry.
const ACCENTED = "áàäâãéèëêíìïîóòöôõúùüûñç";
const PLAIN = "aaaaaeeeeiiiiooooouuuunc";

/** A column matches the search ignoring case and accents: "junin" finds "Junín". */
function matchesSearch(column: AnyColumn, q: string) {
  return sql`translate(${column}, ${ACCENTED + ACCENTED.toUpperCase()}, ${PLAIN + PLAIN.toUpperCase()}) ilike ${`%${clubSearchKey(q)}%`}`;
}

function careerMatchesSearch(q: string) {
  return or(
    matchesSearch(schema.clientCareerEntries.club, q),
    matchesSearch(schema.clientCareerEntries.league, q),
  );
}

export async function listClients(
  db: Database,
  options: {
    kind?: ClientKind;
    visibility?: ClientListItem["visibility"];
    categoryId?: string;
    /** The landing tab: Players in Worldwide, DTM Argentina or DTM Fem. */
    rosterTab?: PlayerRosterTab;
    q?: string;
    /** By date added; newest first unless "oldest". */
    order?: "newest" | "oldest";
  } = {},
): Promise<ClientListRow[]> {
  const q = options.q?.trim();

  const rows = await db.query.clients.findMany({
    columns: {
      id: true,
      kind: true,
      name: true,
      visibility: true,
      presentationImageUrl: true,
      dtmArgentina: true,
      dtmFem: true,
    },
    with: { category: { columns: { name: true } } },
    where: and(
      isNull(schema.clients.trashedAt),
      // Legends have their own list.
      eq(schema.clients.isLegend, false),
      options.kind ? eq(schema.clients.kind, options.kind) : undefined,
      options.visibility
        ? eq(schema.clients.visibility, options.visibility)
        : undefined,
      options.categoryId
        ? eq(schema.clients.categoryId, options.categoryId)
        : undefined,
      options.rosterTab
        ? and(
            eq(schema.clients.kind, "player"),
            eq(schema.clients.dtmArgentina, options.rosterTab === "argentina"),
            eq(schema.clients.dtmFem, options.rosterTab === "fem"),
          )
        : undefined,
      // The search finds a name, or a club, league or award in the Client's Career.
      q
        ? or(
            ilike(schema.clients.name, `%${q}%`),
            exists(
              db
                .select({ one: schema.clientCareerEntries.id })
                .from(schema.clientCareerEntries)
                .where(
                  and(
                    eq(schema.clientCareerEntries.clientId, schema.clients.id),
                    careerMatchesSearch(q),
                  ),
                ),
            ),
            exists(
              db
                .select({ one: schema.clientAwards.id })
                .from(schema.clientAwards)
                .where(
                  and(
                    eq(schema.clientAwards.clientId, schema.clients.id),
                    matchesSearch(schema.clientAwards.title, q),
                  ),
                ),
            ),
          )
        : undefined,
    ),
    orderBy: [
      options.order === "oldest"
        ? asc(schema.clients.createdAt)
        : desc(schema.clients.createdAt),
    ],
  });

  const clubs = new Map<string, string[]>();
  if (q && rows.length > 0) {
    const ids = rows.map((row) => row.id);
    const [entries, awards] = await Promise.all([
      db
        .select({
          clientId: schema.clientCareerEntries.clientId,
          club: schema.clientCareerEntries.club,
          league: schema.clientCareerEntries.league,
          season: schema.clientCareerEntries.season,
        })
        .from(schema.clientCareerEntries)
        .where(
          and(
            inArray(schema.clientCareerEntries.clientId, ids),
            careerMatchesSearch(q),
          ),
        )
        .orderBy(desc(schema.clientCareerEntries.season)),
      db
        .select({
          clientId: schema.clientAwards.clientId,
          title: schema.clientAwards.title,
          year: schema.clientAwards.year,
        })
        .from(schema.clientAwards)
        .where(
          and(
            inArray(schema.clientAwards.clientId, ids),
            matchesSearch(schema.clientAwards.title, q),
          ),
        )
        .orderBy(desc(schema.clientAwards.year)),
    ]);
    const search = clubSearchKey(q);
    const add = (clientId: string, parts: Array<string | null>) =>
      clubs.set(clientId, [
        ...(clubs.get(clientId) ?? []),
        parts.filter(Boolean).join(" · "),
      ]);
    for (const entry of entries) {
      const leagueMatched =
        !clubSearchKey(entry.club).includes(search) && entry.league;
      add(entry.clientId, [
        entry.club,
        leagueMatched ? entry.league : null,
        entry.season,
      ]);
    }
    for (const award of awards) {
      add(award.clientId, [`🏆 ${award.title}`, award.year]);
    }
  }

  return rows.map(({ category, ...row }) => ({
    ...row,
    categoryName: category?.name ?? null,
    careerMatches: clubs.get(row.id) ?? [],
  }));
}
