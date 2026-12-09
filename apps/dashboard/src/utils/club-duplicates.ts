import { clubSearchKey } from "@/utils/career-suggestions";

/** Words that don't tell two clubs apart: "Unión de Santa Fe" is "Unión Santa Fe". */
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

/** Two spellings of one club share this key: accents, case, punctuation and filler words ignored. */
export function duplicateKey(club: string): string {
  return clubSearchKey(club)
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((word) => word && !FILLER.has(word))
    .join("");
}

/** The clubs saved under more than one spelling, each group most used first. */
export function groupDuplicates<T extends { club: string; clients: number }>(
  clubs: T[],
): T[][] {
  const groups = new Map<string, T[]>();
  for (const club of clubs) {
    const key = duplicateKey(club.club);
    if (!key) continue;
    groups.set(key, [...(groups.get(key) ?? []), club]);
  }
  return [...groups.values()]
    .filter((group) => group.length > 1)
    .map((group) => [...group].sort((a, b) => b.clients - a.clients))
    .sort((a, b) => a[0]!.club.localeCompare(b[0]!.club));
}
