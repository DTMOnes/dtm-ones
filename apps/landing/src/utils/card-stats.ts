import type { PublicRosterSeasonStats } from "@/types/roster";

type StatKey = Exclude<keyof PublicRosterSeasonStats, "season">;

/** Dashboard key → the card's stat; labels match the dashboard picker. */
const CARD_STATS: Record<
  string,
  { key: StatKey; label: string; percent?: boolean }
> = {
  ppg: { key: "ppg", label: "Pts" },
  rpg: { key: "rpg", label: "Reb" },
  apg: { key: "apg", label: "Ast" },
  mpg: { key: "mpg", label: "Min" },
  spg: { key: "spg", label: "Stl" },
  bpg: { key: "bpg", label: "Blk" },
  fgPct: { key: "fg_pct", label: "FG%", percent: true },
  threePct: { key: "three_pct", label: "3PT%", percent: true },
  ftPct: { key: "ft_pct", label: "FT%", percent: true },
};

const DEFAULT = ["ppg", "rpg", "apg", "fgPct"];

/** The stats a card shows: Staff's pick (up to four), else Pts, Reb, Ast, FG%. */
export function cardStats(picked: string[] | null | undefined) {
  const known = (picked ?? []).filter((key) => key in CARD_STATS).slice(0, 4);
  return (known.length > 0 ? known : DEFAULT).map((key) => CARD_STATS[key]!);
}
