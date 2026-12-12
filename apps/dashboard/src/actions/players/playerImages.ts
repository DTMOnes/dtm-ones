"use server";

import { revalidatePath } from "next/cache";

import { deleteBlobs } from "@/lib/blob";
import { db } from "@/lib/db";
import { staffActionClient } from "@/lib/safe-action";
import {
  clearPresentationImageSchema,
  commitPlayerImageSchema,
  removePlayerGalleryImageSchema,
} from "@/lib/validation/players";
import {
  addPlayerGalleryImage,
  clearAboutImage,
  clearPresentationImage,
  commitAboutImage,
  commitPresentationImage,
  removePlayerGalleryImage,
} from "@/utils/players";

export const commitPresentationImageAction = staffActionClient
  .metadata({ actionName: "commitPresentationImage" })
  .inputSchema(commitPlayerImageSchema)
  .action(async ({ parsedInput }) => {
    const client = await commitPresentationImage(
      db,
      parsedInput.clientId,
      { url: parsedInput.url, pathname: parsedInput.pathname },
      deleteBlobs,
    );

    revalidatePath("/clients");
    revalidatePath("/legends");
    revalidatePath(`/clients/${parsedInput.clientId}`);

    return { ok: true as const, client };
  });

export const clearPresentationImageAction = staffActionClient
  .metadata({ actionName: "clearPresentationImage" })
  .inputSchema(clearPresentationImageSchema)
  .action(async ({ parsedInput }) => {
    const client = await clearPresentationImage(
      db,
      parsedInput.clientId,
      deleteBlobs,
    );

    revalidatePath("/clients");
    revalidatePath("/legends");
    revalidatePath(`/clients/${parsedInput.clientId}`);

    return { ok: true as const, client };
  });

export const addPlayerGalleryImageAction = staffActionClient
  .metadata({ actionName: "addPlayerGalleryImage" })
  .inputSchema(commitPlayerImageSchema)
  .action(async ({ parsedInput }) => {
    const image = await addPlayerGalleryImage(
      db,
      parsedInput.clientId,
      { url: parsedInput.url, pathname: parsedInput.pathname },
      deleteBlobs,
    );

    revalidatePath(`/clients/${parsedInput.clientId}`);

    return { ok: true as const, image };
  });

export const removePlayerGalleryImageAction = staffActionClient
  .metadata({ actionName: "removePlayerGalleryImage" })
  .inputSchema(removePlayerGalleryImageSchema)
  .action(async ({ parsedInput }) => {
    await removePlayerGalleryImage(
      db,
      parsedInput.clientId,
      parsedInput.imageId,
      deleteBlobs,
    );

    revalidatePath(`/clients/${parsedInput.clientId}`);

    return { ok: true as const };
  });

export const commitAboutImageAction = staffActionClient
  .metadata({ actionName: "commitAboutImage" })
  .inputSchema(commitPlayerImageSchema)
  .action(async ({ parsedInput }) => {
    const client = await commitAboutImage(
      db,
      parsedInput.clientId,
      { url: parsedInput.url, pathname: parsedInput.pathname },
      deleteBlobs,
    );

    revalidatePath(`/legends/${parsedInput.clientId}`);

    return { ok: true as const, client };
  });

export const clearAboutImageAction = staffActionClient
  .metadata({ actionName: "clearAboutImage" })
  .inputSchema(clearPresentationImageSchema)
  .action(async ({ parsedInput }) => {
    await clearAboutImage(db, parsedInput.clientId, deleteBlobs);

    revalidatePath(`/legends/${parsedInput.clientId}`);

    return { ok: true as const };
  });
