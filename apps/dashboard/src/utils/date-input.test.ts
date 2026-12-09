import assert from "node:assert/strict";
import { test } from "node:test";

import { formatDateDigits, seasonChars } from "./date-input";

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

test("a season keeps only digits, slash, dash and spaces", () => {
  assert.equal(seasonChars("2026/2027"), "2026/2027");
  assert.equal(seasonChars("2024-2026"), "2024-2026");
  assert.equal(seasonChars("2025-26a"), "2025-26");
  assert.equal(seasonChars("2023 - 2025"), "2023 - 2025");
  assert.equal(seasonChars("abc2024 / 25x"), "2024 / 25");
});
