import { upload } from "@vercel/blob/client";

import {
  clientBlobPathname,
  playerImageType,
  type ClientBlobKind,
  type PlayerBlobSlot,
  type PlayerImageContentType,
} from "@/utils/player-blob-path";

/** JPEG, PNG or WebP of 5 MB or less, read from the file itself; null otherwise. */
export async function readPlayerImageType(
  file: File,
): Promise<PlayerImageContentType | null> {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  return playerImageType(file.size, head);
}

export async function uploadPlayerImage(
  kind: ClientBlobKind,
  clientId: string,
  slot: PlayerBlobSlot,
  file: File,
  contentType: PlayerImageContentType,
): Promise<{ url: string; pathname: string }> {
  const blob = await upload(
    clientBlobPathname(kind, clientId, slot, file.name),
    file,
    {
      access: "public",
      handleUploadUrl: "/api/blob/upload",
      clientPayload: JSON.stringify({ clientId, kind, slot }),
      contentType,
    },
  );

  return { url: blob.url, pathname: blob.pathname };
}
