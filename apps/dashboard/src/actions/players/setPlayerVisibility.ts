"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import {
  setPlayerDtmArgentinaSchema,
  setPlayerVisibilitySchema,
} from "@/lib/validation/players";
import { setPlayerDtmArgentina, setPlayerVisibility } from "@/utils/players";

export const setPlayerVisibilityAction = staffActionClient
  .metadata({ actionName: "setPlayerVisibility" })
  .inputSchema(setPlayerVisibilitySchema)
  .action(async ({ parsedInput }) => {
    const player = await setPlayerVisibility(
      db,
      parsedInput.id,
      parsedInput.visibility,
    );

    revalidatePath("/clients");
    revalidatePath("/legends");
    revalidatePath(`/clients/${parsedInput.id}`);

    return { ok: true as const, player };
  });

export const setPlayerDtmArgentinaAction = staffActionClient
  .metadata({ actionName: "setPlayerDtmArgentina" })
  .inputSchema(setPlayerDtmArgentinaSchema)
  .action(async ({ parsedInput }) => {
    await setPlayerDtmArgentina(db, parsedInput.id, parsedInput.dtmArgentina);

    revalidatePath("/clients");
    revalidatePath("/legends");
    revalidatePath(`/clients/${parsedInput.id}`);

    return { ok: true as const };
  });
