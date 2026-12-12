"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import { reorderLegendsSchema } from "@/lib/validation/clients";
import { createLegend, reorderLegends } from "@/utils/legends";

export const createLegendAction = staffActionClient
  .metadata({ actionName: "createLegend" })
  .action(async () => {
    const legend = await createLegend(db);

    revalidatePath("/legends");

    return { ok: true as const, id: legend.id };
  });

export const reorderLegendsAction = staffActionClient
  .metadata({ actionName: "reorderLegends" })
  .inputSchema(reorderLegendsSchema)
  .action(async ({ parsedInput }) => {
    await reorderLegends(db, parsedInput.ids);

    revalidatePath("/legends");

    return { ok: true as const };
  });
