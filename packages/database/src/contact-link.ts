import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

/*
 * The private link of a Contact Test conversation: dtmones.com/conversation/<token>.
 * The database keeps only the token's SHA-256 (to find the thread) and the token
 * encrypted with CONTACT_LINK_KEY (so reply emails can carry the same link).
 */

export const CONVERSATION_URL = "https://www.dtmones.com/conversation/";

/** 32 random bytes, base64url: 43 characters, not guessable. */
export function createContactToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashContactToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** CONTACT_LINK_KEY is 32 bytes in base64 (`openssl rand -base64 32`). */
function linkKey(key: string): Buffer {
  const bytes = Buffer.from(key, "base64");
  if (bytes.length !== 32) {
    throw new Error(
      "CONTACT_LINK_KEY must be 32 bytes in base64 (44 characters). Copy it again from .env.branch.",
    );
  }
  return bytes;
}

/** AES-256-GCM: "v1.<iv>.<tag>.<ciphertext>", each part base64url. */
export function encryptContactToken(token: string, key: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", linkKey(key), iv);
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return ["v1", iv, cipher.getAuthTag(), data]
    .map((part) =>
      typeof part === "string" ? part : part.toString("base64url"),
    )
    .join(".");
}

export function decryptContactToken(encrypted: string, key: string): string {
  const [version, iv, tag, data] = encrypted.split(".");
  if (version !== "v1" || !iv || !tag || !data) {
    throw new Error(
      "The saved conversation link is not in the expected format.",
    );
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    linkKey(key),
    Buffer.from(iv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  try {
    return Buffer.concat([
      decipher.update(Buffer.from(data, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new Error(
      "Could not read the saved conversation link: CONTACT_LINK_KEY is not the key it was saved with. Use the same key in the landing and the dashboard.",
    );
  }
}
