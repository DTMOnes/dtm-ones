import { z } from "zod";

import { blockedLink, LINK_ERRORS } from "./allowed-links";

/** Private link token: 32 random bytes in base64url. */
export const contactTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

export const REPLY_MAX = 2000;

const MESSAGES = {
  en: {
    reason: "Please select seeking representation or looking for a player",
    language: "Please choose the language you'll write in",
    firstName: "First name is required",
    firstNameMax: "First name must be at most 80 characters",
    lastName: "Last name is required",
    lastNameMax: "Last name must be at most 80 characters",
    email: "Invalid email",
    phoneMin: "Phone must be at least 7 characters",
    phoneMax: "Phone must be at most 30 characters",
    message: "Message is required",
    messageMax: "Message must be at most 5,000 characters",
  },
  es: {
    reason: "Elige si buscas representación o un jugador",
    language: "Elige el idioma en el que vas a escribir",
    firstName: "El nombre es obligatorio",
    firstNameMax: "El nombre puede tener hasta 80 caracteres",
    lastName: "El apellido es obligatorio",
    lastNameMax: "El apellido puede tener hasta 80 caracteres",
    email: "El email no es válido",
    phoneMin: "El teléfono debe tener al menos 7 caracteres",
    phoneMax: "El teléfono puede tener hasta 30 caracteres",
    message: "El mensaje es obligatorio",
    messageMax: "El mensaje puede tener hasta 5.000 caracteres",
  },
} as const;

/** The /contact-test-2 form; its errors follow the page language. */
export function contactThreadSchema(lang: "en" | "es" = "en") {
  const m = MESSAGES[lang];
  return z.object({
    reason: z.enum(["seeking_representation", "looking_for_a_player"], {
      message: m.reason,
    }),
    language: z.enum(["en", "es"], { message: m.language }),
    firstName: z.string().trim().min(1, m.firstName).max(80, m.firstNameMax),
    lastName: z.string().trim().min(1, m.lastName).max(80, m.lastNameMax),
    email: z.email(m.email),
    phone: z.string().trim().min(7, m.phoneMin).max(30, m.phoneMax),
    message: z
      .string()
      .trim()
      .min(1, m.message)
      .max(5000, m.messageMax)
      .superRefine((text, ctx) => {
        const host = blockedLink(text);
        if (host)
          ctx.addIssue({ code: "custom", message: LINK_ERRORS[lang](host) });
      }),
  });
}

export type CreateContactThread = z.infer<
  ReturnType<typeof contactThreadSchema>
>;

export const contactReplySchema = z.object({
  token: contactTokenSchema,
  /** The page language, for the error texts. */
  lang: z.enum(["en", "es"]).default("en"),
  body: z
    .string()
    .trim()
    .min(1, "Write a message before sending.")
    .max(
      REPLY_MAX,
      `A message can have up to ${REPLY_MAX.toLocaleString("en")} characters.`,
    ),
});
