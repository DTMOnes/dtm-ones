import assert from "node:assert/strict";
import { test } from "node:test";

import {
  duplicateKey,
  groupDuplicates,
  renameInLeagues,
} from "./name-duplicates";

test("spellings of one name share a key", () => {
  assert.equal(
    duplicateKey("Unión de Santa Fe"),
    duplicateKey("Union Santa Fe"),
  );
  assert.equal(
    duplicateKey("Argentino de Junín"),
    duplicateKey("argentino  junin"),
  );
  assert.equal(
    duplicateKey("Obras Sanitarias"),
    duplicateKey("Obras  Sanitarias."),
  );
  assert.notEqual(
    duplicateKey("Unión de Santa Fe"),
    duplicateKey("Unión de Sunchales"),
  );
  assert.notEqual(duplicateKey("Boca Juniors"), duplicateKey("Boca"));
});

test("only names saved under more than one spelling are grouped", () => {
  const groups = groupDuplicates([
    { name: "Union Santa Fe", clients: 1 },
    { name: "Boca Juniors", clients: 4 },
    { name: "Unión de Santa Fe", clients: 3 },
  ]);
  assert.deepEqual(groups, [
    [
      { name: "Unión de Santa Fe", clients: 3 },
      { name: "Union Santa Fe", clients: 1 },
    ],
  ]);
});

test("renaming a league rewrites only that league in an entry", () => {
  assert.equal(
    renameInLeagues("Liga Nacional / BCLA", ["Liga Nacional"], "La Liga"),
    "La Liga / BCLA",
  );
  // Two spellings in one entry become one league.
  assert.equal(
    renameInLeagues("La Liga / Liga Nacional", ["Liga Nacional"], "La Liga"),
    "La Liga",
  );
  assert.equal(renameInLeagues("BCLA", ["Liga Nacional"], "La Liga"), null);
  assert.equal(renameInLeagues(null, ["Liga Nacional"], "La Liga"), null);
});
