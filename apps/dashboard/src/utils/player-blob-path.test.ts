import assert from "node:assert/strict";
import { test } from "node:test";

import {
  isClientBlobPathname,
  isPlayerBlobPathname,
  playerBlobPathname,
  playerImageType,
  clientBlobPathname,
} from "./player-blob-path";

const playerId = "00000000-0000-4000-8000-000000000001";
const otherId = "00000000-0000-4000-8000-000000000002";

test("a presentation pathname is bound to that Player", () => {
  assert.equal(
    isPlayerBlobPathname(
      playerId,
      "presentation",
      `players/${playerId}/presentation/manu.jpg`,
    ),
    true,
  );
  assert.equal(
    isPlayerBlobPathname(
      playerId,
      "presentation",
      `players/${playerId}/presentation/manu-abc123.jpg`,
    ),
    true,
  );
});

test("a gallery pathname is bound to that Player", () => {
  assert.equal(
    isPlayerBlobPathname(
      playerId,
      "gallery",
      `players/${playerId}/gallery/1.webp`,
    ),
    true,
  );
});

test("a pathname for another Player is rejected", () => {
  assert.equal(
    isPlayerBlobPathname(
      playerId,
      "presentation",
      `players/${otherId}/presentation/manu.jpg`,
    ),
    false,
  );
});

test("a presentation pathname is not valid as gallery", () => {
  assert.equal(
    isPlayerBlobPathname(
      playerId,
      "gallery",
      `players/${playerId}/presentation/manu.jpg`,
    ),
    false,
  );
});

test("a pathname without a file is rejected", () => {
  assert.equal(
    isPlayerBlobPathname(
      playerId,
      "presentation",
      `players/${playerId}/presentation/`,
    ),
    false,
  );
});

test("a Player image's format comes from its bytes, not its name", () => {
  const bytes = (...values: (number | string)[]) =>
    new Uint8Array(
      values.flatMap((value) =>
        typeof value === "string"
          ? [...value].map((c) => c.charCodeAt(0))
          : [value],
      ),
    );
  const jpeg = bytes(0xff, 0xd8, 0xff, 0xe0);
  assert.equal(playerImageType(1024, jpeg), "image/jpeg");
  assert.equal(
    playerImageType(1024, bytes(0x89, "PNG\r\n", 0x1a, "\n")),
    "image/png",
  );
  assert.equal(
    playerImageType(1024, bytes("RIFF", 0, 0, 0, 0, "WEBP")),
    "image/webp",
  );
  assert.equal(playerImageType(1024, bytes("GIF89a")), null);
  assert.equal(playerImageType(5 * 1024 * 1024 + 1, jpeg), null);
});

test("a Blob pathname uses the Player id, slot, and file name", () => {
  assert.equal(
    playerBlobPathname(playerId, "presentation", "manu.jpg"),
    `players/${playerId}/presentation/manu.jpg`,
  );
  assert.equal(
    playerBlobPathname(playerId, "gallery", "C:\\photos\\shot 1.png"),
    `players/${playerId}/gallery/shot-1.png`,
  );
  // Two dots in a row would fail the upload route's ".." check.
  const path = playerBlobPathname(
    playerId,
    "gallery",
    "nombre 23.12.2026..jpeg",
  );
  assert.equal(path, `players/${playerId}/gallery/nombre-23.12.2026.jpeg`);
  assert.equal(isPlayerBlobPathname(playerId, "gallery", path), true);
});

test("a presentation pathname is bound to that Coach", () => {
  assert.equal(
    isClientBlobPathname(
      "coach",
      otherId,
      "presentation",
      `coaches/${otherId}/presentation/pat.jpg`,
    ),
    true,
  );
  assert.equal(
    isClientBlobPathname(
      "coach",
      otherId,
      "presentation",
      `players/${otherId}/presentation/pat.jpg`,
    ),
    false,
  );
});

test("a Blob pathname uses the Coach id, slot, and file name", () => {
  assert.equal(
    clientBlobPathname("coach", otherId, "gallery", "shot 1.png"),
    `coaches/${otherId}/gallery/shot-1.png`,
  );
});
