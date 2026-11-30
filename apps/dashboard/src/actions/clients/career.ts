"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import {
  addAwardSchema,
  addCareerEntryFormSchema,
  addNationalTeamSchema,
  removeAwardSchema,
  removeCareerEntrySchema,
  removeNationalTeamSchema,
  setCurrentCareerEntrySchema,
  updateAwardSchema,
  updateCareerEntrySchema,
  updateNationalTeamSchema,
} from "@/lib/validation/career";
import {
  addAward,
  addCareerEntry,
  removeAward,
  removeCareerEntry,
  setCurrentCareerEntry,
  updateAward,
  updateCareerEntry,
} from "@/utils/career";
import {
  addNationalTeam,
  removeNationalTeam,
  updateNationalTeam,
} from "@/utils/national-teams";

export const addCareerEntryAction = staffActionClient
  .metadata({ actionName: "addCareerEntry" })
  .inputSchema(addCareerEntryFormSchema)
  .action(async ({ parsedInput }) => {
    const { clientId, makeCurrent, ...entry } = parsedInput;
    await addCareerEntry(db, clientId, entry, { makeCurrent });

    revalidatePath(`/clients/${clientId}`);

    return { ok: true as const };
  });

export const updateCareerEntryAction = staffActionClient
  .metadata({ actionName: "updateCareerEntry" })
  .inputSchema(updateCareerEntrySchema)
  .action(async ({ parsedInput }) => {
    const { clientId, entryId, ...entry } = parsedInput;
    await updateCareerEntry(db, clientId, entryId, entry);

    revalidatePath(`/clients/${clientId}`);

    return { ok: true as const };
  });

export const removeCareerEntryAction = staffActionClient
  .metadata({ actionName: "removeCareerEntry" })
  .inputSchema(removeCareerEntrySchema)
  .action(async ({ parsedInput }) => {
    await removeCareerEntry(db, parsedInput.clientId, parsedInput.entryId);

    revalidatePath(`/clients/${parsedInput.clientId}`);

    return { ok: true as const };
  });

export const setCurrentCareerEntryAction = staffActionClient
  .metadata({ actionName: "setCurrentCareerEntry" })
  .inputSchema(setCurrentCareerEntrySchema)
  .action(async ({ parsedInput }) => {
    await setCurrentCareerEntry(db, parsedInput.clientId, parsedInput.entryId);

    revalidatePath(`/clients/${parsedInput.clientId}`);

    return { ok: true as const };
  });

export const addAwardAction = staffActionClient
  .metadata({ actionName: "addAward" })
  .inputSchema(addAwardSchema)
  .action(async ({ parsedInput }) => {
    const { clientId, ...award } = parsedInput;
    await addAward(db, clientId, award);

    revalidatePath(`/clients/${clientId}`);

    return { ok: true as const };
  });

export const updateAwardAction = staffActionClient
  .metadata({ actionName: "updateAward" })
  .inputSchema(updateAwardSchema)
  .action(async ({ parsedInput }) => {
    const { clientId, awardId, ...award } = parsedInput;
    await updateAward(db, clientId, awardId, award);

    revalidatePath(`/clients/${clientId}`);

    return { ok: true as const };
  });

export const removeAwardAction = staffActionClient
  .metadata({ actionName: "removeAward" })
  .inputSchema(removeAwardSchema)
  .action(async ({ parsedInput }) => {
    await removeAward(db, parsedInput.clientId, parsedInput.awardId);

    revalidatePath(`/clients/${parsedInput.clientId}`);

    return { ok: true as const };
  });

export const addNationalTeamAction = staffActionClient
  .metadata({ actionName: "addNationalTeam" })
  .inputSchema(addNationalTeamSchema)
  .action(async ({ parsedInput }) => {
    const { clientId, ...period } = parsedInput;
    await addNationalTeam(db, clientId, period);

    revalidatePath(`/clients/${clientId}`);

    return { ok: true as const };
  });

export const updateNationalTeamAction = staffActionClient
  .metadata({ actionName: "updateNationalTeam" })
  .inputSchema(updateNationalTeamSchema)
  .action(async ({ parsedInput }) => {
    const { clientId, periodId, ...period } = parsedInput;
    await updateNationalTeam(db, clientId, periodId, period);

    revalidatePath(`/clients/${clientId}`);

    return { ok: true as const };
  });

export const removeNationalTeamAction = staffActionClient
  .metadata({ actionName: "removeNationalTeam" })
  .inputSchema(removeNationalTeamSchema)
  .action(async ({ parsedInput }) => {
    await removeNationalTeam(db, parsedInput.clientId, parsedInput.periodId);

    revalidatePath(`/clients/${parsedInput.clientId}`);

    return { ok: true as const };
  });
