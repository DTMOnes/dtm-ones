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
} from "drizzle-orm";
import { schema, type Database } from "@dtm/database";

import { clubSearchKey } from "@/utils/career-clubs";
import { slugify } from "@/utils/categories";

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
  /** When the search matched a club in Career: "Boca Juniors · 2024/2025". */
  clubMatches: string[];
};

// Without the unaccent extension: the accents a club name is likely to carry.
const ACCENTED = "áàäâãéèëêíìïîóòöôõúùüûñç";
const PLAIN = "aaaaaeeeeiiiiooooouuuunc";

/** A Career club matches the search ignoring case and accents: "junin" finds "Junín". */
function clubMatchesSearch(q: string) {
  return sql`translate(${schema.clientCareerEntries.club}, ${ACCENTED + ACCENTED.toUpperCase()}, ${PLAIN + PLAIN.toUpperCase()}) ilike ${`%${clubSearchKey(q)}%`}`;
}

export async function listClients(
  db: Database,
  options: {
    kind?: ClientKind;
    visibility?: ClientListItem["visibility"];
    categoryId?: string;
    /** The landing tab: Players in Worldwide or in DTM Argentina. */
    rosterTab?: "worldwide" | "argentina";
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
    },
    with: { category: { columns: { name: true } } },
    where: and(
      isNull(schema.clients.trashedAt),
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
          )
        : undefined,
      // The search finds a name, or a club anywhere in the Client's Career.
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
                    clubMatchesSearch(q),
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
    const matches = await db
      .select({
        clientId: schema.clientCareerEntries.clientId,
        club: schema.clientCareerEntries.club,
        season: schema.clientCareerEntries.season,
      })
      .from(schema.clientCareerEntries)
      .where(
        and(
          inArray(
            schema.clientCareerEntries.clientId,
            rows.map((row) => row.id),
          ),
          clubMatchesSearch(q),
        ),
      )
      .orderBy(desc(schema.clientCareerEntries.season));
    for (const match of matches) {
      const list = clubs.get(match.clientId) ?? [];
      list.push(`${match.club} · ${match.season}`);
      clubs.set(match.clientId, list);
    }
  }

  return rows.map(({ category, ...row }) => ({
    ...row,
    categoryName: category?.name ?? null,
    clubMatches: clubs.get(row.id) ?? [],
  }));
}
