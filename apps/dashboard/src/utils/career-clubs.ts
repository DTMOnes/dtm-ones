/** Club helpers safe for the browser (the Club field) and the server. */
export type KnownClub = {
  club: string;
  league: string | null;
  country: string | null;
};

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
