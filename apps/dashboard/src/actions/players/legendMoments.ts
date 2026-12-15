"use server";

import { revalidatePath } from "next/cache";

import { deleteBlobs } from "@/lib/blob";
import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import {
  commitPlayerImageSchema,
  removeLegendMomentSchema,
  reorderLegendMomentsSchema,
  updateLegendMomentSchema,
} from "@/lib/validation/players";
import {
  addLegendMoment,
  removeLegendMoment,
  reorderLegendMoments,
  updateLegendMomentCaption,
} from "@/utils/legend-moments";
import { joinMomentCaption } from "@/utils/moment-caption";

export const addLegendMomentAction = staffActionClient
  .metadata({ actionName: "addLegendMoment" })
  .inputSchema(commitPlayerImageSchema)
  .action(async ({ parsedInput }) => {
    const moment = await addLegendMoment(
      db,
      parsedInput.clientId,
      { url: parsedInput.url, pathname: parsedInput.pathname },
      deleteBlobs,
    );
    revalidatePath(`/legends/${parsedInput.clientId}`);
    return { ok: true as const, moment };
  });

export const updateLegendMomentAction = staffActionClient
  .metadata({ actionName: "updateLegendMoment" })
  .inputSchema(updateLegendMomentSchema)
  .action(async ({ parsedInput }) => {
    await updateLegendMomentCaption(
      db,
      parsedInput.clientId,
      parsedInput.momentId,
      joinMomentCaption(parsedInput.title, parsedInput.description),
    );
    revalidatePath(`/legends/${parsedInput.clientId}`);
    return { ok: true as const };
  });

export const removeLegendMomentAction = staffActionClient
  .metadata({ actionName: "removeLegendMoment" })
  .inputSchema(removeLegendMomentSchema)
  .action(async ({ parsedInput }) => {
    await removeLegendMoment(
      db,
      parsedInput.clientId,
      parsedInput.momentId,
      deleteBlobs,
    );
    revalidatePath(`/legends/${parsedInput.clientId}`);
    return { ok: true as const };
  });

export const reorderLegendMomentsAction = staffActionClient
  .metadata({ actionName: "reorderLegendMoments" })
  .inputSchema(reorderLegendMomentsSchema)
  .action(async ({ parsedInput }) => {
    await reorderLegendMoments(db, parsedInput.clientId, parsedInput.momentIds);
    revalidatePath(`/legends/${parsedInput.clientId}`);
    return { ok: true as const };
  });
