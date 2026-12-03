// Career season rules shared by the dashboard and the landing. No database code here,
// so client components can import it through "@dtm/database/career".

/** Last year a season reaches: "2021-2024" → 2024, "2025-26" → 2026, "2026" → 2026. */
export function seasonEndYear(season: string): number {
  const years = season.match(/\d{4}|\d{2}/g);
  if (!years) return 0;
  const last = years[years.length - 1]!;
  if (last.length === 4) return Number(last);
  const century = years.find((year) => year.length === 4)?.slice(0, 2) ?? "20";
  return Number(century + last);
}

/** The current club: the Last club, while Staff has it marked Current. null = none. */
export function currentEntryId(
  career: { id: string; isLast: boolean; isCurrent: boolean }[],
): string | null {
  return career.find((entry) => entry.isLast && entry.isCurrent)?.id ?? null;
}

/**
 * Titles newest first by year ("2026", "2025-26" → 2026). Ones without a year go
 * last; ties keep the order Staff entered them in.
 */
export function sortAwardsByYear<T extends { year: string | null }>(
  awards: T[],
): T[] {
  const yearOf = (award: T) => (award.year ? seasonEndYear(award.year) : 0);
  return [...awards].sort((a, b) => yearOf(b) - yearOf(a));
}

// A club can play several leagues in one season. They live in one text column,
// separated by " / " (how Staff already typed them).

/** "Liga A / Copa B" → ["Liga A", "Copa B"]. Empty or null → []. */
export function splitLeagues(value: string | null | undefined): string[] {
  return (value ?? "")
    .split("/")
    .map((league) => league.trim())
    .filter(Boolean);
}

/** ["Liga A", "Copa B"] → "Liga A / Copa B"; no leagues → "". */
export function joinLeagues(leagues: string[]): string {
  return leagues
    .map((league) => league.trim())
    .filter(Boolean)
    .join(" / ");
}

/**
 * The Last club's leagues as the Client's league field: "Liga A / Copa B - Argentina".
 * No leagues → just the country; neither → null.
 */
export function lastClubLeague(entry: {
  league: string | null;
  country: string | null;
}): string | null {
  const leagues = joinLeagues(splitLeagues(entry.league));
  const country = entry.country?.trim() ?? "";
  return [leagues, country].filter(Boolean).join(" - ") || null;
}
