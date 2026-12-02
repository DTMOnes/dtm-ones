import assert from "node:assert/strict";
import { test } from "node:test";

import {
  currentEntryId,
  joinLeagues,
  latestSeasonIds,
  sortAwardsByYear,
  splitLeagues,
} from "./career";

test("latestSeasonIds lists every club of the latest season", () => {
  const entry = (id: string, season: string) => ({ id, season });

  assert.deepEqual(
    [
      ...latestSeasonIds([
        entry("a", "2026"),
        entry("b", "2025-26"),
        entry("c", "2024"),
      ]),
    ],
    ["a", "b"],
  );
  assert.deepEqual(
    [
      ...latestSeasonIds([
        entry("a", "2026"),
        entry("b", "2024"),
        entry("c", "2024"),
      ]),
    ],
    ["a"],
  );
  assert.deepEqual([...latestSeasonIds([])], []);
});

test("currentEntryId is the picked club, only while it is in the latest season", () => {
  const entry = (id: string, season: string, isCurrent = false) => ({
    id,
    season,
    isCurrent,
  });

  assert.equal(
    currentEntryId([entry("a", "2026"), entry("b", "2025-26", true)]),
    "b",
  );
  // Nothing picked: no current club.
  assert.equal(currentEntryId([entry("a", "2026"), entry("b", "2024")]), null);
  // The pick fell behind a newer season: no current club.
  assert.equal(
    currentEntryId([entry("a", "2027"), entry("b", "2026", true)]),
    null,
  );
});

test("sortAwardsByYear puts the newest year first and undated titles last", () => {
  const award = (title: string, year: string | null) => ({ title, year });
  assert.deepEqual(
    sortAwardsByYear([
      award("A", "2023"),
      award("No year", null),
      award("B", "2025-26"),
      award("C", "2026"),
      award("D", "2023"),
    ]).map((a) => a.title),
    ["B", "C", "A", "D", "No year"],
  );
});

test("splitLeagues and joinLeagues round-trip several leagues", () => {
  assert.deepEqual(
    splitLeagues("Liga Pre-Federal / Copa Santa Fe - Argentina"),
    ["Liga Pre-Federal", "Copa Santa Fe - Argentina"],
  );
  assert.deepEqual(splitLeagues("LNB - Chile"), ["LNB - Chile"]);
  assert.deepEqual(splitLeagues(null), []);
  assert.deepEqual(splitLeagues(" / "), []);
  assert.equal(joinLeagues([" Liga A ", "", "Copa B"]), "Liga A / Copa B");
  assert.equal(joinLeagues([]), "");
});
