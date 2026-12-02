import { seasonEndYear, splitLeagues } from "@dtm/database/career";

import type {
  PublicRosterCareerEntry,
  PublicRosterPlayer,
} from "@/types/roster";

/** Two-level name from the feed posters: light first name over a condensed surname. */
export function splitName(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const last = parts.pop() ?? "";
  return { first: parts.join(" "), last };
}

/** 195 → `6'5" (195 cm)` */
export function formatHeight(cm: number | null): string | null {
  if (cm == null) return null;
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  return `${feet}'${totalInches % 12}" (${cm} cm)`;
}

/** Whole years between an ISO birth date and `now`. */
export function ageFrom(
  birthDate: string | null,
  now = new Date(),
): number | null {
  if (!birthDate) return null;
  const [year, month, day] = birthDate.split("-").map(Number);
  if (!year || !month || !day) return null;
  const hadBirthday =
    now.getMonth() + 1 > month ||
    (now.getMonth() + 1 === month && now.getDate() >= day);
  return now.getFullYear() - year - (hadBirthday ? 0 : 1);
}

export function positionLabel(client: PublicRosterPlayer): string | null {
  if (client.kind === "coach") return "Coach";
  return client.categories[0]?.name ?? null;
}

/** Per-game average or shooting percentage; `—` when missing. */
export function formatStat(
  value: number | null | undefined,
  percent = false,
): string {
  if (value == null) return "—";
  const text = Number.isInteger(value) ? String(value) : value.toFixed(1);
  return percent ? `${text}%` : text;
}

export { seasonEndYear };

/** First year a season starts: "2021-2024" → 2021, "2026" → 2026. */
function seasonStartYear(season: string): number {
  const first = season.match(/\d{4}/)?.[0];
  return first ? Number(first) : seasonEndYear(season);
}

/**
 * Newest first, whatever order Staff entered them in: by the year a season ends,
 * then the club Staff marked as current, then by the year it starts ("2026" before "2024-2026").
 */
export function sortCareer<
  T extends Pick<PublicRosterCareerEntry, "season"> & { isCurrent?: boolean },
>(career: T[]): T[] {
  return [...career].sort(
    (a, b) =>
      seasonEndYear(b.season) - seasonEndYear(a.season) ||
      Number(Boolean(b.isCurrent)) - Number(Boolean(a.isCurrent)) ||
      seasonStartYear(b.season) - seasonStartYear(a.season),
  );
}

/** "League · Country" for each league of a career entry; just the country if no league. */
function leagueLabels(entry: {
  league: string | null;
  country: string | null;
}): string[] {
  const country = entry.country?.trim();
  const leagues = splitLeagues(entry.league);
  if (leagues.length === 0) return country ? [country] : [];
  return leagues.map((league) => [league, country].filter(Boolean).join(" · "));
}

/**
 * The player's current leagues ("League - Country" each), one label per league.
 * "Liga A / Copa B - Argentina" gives both the country: ["Liga A · Argentina", "Copa B · Argentina"].
 */
export function currentLeagues(value: string | null): string[] {
  const labels = splitLeagues(value).map(formatLeague);
  const country = labels
    .findLast((label) => label.includes(" · "))
    ?.split(" · ")
    .at(-1);
  return labels.map((label) =>
    label.includes(" · ") || !country ? label : `${label} · ${country}`,
  );
}

