import assert from "node:assert/strict";
import { test } from "node:test";

import { normalizeSearchParams } from "./normalize-search-params";

test("tab=coaches clears Category ids", () => {
  assert.deepEqual(
    normalizeSearchParams({
      q: "Riley",
      c: "11111111-1111-1111-1111-111111111111",
      tab: "coaches",
    }),
    { q: "Riley", c: [], tab: "coaches" },
  );
});

test("old kind=coach links open the Coaches tab", () => {
  assert.equal(normalizeSearchParams({ kind: "coach" }).tab, "coaches");
});

test("an unknown tab is ignored and positions stay", () => {
  assert.deepEqual(
    normalizeSearchParams({
      c: "11111111-1111-1111-1111-111111111111",
      tab: "players",
    }),
    {
      q: undefined,
      c: ["11111111-1111-1111-1111-111111111111"],
      tab: undefined,
    },
  );
  assert.equal(normalizeSearchParams({ tab: "argentina" }).tab, "argentina");
});
