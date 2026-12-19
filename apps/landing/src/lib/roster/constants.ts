import type { RosterTab } from "@dtm/database";

export const ROSTER_PAGE_SIZE = 24;
/** The /players tabs, in order. Typed by the database's RosterTab, so they stay in step. */
export const ROSTER_TAB_LABELS: Record<RosterTab, string> = {
  worldwide: "Worldwide",
  argentina: "DTMones Argentina",
  fem: "DTMones Fem",
  coaches: "Coaches",
};
/** Session cookie set once the visitor enters the Players password; opening Home clears it (components/Roster/LockOnVisit). */
export const PLAYERS_ACCESS_COOKIE = "dtm-players";
