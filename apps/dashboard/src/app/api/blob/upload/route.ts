import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

import { env } from "@/config/env";
import { db } from "@/lib/db";
import { playerBlobClientPayloadSchema } from "@/lib/validation/players";
import { getSession } from "@/utils/auth/get-session";
import { getCoach } from "@/utils/coaches";
import {
  PLAYER_IMAGE_CONTENT_TYPES,
  PLAYER_IMAGE_MAX_BYTES,
  isClientBlobPathname,
} from "@/utils/player-blob-path";
import { getPlayer } from "@/utils/players";

export async function POST(request: Request): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      token: env.BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        let payload: unknown;
        try {
          payload = JSON.parse(clientPayload ?? "{}");
        } catch {
          throw new Error("Invalid upload.");
        }

        const parsed = playerBlobClientPayloadSchema.safeParse(payload);
        if (!parsed.success) {
          throw new Error("Invalid upload.");
        }

        if (
          !isClientBlobPathname(
            parsed.data.kind,
            parsed.data.clientId,
            parsed.data.slot,
            pathname,
          )
        ) {
          throw new Error("Invalid upload path.");
        }

        const client =
          parsed.data.kind === "player"
            ? await getPlayer(db, parsed.data.clientId)
            : await getCoach(db, parsed.data.clientId);
        if (!client) {
          throw new Error(
            parsed.data.kind === "player"
              ? "Player not found."
              : "Coach not found.",
          );
        }

        // Only a Legend has the About image and Moments.
        if (
          (parsed.data.slot === "about" || parsed.data.slot === "moments") &&
          !(client as { isLegend?: boolean }).isLegend
        ) {
          throw new Error("Invalid upload.");
        }

        return {
          allowedContentTypes: [...PLAYER_IMAGE_CONTENT_TYPES],
          maximumSizeInBytes: PLAYER_IMAGE_MAX_BYTES,
          addRandomSuffix: true,
          allowOverwrite: false,
        };
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed." },
      { status: 400 },
    );
  }
}
