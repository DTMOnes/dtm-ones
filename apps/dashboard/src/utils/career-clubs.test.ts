import assert from "node:assert/strict";
import { test } from "node:test";

import { clubKey, clubSearchKey, pickKnownClubs } from "./career-clubs";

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
