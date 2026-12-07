import assert from "node:assert/strict";
import { test } from "node:test";

import { formatDateDigits } from "./date-input";

test("a date typed as digits gets its dashes", () => {
  assert.equal(formatDateDigits("2"), "2");
  assert.equal(formatDateDigits("280"), "28-0");
  assert.equal(formatDateDigits("28071977"), "28-07-1977");
  assert.equal(formatDateDigits("28-07-1977"), "28-07-1977");
  assert.equal(formatDateDigits("280719771"), "28-07-1977");
  // Backspacing over a dash leaves no dangling dash.
  assert.equal(formatDateDigits("28-"), "28");
  assert.equal(formatDateDigits(""), "");
});
