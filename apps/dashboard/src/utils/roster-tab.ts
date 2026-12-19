/** The landing tab a Player shows in: Staff's pick, one of them (Coaches have their own). */
export type PlayerRosterTab = "worldwide" | "argentina" | "fem";

export const PLAYER_ROSTER_TABS: { value: PlayerRosterTab; label: string }[] = [
  { value: "worldwide", label: "Worldwide" },
  { value: "argentina", label: "DTM Argentina" },
  { value: "fem", label: "DTM Fem" },
];

export function playerRosterTab(player: {
  dtmArgentina?: boolean;
  dtmFem?: boolean;
}): PlayerRosterTab {
  return player.dtmArgentina
    ? "argentina"
    : player.dtmFem
      ? "fem"
      : "worldwide";
}

/** The chip for a Player outside Worldwide; null in Worldwide. */
export function rosterTabChip(player: {
  dtmArgentina?: boolean;
  dtmFem?: boolean;
}): string | null {
  const tab = playerRosterTab(player);
  return tab === "worldwide"
    ? null
    : PLAYER_ROSTER_TABS.find((option) => option.value === tab)!.label;
}

/** DTM Argentina and DTM Fem Players may go without a Eurobasket link. */
export function eurobasketOptional(player: {
  dtmArgentina?: boolean;
  dtmFem?: boolean;
}): boolean {
  return playerRosterTab(player) !== "worldwide";
}
