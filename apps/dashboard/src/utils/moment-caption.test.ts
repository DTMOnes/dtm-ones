import assert from "node:assert/strict";
import { test } from "node:test";

import { joinMomentCaption, splitMomentCaption } from "./moment-caption";

test("a caption splits into its title and description, and joins back", () => {
  const caption = "First steps\n\nHe arrived in 2004.\n\nWon the league.";
  assert.deepEqual(splitMomentCaption(caption), {
    title: "First steps",
    description: "He arrived in 2004.\n\nWon the league.",
  });
  assert.equal(
    joinMomentCaption("First steps", "He arrived in 2004.\n\nWon the league."),
    caption,
  );
});

test("a caption of one paragraph is all title; no text is empty", () => {
  assert.deepEqual(splitMomentCaption("Last game\nin Sunchales"), {
    title: "Last game in Sunchales",
    description: "",
  });
  assert.deepEqual(splitMomentCaption(""), { title: "", description: "" });
  assert.equal(joinMomentCaption("  Last game ", ""), "Last game");
  assert.equal(joinMomentCaption("", " "), "");
});
