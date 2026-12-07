import assert from "node:assert/strict";
import { test } from "node:test";

import { nationalityFlags, withoutFlagEmoji } from "./nationality-flags";

test("nationalityFlags reads every nationality on the Roster today", () => {
  const roster: Record<string, string[]> = {
    USA: ["us"],
    Argentina: ["ar"],
    Bahamas: ["bs"],
    Ecuador: ["ec"],
    "USA - Laos": ["us", "la"],
    Cuba: ["cu"],
    Serbia: ["rs"],
    Mexico: ["mx"],
    Argentino: ["ar"],
    "USA - Belize": ["us", "bz"],
    "USA - Puerto Rico": ["us", "pr"],
  };
  for (const [nationality, codes] of Object.entries(roster)) {
    assert.deepEqual(nationalityFlags(nationality), codes, nationality);
  }
});

test("nationalityFlags reads English, Spanish, demonyms and pairs", () => {
  assert.deepEqual(nationalityFlags("México"), ["mx"]);
  assert.deepEqual(nationalityFlags("Estados Unidos"), ["us"]);
  assert.deepEqual(nationalityFlags("República Dominicana"), ["do"]);
  assert.deepEqual(nationalityFlags("Dominican Republic"), ["do"]);
  assert.deepEqual(nationalityFlags("Dominica"), ["dm"]);
  assert.deepEqual(nationalityFlags("american"), ["us"]);
  assert.deepEqual(nationalityFlags("England"), ["gb-eng"]);
  assert.deepEqual(nationalityFlags("Côte d'Ivoire"), ["ci"]);
  assert.deepEqual(nationalityFlags("Congo - Kinshasa"), ["cd"]);
  assert.deepEqual(nationalityFlags("Bosnia & Herzegovina"), ["ba"]);
  assert.deepEqual(nationalityFlags("Guinea-Bissau"), ["gw"]);
  assert.deepEqual(nationalityFlags("Guinea"), ["gn"]);
  assert.deepEqual(nationalityFlags("Bahamas / Laos"), ["bs", "la"]);
  assert.deepEqual(nationalityFlags("Spain and Argentina"), ["es", "ar"]);
  assert.deepEqual(nationalityFlags("Atlantis"), []);
  assert.deepEqual(nationalityFlags("  "), []);
  assert.deepEqual(nationalityFlags(null), []);
});

test("withoutFlagEmoji drops typed flag emoji, which Windows shows as letters", () => {
  assert.equal(withoutFlagEmoji("🇺🇸 USA"), "USA");
  assert.equal(withoutFlagEmoji("🇺🇸 USA - 🇵🇷 Puerto Rico"), "USA - Puerto Rico");
  assert.equal(withoutFlagEmoji("🏴󠁧󠁢󠁥󠁮󠁧󠁿 England"), "England");
  assert.equal(withoutFlagEmoji("Argentina"), "Argentina");
});
