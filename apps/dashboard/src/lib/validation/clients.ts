import { z } from "zod";

export const createClientSchema = z.object({
  kind: z.enum(["player", "coach"]),
});

export const reorderLegendsSchema = z.object({
  ids: z.array(z.uuid()).max(500),
});

export const clientIdSchema = z.object({
  id: z.uuid(),
});
