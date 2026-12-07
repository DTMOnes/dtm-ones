/**
 * Names already saved in Careers (clubs, leagues, titles), offered as Staff type
 * so the same name is saved the same way on every Client. Safe for the browser.
 */
export type KnownClub = {
  club: string;
  league: string | null;
  country: string | null;
};

export type CareerSuggestions = {
  clubs: KnownClub[];
  leagues: string[];
  titles: string[];
};

export type Suggestion = { value: string; hint?: string | null };

const MAX_SUGGESTIONS = 8;

export function pickKnownClubs(
  rows: Array<KnownClub & { uses: number }>,
): KnownClub[] {
  const byName = new Map<string, KnownClub & { uses: number }>();
  for (const row of rows) {
    const club = row.club.trim();
    if (!club) continue;
    const key = clubKey(club);
    const seen = byName.get(key);
    if (!seen || row.uses > seen.uses) byName.set(key, { ...row, club });
  }
  return [...byName.values()]
    .map(({ club, league, country }) => ({ club, league, country }))
    .sort((a, b) => a.club.localeCompare(b.club));
}

/** Each name once (case and spaces ignored), spelled as it is saved most often. */
export function pickKnownNames(
  rows: Array<{ name: string | null; uses: number }>,
): string[] {
  const spellings = new Map<string, Map<string, number>>();
  for (const row of rows) {
    const name = row.name?.trim().replace(/\s+/g, " ");
    if (!name) continue;
    const key = clubKey(name);
    const counts = spellings.get(key) ?? new Map<string, number>();
    counts.set(name, (counts.get(name) ?? 0) + row.uses);
    spellings.set(key, counts);
  }
  return [...spellings.values()]
    .map((counts) => {
      const [name] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
      return { name };
    })
    .map(({ name }) => name)
    .sort((a, b) => a.localeCompare(b));
}

/** The saved names containing what was typed (accents ignored), but not what was typed itself. */
export function matchSuggestions(
  items: Suggestion[],
  typed: string,
  exclude: string[] = [],
): Suggestion[] {
  const search = clubSearchKey(typed);
  if (!search) return [];
  const skip = new Set([typed, ...exclude].map(clubKey));
  return items
    .filter((item) => clubSearchKey(item.value).includes(search))
    .filter((item) => !skip.has(clubKey(item.value)))
    .slice(0, MAX_SUGGESTIONS);
}

/** "Boca  Juniors" and "boca juniors" are the same club. */
export function clubKey(club: string): string {
  return club.trim().replace(/\s+/g, " ").toLowerCase();
}

/** What a typed search matches on: accents don't count, so "junin" finds "Junín". */
export function clubSearchKey(club: string): string {
  return clubKey(club)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}
