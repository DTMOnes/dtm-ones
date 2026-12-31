import assert from "node:assert/strict";
import { test } from "node:test";

import { linkParts } from "./allowed-links";
import { lastBurst } from "./contact-email";

const links = (text: string) =>
  linkParts(text)
    .filter((p) => p.href)
    .map((p) => [p.text, p.href]);

test("only allowed links written with https:// or www. are clickable", () => {
  assert.deepEqual(
    links("Mira https://youtu.be/abc, y www.instagram.com/dtm.ones."),
    [
      ["https://youtu.be/abc", "https://youtu.be/abc"],
      ["www.instagram.com/dtm.ones", "https://www.instagram.com/dtm.ones"],
    ],
  );
  assert.deepEqual(links("youtube.com/watch?v=1 sin www"), []);
  assert.deepEqual(links("https://bit.ly/x y www.spam.ru"), []);
  assert.deepEqual(links("https://youtube.com.malo.net/x"), []);
  assert.deepEqual(links("javascript:alert(1) www.youtube.com"), [
    ["www.youtube.com", "https://www.youtube.com/"],
  ]);
});

test("the text around links is kept as it is", () => {
  const text = "Hola (ver https://x.com/juan) gracias";
  assert.equal(
    linkParts(text)
      .map((p) => p.text)
      .join(""),
    text,
  );
});

test("one email carries the messages sent under 15 seconds apart", () => {
  const at = (sec: number) => ({
    sec,
    createdAt: new Date(Date.UTC(2026, 0, 1, 12, 0, sec)),
  });
  const burst = (...secs: number[]) =>
    lastBurst(secs.map(at)).map((m) => m.sec);
  // 5 messages in 10 seconds: one email with all five.
  assert.deepEqual(burst(0, 2, 5, 8, 10), [0, 2, 5, 8, 10]);
  // 2 messages, a pause, 2 more: the second email has only the last two.
  assert.deepEqual(burst(0, 10, 40, 50), [40, 50]);
  assert.deepEqual(burst(0), [0]);
  assert.deepEqual(burst(), []);
});
