// "about": a Legend's image beside the About text; "moments": a Legend's Moments.
export const PLAYER_BLOB_SLOTS = [
  "presentation",
  "gallery",
  "about",
  "moments",
] as const;

export type PlayerBlobSlot = (typeof PLAYER_BLOB_SLOTS)[number];

export type ClientBlobKind = "player" | "coach";

export const PLAYER_IMAGE_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const PLAYER_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export type PlayerImageContentType =
  (typeof PLAYER_IMAGE_CONTENT_TYPES)[number];

export type PlayerImageCheck =
  | { contentType: PlayerImageContentType }
  | { problem: string };

/**
 * A Player image's format from its first bytes, or what is wrong with the file and how to
 * fix it. Not from the browser's file type: that comes from the file name, and some names
 * (e.g. from a Mac) leave it out.
 */
export function checkPlayerImage(
  size: number,
  head: Uint8Array,
): PlayerImageCheck {
  if (size > PLAYER_IMAGE_MAX_BYTES) {
    const mb = (size / 1024 / 1024).toFixed(1);
    return {
      problem: `It is ${mb} MB and the limit is 5 MB. Make it smaller and try again.`,
    };
  }
  const text = (from: number, to: number) =>
    String.fromCharCode(...head.subarray(from, to));
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return { contentType: "image/jpeg" };
  }
  if (text(0, 8) === "\x89PNG\r\n\x1a\n") return { contentType: "image/png" };
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") {
    return { contentType: "image/webp" };
  }
  if (
    text(4, 8) === "ftyp" &&
    /^(heic|heix|mif1|msf1|hevc)$/.test(text(8, 12))
  ) {
    return {
      problem:
        "It is a HEIC photo (the iPhone format). Export it as JPEG and try again.",
    };
  }
  if (text(0, 4) === "GIF8") {
    return {
      problem: "It is a GIF. Save it as JPEG, PNG, or WebP and try again.",
    };
  }
  return {
    problem:
      "It is not a JPEG, PNG, or WebP image. Save it in one of those formats and try again.",
  };
}

export function clientBlobPrefix(
  kind: ClientBlobKind,
  clientId: string,
  slot: PlayerBlobSlot,
): string {
  return `${kind === "player" ? "players" : "coaches"}/${clientId}/${slot}/`;
}

export function clientBlobPathname(
  kind: ClientBlobKind,
  clientId: string,
  slot: PlayerBlobSlot,
  fileName: string,
): string {
  const base =
    fileName
      .split(/[/\\]/)
      .pop()
      ?.replace(/[^\w.\-]+/g, "-")
      .replace(/\.{2,}/g, ".") || "image";
  return `${clientBlobPrefix(kind, clientId, slot)}${base}`;
}

export function playerBlobPathname(
  playerId: string,
  slot: PlayerBlobSlot,
  fileName: string,
): string {
  return clientBlobPathname("player", playerId, slot, fileName);
}

export function isClientBlobPathname(
  kind: ClientBlobKind,
  clientId: string,
  slot: PlayerBlobSlot,
  pathname: string,
): boolean {
  const prefix = clientBlobPrefix(kind, clientId, slot);
  if (!pathname.startsWith(prefix)) {
    return false;
  }

  const rest = pathname.slice(prefix.length);
  return rest.length > 0 && !rest.includes("..") && !rest.includes("/");
}

export function isPlayerBlobPathname(
  playerId: string,
  slot: PlayerBlobSlot,
  pathname: string,
): boolean {
  return isClientBlobPathname("player", playerId, slot, pathname);
}
