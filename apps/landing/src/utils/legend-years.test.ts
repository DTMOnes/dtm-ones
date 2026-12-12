import assert from "node:assert/strict";
import { test } from "node:test";

import { countDistinct, dtmSeasons, dtmYears } from "./player-display";

test("Legend years and counts", () => {
  assert.equal(dtmYears(2009, 2021), "2009–2021");
  assert.equal(dtmYears(2015, 2015), "2015");
  assert.equal(dtmYears(2009, null), "2009");
  assert.equal(dtmYears(null, null), null);
  assert.equal(dtmSeasons(2009, 2021), 12);
  assert.equal(dtmSeasons(2015, 2015), 1);
  assert.equal(dtmSeasons(2009, null), null);
  assert.equal(countDistinct(["Boca", "boca ", null, "🇦🇷 River"]), 2);
});
