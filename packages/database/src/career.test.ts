import assert from "node:assert/strict";
import { test } from "node:test";

import {
  currentEntryId,
  joinLeagues,
  lastClubLeague,
  sortAwardsByYear,
  splitLeagues,
} from "./career";

test("currentEntryId is the Last club, only while it is marked Current", () => {
  const entry = (id: string, isLast = false, isCurrent = false) => ({
    id,
    isLast,
    isCurrent,
  });

  assert.equal(currentEntryId([entry("a"), entry("b", true, true)]), "b");
  // The Last club, but the Client left it.
  assert.equal(currentEntryId([entry("a"), entry("b", true)]), null);
  // A stray Current flag on another club does not count.
  assert.equal(currentEntryId([entry("a", false, true), entry("b", true)]), null);
});

test("lastClubLeague joins the leagues and the country like the old Last league field", () => {
  assert.equal(
    lastClubLeague({ league: "Liga A / Copa B", country: "Argentina" }),
    "Liga A / Copa B - Argentina",
  );
  assert.equal(lastClubLeague({ league: "LNBP", country: null }), "LNBP");
  assert.equal(lastClubLeague({ league: null, country: " Chile " }), "Chile");
  assert.equal(lastClubLeague({ league: " / ", country: "" }), null);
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
