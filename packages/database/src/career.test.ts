import assert from "node:assert/strict";
import { test } from "node:test";

import { currentEntryId, latestSeasonIds, sortAwardsByYear } from "./career";

test("latestSeasonIds lists every club of the latest season", () => {
  const entry = (id: string, season: string) => ({ id, season });

  assert.deepEqual(
    [...latestSeasonIds([entry("a", "2026"), entry("b", "2025-26"), entry("c", "2024")])],
    ["a", "b"],
  );
  assert.deepEqual(
    [...latestSeasonIds([entry("a", "2026"), entry("b", "2024"), entry("c", "2024")])],
    ["a"],
  );
  assert.deepEqual([...latestSeasonIds([])], []);
});

test("currentEntryId is the picked club, only while it is in the latest season", () => {
  const entry = (id: string, season: string, isCurrent = false) => ({ id, season, isCurrent });

  assert.equal(currentEntryId([entry("a", "2026"), entry("b", "2025-26", true)]), "b");
  // Nothing picked: no current club.
  assert.equal(currentEntryId([entry("a", "2026"), entry("b", "2024")]), null);
  // The pick fell behind a newer season: no current club.
  assert.equal(currentEntryId([entry("a", "2027"), entry("b", "2026", true)]), null);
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
