import { joinLeagues, splitLeagues } from "@dtm/database/career";

import { clubKey, clubSearchKey } from "@/utils/career-suggestions";

/** Words that don't tell two names apart: "Unión de Santa Fe" is "Unión Santa Fe". */
const FILLER = new Set([
  "de",
  "del",
  "la",
  "el",
  "los",
  "las",
  "y",
  "the",
  "of",
]);

/** Two spellings of one name share this key: accents, case, punctuation and filler words ignored. */
export function duplicateKey(name: string): string {
  return clubSearchKey(name)
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((word) => word && !FILLER.has(word))
    .join("");
}

/** The names saved under more than one spelling, each group most used first. */
export function groupDuplicates<T extends { name: string; clients: number }>(
  names: T[],
): T[][] {
  const groups = new Map<string, T[]>();
  for (const item of names) {
    const key = duplicateKey(item.name);
    if (!key) continue;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.values()]
    .filter((group) => group.length > 1)
    .map((group) => [...group].sort((a, b) => b.clients - a.clients))
    .sort((a, b) => a[0]!.name.localeCompare(b[0]!.name));
}

/**
 * An entry's leagues ("LNB / Copa") with the leagues in `from` renamed to `to`,
 * each league once. null when nothing changes.
 */
export function renameInLeagues(
  value: string | null,
  from: string[],
  to: string,
): string | null {
  const leagues = splitLeagues(value);
  if (!leagues.some((league) => from.includes(league))) return null;
  const renamed = leagues.map((league) =>
    from.includes(league) ? to : league,
  );
  return joinLeagues(
    renamed.filter(
      (league, i) =>
        renamed.findIndex((other) => clubKey(other) === clubKey(league)) === i,
    ),
  );
}
