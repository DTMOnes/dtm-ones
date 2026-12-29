import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";

import {
  createContactToken,
  decryptContactToken,
  encryptContactToken,
  hashContactToken,
} from "./contact-link";

test("a private link survives encryption and only its own key reads it", () => {
  const key = randomBytes(32).toString("base64");
  const token = createContactToken();

  assert.equal(token.length, 43);
  assert.match(hashContactToken(token), /^[0-9a-f]{64}$/);
  assert.notEqual(createContactToken(), token);

  const encrypted = encryptContactToken(token, key);
  assert.ok(encrypted.length <= 500, "fits contact_thread_create's limit");
  assert.equal(decryptContactToken(encrypted, key), token);

  assert.throws(
    () => decryptContactToken(encrypted, randomBytes(32).toString("base64")),
    /CONTACT_LINK_KEY is not the key/,
  );
  assert.throws(() => encryptContactToken(token, "short"), /32 bytes/);
});
