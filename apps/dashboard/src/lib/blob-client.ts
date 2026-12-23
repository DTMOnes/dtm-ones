import { upload } from "@vercel/blob/client";

import {
  clientBlobPathname,
  checkPlayerImage,
  type ClientBlobKind,
  type PlayerBlobSlot,
  type PlayerImageCheck,
  type PlayerImageContentType,
} from "@/utils/player-blob-path";

/** The image's format read from the file itself, or what is wrong with it and how to fix it. */
export async function readPlayerImage(file: File): Promise<PlayerImageCheck> {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  return checkPlayerImage(file.size, head);
}

/** Why an upload to Vercel Blob failed, and what to do. */
export function uploadProblem(error: unknown): string {
  if (error instanceof TypeError) {
    return "The connection to the server failed. Check your internet and try again.";
  }
  const message = error instanceof Error ? error.message : "";
  // Our upload route said no (it answers why, but Vercel Blob only reports this).
  if (message.includes("client token")) {
    return "The dashboard did not accept the upload: your session may have ended. Reload the page, sign in if asked, and try again.";
  }
  return message
    ? `${message.replace(/^Vercel Blob: /, "").replace(/\.$/, "")}. Try again.`
    : "The upload failed. Try again.";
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
