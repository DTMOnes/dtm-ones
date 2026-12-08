import assert from "node:assert/strict";
import { test } from "node:test";

import { positionName, sortByPosition } from "./roster";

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

test("a position is plural on the chips and singular on a profile", () => {
  const filter = (name: string) => positionName(name, "filter");
  const profile = (name: string) => positionName(name, "profile");
  assert.deepEqual(["Guard", "Swingman", "Forward", "Big"].map(filter), [
    "Guards",
    "Wings",
    "Forwards",
    "Bigs",
  ]);
  assert.deepEqual(["Guards", "Wings", "Forwards", "Bigs"].map(profile), [
    "Guard",
    "Swingman",
    "Forward",
    "Big",
  ]);
  assert.deepEqual(
    ["Base", "Escolta", "Alero", "Ala-Pivot", "Pivot"].map(filter),
    ["Bases", "Escoltas", "Aleros", "Ala-Pivot", "Pivots"],
  );
  assert.deepEqual(
    ["Bases", "ESCOLTAS", "Aleros", "Ala Pívot", "Pivots"].map(profile),
    ["Base", "Escolta", "Alero", "Ala-Pivot", "Pivot"],
  );
  // Any other Category keeps its own name.
  assert.equal(filter("Centers"), "Centers");
  assert.equal(profile("Centers"), "Centers");
});
