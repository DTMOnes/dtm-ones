import { z } from "zod";

const requiredText = z.string().trim().min(1);

const optionalText = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? null : value ?? null,
  z.string().trim().nullable(),
);

export const addCareerEntrySchema = z.object({
  clientId: z.uuid(),
  season: requiredText,
  club: requiredText,
  league: optionalText,
  country: optionalText,
});

/** The Add club form: "Set as current team" picks it right away (latest season only). */
export const addCareerEntryFormSchema = addCareerEntrySchema.extend({
  makeCurrent: z.boolean().optional(),
});

export const removeCareerEntrySchema = z.object({
  clientId: z.uuid(),
  entryId: z.uuid(),
});

export const setCurrentCareerEntrySchema = z.object({
  clientId: z.uuid(),
  /** null clears the choice: the profile falls back to season order. */
  entryId: z.uuid().nullable(),
});

export const addAwardSchema = z.object({
  clientId: z.uuid(),
  title: requiredText,
  detail: optionalText,
  year: optionalText,
  kind: z.enum(["team", "individual"], "Choose team title or individual award."),
});

export const removeAwardSchema = z.object({
  clientId: z.uuid(),
  awardId: z.uuid(),
});

export const updateCareerEntrySchema = addCareerEntrySchema.extend({
  entryId: z.uuid(),
});

export const updateAwardSchema = addAwardSchema.extend({
  awardId: z.uuid(),
});

const year = z
  .string()
  .trim()
  .regex(/^\d{4}$/, "Use a 4-digit year.")
  .transform(Number)
  .refine((value) => value >= 1950 && value <= new Date().getFullYear() + 1, {
    message: "Check the year.",
  });

/** A national team stint as typed: "ongoing" leaves the end year out (Present). */
export const addNationalTeamSchema = z
  .object({
    clientId: z.uuid(),
    countryCode: z.string().trim().min(2, "Choose the country."),
    team: requiredText,
    fromYear: year,
    toYear: z.string().trim(),
    ongoing: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.ongoing) return;
    const to = Number(value.toYear);
    if (!/^\d{4}$/.test(value.toYear)) {
      ctx.addIssue({
        code: "custom",
        path: ["toYear"],
        message: "Add the end year, or tick “Still plays”.",
      });
    } else if (to < value.fromYear) {
      ctx.addIssue({
        code: "custom",
        path: ["toYear"],
        message: "The end year comes before the start.",
      });
    }
  })
  .transform(({ toYear, ongoing, ...rest }) => ({
    ...rest,
    toYear: ongoing ? null : Number(toYear),
  }));

export const updateNationalTeamSchema = z
  .object({ periodId: z.uuid() })
  .and(addNationalTeamSchema);

export const removeNationalTeamSchema = z.object({
  clientId: z.uuid(),
  periodId: z.uuid(),
});
