import assert from "node:assert/strict";
import { test } from "node:test";

import { linkParts } from "./allowed-links";
import { opensEmailWindow } from "./contact-email";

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

test("one email per 2 minutes, from the message that opens the window", () => {
  const at = (min: number) => new Date(Date.UTC(2026, 0, 1, 12, 0, min * 60));
  const opens = (...mins: number[]) => opensEmailWindow(mins.map(at));
  assert.equal(opens(0), true);
  assert.equal(opens(0, 1), false);
  assert.equal(opens(0, 1, 1.9), false);
  assert.equal(opens(0, 1, 2), true);
  // 2.5 is under 2 minutes after 1, but 1 rode in the email of 0, so 2.5 opens.
  assert.equal(opens(0, 1, 2.5), true);
  assert.equal(opens(0, 2.5, 4), false);
  assert.equal(opensEmailWindow([]), false);
});
