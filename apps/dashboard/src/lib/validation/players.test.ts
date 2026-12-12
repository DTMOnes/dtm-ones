import assert from "node:assert/strict";
import { test } from "node:test";

import {
  addPlayerVideoSchema,
  setPlayerVisibilitySchema,
  updatePlayerSchema,
  youtubeUrlSchema,
} from "./players";

test("update Player treats empty Eurobasket URL as absent", () => {
  const parsed = updatePlayerSchema.safeParse({
    id: "00000000-0000-4000-8000-000000000001",
    name: "Manu Ginobili",
    nationality: "Argentina",
    heightCm: "198",
    categoryId: "00000000-0000-4000-8000-000000000002",
    eurobasketLink: "",
  });

  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.eurobasketLink, null);
    assert.equal("presentationImageUrl" in parsed.data, false);
  }
});

test("Visibility is public or private", () => {
  const parsed = setPlayerVisibilitySchema.safeParse({
    id: "00000000-0000-4000-8000-000000000001",
    visibility: "public",
  });
  assert.equal(parsed.success, true);

  const draft = setPlayerVisibilitySchema.safeParse({
    id: "00000000-0000-4000-8000-000000000001",
    visibility: "draft",
  });
  assert.equal(draft.success, false);
});

test("YouTube URL accepts youtube.com and youtu.be", () => {
  assert.equal(
    youtubeUrlSchema.safeParse("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
      .success,
    true,
  );
  assert.equal(
    youtubeUrlSchema.safeParse("https://youtu.be/dQw4w9WgXcQ").success,
    true,
  );
});

test("YouTube URL rejects a non-YouTube URL", () => {
  assert.equal(
    youtubeUrlSchema.safeParse("https://vimeo.com/123").success,
    false,
  );
});

test("add Player video requires a Player id and a YouTube URL", () => {
  const parsed = addPlayerVideoSchema.safeParse({
    playerId: "00000000-0000-4000-8000-000000000001",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  });
  assert.equal(parsed.success, true);
});

test("update Player reads strengths per line and drops empty season stats", () => {
  const parsed = updatePlayerSchema.safeParse({
    id: "00000000-0000-4000-8000-000000000001",
    name: "Manu Ginobili",
    nationality: "Argentina",
    heightCm: "198",
    categoryId: "",
    eurobasketLink: "",
    birthDate: "",
    bio: "",
    strengths: "Scorer\n\n Playmaker ",
    seasonStats: { season: "", ppg: "", rpg: "" },
  });

  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.deepEqual(parsed.data.strengths, ["Scorer", "Playmaker"]);
    assert.equal(parsed.data.seasonStats, null);
    assert.equal(parsed.data.birthDate, null);
  }
});

test("a too-long strength errors on the strengths field, which the form shows", () => {
  const parsed = updatePlayerSchema.safeParse({
    id: "00000000-0000-4000-8000-000000000001",
    name: "Manu Ginobili",
    nationality: "Argentina",
    strengths: `Scorer\n${"x".repeat(201)}`,
  });

  assert.equal(parsed.success, false);
  if (!parsed.success) {
    assert.deepEqual(
      parsed.error.issues.map((issue) => issue.path.join(".")),
      ["strengths"],
    );
  }
});

test("a sentence-long strength is fine", () => {
  const parsed = updatePlayerSchema.safeParse({
    id: "00000000-0000-4000-8000-000000000001",
    name: "Garvin Clarke",
    nationality: "Bahamas",
    strengths:
      "A playmaking and scoring guard who also contributes on the boards and creates turnovers defensively.",
  });

  assert.equal(parsed.success, true);
});

test("update Player season stats need a season", () => {
  const base = {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Manu Ginobili",
    nationality: "Argentina",
    strengths: "",
  };

  assert.equal(
    updatePlayerSchema.safeParse({ ...base, seasonStats: { ppg: "12.5" } })
      .success,
    false,
  );

  const parsed = updatePlayerSchema.safeParse({
    ...base,
    seasonStats: { season: "2025-26", ppg: "12.5", fgPct: "48.2" },
  });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.seasonStats?.season, "2025-26");
    assert.equal(parsed.data.seasonStats?.ppg, 12.5);
    assert.equal(parsed.data.seasonStats?.rpg, null);
  }
});

test("Instagram hashtag drops the # and rejects spaces", () => {
  const base = {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Romeao Ferguson",
    nationality: "USA",
  };

  const parsed = updatePlayerSchema.safeParse({
    ...base,
    instagramHashtag: " #RomeaoFerguson ",
  });
  assert.equal(parsed.success, true);
  if (parsed.success)
    assert.equal(parsed.data.instagramHashtag, "RomeaoFerguson");

  const empty = updatePlayerSchema.safeParse({ ...base, instagramHashtag: "" });
  assert.equal(empty.success && empty.data.instagramHashtag, null);

  assert.equal(
    updatePlayerSchema.safeParse({
      ...base,
      instagramHashtag: "Romeao Ferguson",
    }).success,
    false,
  );
});

test("update Player takes the birth date as DD-MM-YYYY and stores YYYY-MM-DD", () => {
  const parse = (birthDate: string) =>
    updatePlayerSchema.safeParse({
      id: "00000000-0000-4000-8000-000000000001",
      name: "Manu Ginobili",
      nationality: "Argentina",
      birthDate,
    });

  const ok = parse("28-07-1977");
  assert.equal(ok.success && ok.data.birthDate, "1977-07-28");
  const short = parse("5/3/1994");
  assert.equal(short.success && short.data.birthDate, "1994-03-05");
  assert.equal(parse("31-02-1990").success, false);
  assert.equal(parse("1977-07-28").success, true);
  assert.equal(parse("July 28").success, false);
});

test("card stats are up to four known stats, in order", () => {
  const base = {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Bryan Carabali",
    nationality: "Ecuador",
  };
  const ok = updatePlayerSchema.safeParse({
    ...base,
    cardStats: ["ppg", "bpg", "rpg", "fgPct"],
  });
  assert.deepEqual(ok.success && ok.data.cardStats, [
    "ppg",
    "bpg",
    "rpg",
    "fgPct",
  ]);
  assert.equal(
    updatePlayerSchema.safeParse({
      ...base,
      cardStats: ["ppg", "rpg", "apg", "bpg", "spg"],
    }).success,
    false,
  );
  assert.equal(
    updatePlayerSchema.safeParse({ ...base, cardStats: ["dunks"] }).success,
    false,
  );
});

test("Legend years: empty is null, words fail, the last can't come first", () => {
  const base = {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Legend",
    nationality: "Argentina",
  };
  const ok = updatePlayerSchema.safeParse({
    ...base,
    dtmFrom: "2009",
    dtmTo: "2021",
    retiredYear: "",
  });
  assert.equal(ok.success, true);
  if (ok.success) {
    assert.equal(ok.data.dtmFrom, 2009);
    assert.equal(ok.data.retiredYear, null);
  }
  // A Player's form sends none of them: nothing to overwrite.
  const player = updatePlayerSchema.safeParse(base);
  assert.equal(player.success && player.data.dtmFrom, undefined);
  assert.equal(
    updatePlayerSchema.safeParse({ ...base, dtmFrom: "twenty" }).success,
    false,
  );
  assert.equal(
    updatePlayerSchema.safeParse({ ...base, dtmFrom: "2021", dtmTo: "2009" })
      .success,
    false,
  );
});
