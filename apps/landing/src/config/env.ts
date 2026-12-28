import { env as databaseEnv } from "@dtm/database/env";
import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  extends: [databaseEnv],
  server: {
    NODE_ENV: z.enum(["development", "production", "test"]),
    /** Instagram API with Instagram Login, long-lived token. Optional: without it the feeds fall back. */
    INSTAGRAM_ACCESS_TOKEN: z.string().min(1).optional(),
    /** Contact Test emails. Optional: without it messages are saved and no email goes out. */
    RESEND_API_KEY: z.string().min(1).optional(),
    /** Encrypts the Contact Test private links (same key as the dashboard). Optional: without it /contact-test-2 can't send. */
    CONTACT_LINK_KEY: z.string().min(1).optional(),
  },

  /**
   * Next.js statically analyzes only `NEXT_PUBLIC_*` references; list them here.
   * Server variables are read from `process.env` at runtime (see env-nextjs).
   */
  experimental__runtimeEnv: {},
  emptyStringAsUndefined: true,

  /** Set `SKIP_ENV_VALIDATION=true` only when required (e.g. incomplete CI env). */
  skipValidation: process.env.SKIP_ENV_VALIDATION === "true",
});
