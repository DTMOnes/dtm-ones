import assert from "node:assert/strict";
import { test } from "node:test";

import { cardStats } from "./card-stats";

test("cardStats keeps Staff's order and falls back to the default four", () => {
  assert.deepEqual(
    cardStats(["ppg", "bpg", "rpg", "fgPct"]).map((stat) => stat.label),
    ["Pts", "Blk", "Reb", "FG%"],
  );
  assert.deepEqual(
    cardStats([]).map((stat) => stat.label),
    ["Pts", "Reb", "Ast", "FG%"],
  );
  assert.deepEqual(
    cardStats(["nope"]).map((stat) => stat.label),
    ["Pts", "Reb", "Ast", "FG%"],
  );
  assert.equal(cardStats(["threePct"])[0]!.percent, true);
});
