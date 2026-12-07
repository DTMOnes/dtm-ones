/** Season stats a roster card can show, labelled as the card labels them. */
export const CARD_STATS = [
  { key: "ppg", label: "PTS" },
  { key: "rpg", label: "REB" },
  { key: "apg", label: "AST" },
  { key: "mpg", label: "MIN" },
  { key: "spg", label: "STL" },
  { key: "bpg", label: "BLK" },
  { key: "fgPct", label: "FG%" },
  { key: "threePct", label: "3PT%" },
  { key: "ftPct", label: "FT%" },
] as const;

export type CardStatKey = (typeof CARD_STATS)[number]["key"];

export const CARD_STATS_MAX = 4;

/** What a card shows until Staff pick: today's four. */
export const DEFAULT_CARD_STATS: CardStatKey[] = ["ppg", "rpg", "apg", "fgPct"];
