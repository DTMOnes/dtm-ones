"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import {
  setPlayerRosterTabSchema,
  setPlayerVisibilitySchema,
} from "@/lib/validation/players";
import { setPlayerRosterTab, setPlayerVisibility } from "@/utils/players";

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

export const setPlayerRosterTabAction = staffActionClient
  .metadata({ actionName: "setPlayerRosterTab" })
  .inputSchema(setPlayerRosterTabSchema)
  .action(async ({ parsedInput }) => {
    await setPlayerRosterTab(db, parsedInput.id, parsedInput.rosterTab);

    revalidatePath("/clients");
    revalidatePath("/legends");
    revalidatePath(`/clients/${parsedInput.id}`);

    return { ok: true as const };
  });
