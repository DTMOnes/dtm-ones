import assert from "node:assert/strict";
import { test } from "node:test";

import { duplicateKey, groupDuplicates } from "./club-duplicates";

test("spellings of one club share a key", () => {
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

test("only clubs saved under more than one spelling are grouped", () => {
  const groups = groupDuplicates([
    { club: "Union Santa Fe", clients: 1 },
    { club: "Boca Juniors", clients: 4 },
    { club: "Unión de Santa Fe", clients: 3 },
  ]);
  assert.deepEqual(groups, [
    [
      { club: "Unión de Santa Fe", clients: 3 },
      { club: "Union Santa Fe", clients: 1 },
    ],
  ]);
});
