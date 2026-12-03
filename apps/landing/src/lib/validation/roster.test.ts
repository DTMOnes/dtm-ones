import assert from "node:assert/strict";
import { test } from "node:test";

import { loadRosterSchema } from "./roster";

test("load Roster schema accepts offset and a tab", () => {
  const parsed = loadRosterSchema.safeParse({
    tab: "argentina",
    offset: 24,
  });

  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.tab, "argentina");
    assert.equal(parsed.data.offset, 24);
  }
});

test("load Roster schema rejects a negative offset", () => {
  const parsed = loadRosterSchema.safeParse({ offset: -1 });
  assert.equal(parsed.success, false);
});

test("load Roster schema rejects an unknown tab", () => {
  assert.equal(
    loadRosterSchema.safeParse({ tab: "players", offset: 0 }).success,
    false,
  );
});
