import assert from "node:assert/strict";
import { test } from "node:test";

import { notSavedMessage } from "./form-errors";

test("notSavedMessage gives the first field error's reason", () => {
  assert.equal(
    notSavedMessage({
      strengths: { message: "Each strength can be up to 200 characters." },
    }),
    "Not saved. Each strength can be up to 200 characters.",
  );
  assert.equal(
    notSavedMessage({
      seasonStats: { season: { message: "Enter the season." } },
    }),
    "Not saved. Enter the season.",
  );
  assert.equal(
    notSavedMessage({}),
    "Not saved. Check the fields marked in red.",
  );
});
