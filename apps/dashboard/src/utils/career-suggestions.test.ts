import assert from "node:assert/strict";
import { test } from "node:test";

import {
  clubKey,
  clubSearchKey,
  matchSuggestions,
  pickKnownClubs,
  pickKnownNames,
} from "./career-suggestions";

test("known clubs: one per name, with its most used league and country", () => {
  const clubs = pickKnownClubs([
    { club: "Boca Juniors", league: "La Liga", country: "Argentina", uses: 3 },
    { club: "boca  juniors ", league: null, country: null, uses: 1 },
    {
      club: "Atenas de Córdoba",
      league: "La Liga",
      country: "Argentina",
      uses: 1,
    },
    { club: "  ", league: null, country: null, uses: 5 },
  ]);
  assert.deepEqual(clubs, [
    { club: "Atenas de Córdoba", league: "La Liga", country: "Argentina" },
    { club: "Boca Juniors", league: "La Liga", country: "Argentina" },
  ]);
  assert.equal(clubKey(" Boca  JUNIORS"), "boca juniors");
  assert.equal(clubSearchKey("Argentino  Junín"), "argentino junin");
});

test("known names: once each, in the spelling saved most often", () => {
  assert.deepEqual(
    pickKnownNames([
      { name: "liga argentina", uses: 1 },
      { name: "Liga Argentina", uses: 2 },
      { name: "LIGA ARGENTINA", uses: 1 },
      { name: "BSN", uses: 1 },
      { name: null, uses: 4 },
    ]),
    ["BSN", "Liga Argentina"],
  );
});

test("suggestions: accents ignored, the typed and excluded names left out", () => {
  const items = ["Liga Argentina", "Liga Nacional", "La Liga"].map((value) => ({
    value,
  }));
  assert.deepEqual(
    matchSuggestions(items, "líga", ["la liga"]).map((item) => item.value),
    ["Liga Argentina", "Liga Nacional"],
  );
  assert.deepEqual(matchSuggestions(items, "La Liga"), []);
  assert.deepEqual(matchSuggestions(items, "  "), []);
});
