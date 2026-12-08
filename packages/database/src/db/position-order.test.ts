import assert from "node:assert/strict";
import { test } from "node:test";

import { sortByPosition } from "./roster";

const names = (list: string[]) =>
  sortByPosition(list.map((name) => ({ name }))).map((item) => item.name);

test("position chips run from the 1 to the 5", () => {
  assert.deepEqual(names(["Bigs", "Forwards", "Guards", "Wings"]), [
    "Guards",
    "Wings",
    "Forwards",
    "Bigs",
  ]);
  assert.deepEqual(names(["Ala-Pivot", "Alero", "Base", "Escolta", "Pivot"]), [
    "Base",
    "Escolta",
    "Alero",
    "Ala-Pivot",
    "Pivot",
  ]);
  // Spelling and spacing do not matter; unknown Categories go last, A to Z.
  assert.deepEqual(names(["Centers", "ala pivot", "Zeta", "BASE"]), [
    "BASE",
    "ala pivot",
    "Centers",
    "Zeta",
  ]);
});