/** Same label whatever the separator or case: "LNBP - Mexico" = "lnbp · mexico". */
function labelKey(label: string): string {
  return label.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

/**
 * Leagues of earlier clubs as "League · Country", newest first (career is newest
 * first), once each, leaving out the current one: the current club's and the
 * Last league shown in the first tag.
 */
export function previousLeagues(client: PublicRosterPlayer): string[] {
  const current = new Set(
    [
      ...currentLeagues(client.league),
      ...(client.career[0] ? leagueLabels(client.career[0]) : []),
    ]
      .map(labelKey)
      .filter(Boolean),
  );
  const byKey = new Map<string, string>();
  for (const label of client.career.slice(1).flatMap(leagueLabels)) {
    const key = labelKey(label);
    if (key && !current.has(key) && !byKey.has(key)) {
      byKey.set(key, label);
    }
  }
  return [...byKey.values()];
}

/**
 * The featured players that are still public, in their order, topped up with the
 * other public players (in list order) until there are `count`.
 */
export function pickFeatured<T extends { id: string }>(
  players: T[],
  featuredIds: readonly string[],
  count: number,
): T[] {
  const byId = new Map(players.map((player) => [player.id, player]));
  const featured = featuredIds.flatMap((id) => byId.get(id) ?? []);
  const rest = players.filter((player) => !featuredIds.includes(player.id));
  return [...featured, ...rest].slice(0, count);
}

/** "LNBP - Mexico" → "LNBP · Mexico": a spaced dash or bar reads as the site's dot. */
export function formatLeague(value: string): string {
  return value.trim().replace(/\s+[-–—|]\s*|\s*[-–—|]\s+/g, " · ");
}

/** "2015 – 2018", "2023 – Present", "2019" for a single year. */
export function nationalTeamYears(period: {
  from_year: number;
  to_year: number | null;
}): string {
  if (period.to_year === null) return `${period.from_year} – Present`;
  if (period.to_year === period.from_year) return String(period.from_year);
  return `${period.from_year} – ${period.to_year}`;
}

/**
 * The header tag: the latest team with all its stints, short years
 * ("Bahamas National Team · 2015–18, 2023–Present"). Older youth teams stay in Career.
 */
export function nationalTeamTag(
  periods: { team: string; from_year: number; to_year: number | null }[],
): string | null {
  const latest = periods[0];
  if (!latest) return null;
  const years = periods
    .filter((period) => period.team === latest.team)
    .sort((a, b) => a.from_year - b.from_year)
    .map((period) => {
      // U+2060 (word joiner) keeps "2024–Present" on one line when the tag wraps.
      if (period.to_year === null) return `${period.from_year}–⁠Present`;
      if (period.to_year === period.from_year) return String(period.from_year);
      return `${period.from_year}–⁠${String(period.to_year).slice(-2)}`;
    });
  return `${latest.team} · ${years.join(", ")}`;
}

/**
 * One line per team ("Bahamas National Team", "Bahamas U17") with its stints oldest
 * to newest ("2015 · 2018 · 2020 – 2022 · 2024 – Present"). Teams keep the input
 * order (ongoing first, then newest), so the current team leads.
 */
export function groupNationalTeams(
  periods: {
    country_code: string;
    team: string;
    from_year: number;
    to_year: number | null;
  }[],
): {
  key: string;
  country_code: string;
  team: string;
  current: boolean;
  years: string[];
}[] {
  const groups = new Map<
    string,
    { country_code: string; team: string; periods: typeof periods }
  >();
  for (const period of periods) {
    const key = `${period.country_code}|${period.team.trim().toLowerCase()}`;
    const group = groups.get(key) ?? {
      country_code: period.country_code,
      team: period.team,
      periods: [],
    };
    group.periods.push(period);
    groups.set(key, group);
  }
  return [...groups].map(([key, group]) => ({
    key,
    country_code: group.country_code,
    team: group.team,
    current: group.periods.some((period) => period.to_year === null),
    years: [...group.periods]
      .sort((a, b) => a.from_year - b.from_year)
      .map(nationalTeamYears),
  }));
}

/** Shared-link text: `Guard · 5'9" (175 cm) · Argentina` (missing parts left out). */
export function profileSummary(client: PublicRosterPlayer): string {
  return [
    positionLabel(client),
    formatHeight(client.height_cm),
    client.nationality,
  ]
    .filter(Boolean)
    .join(" · ");
}
