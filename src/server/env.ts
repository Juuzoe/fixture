import "server-only";
import { z } from "zod";

/** Parsed once at boot. A missing variable fails here with its name, not on the first request that needs it. */
export const env = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_PATH: z.string().min(1).default("./data/app.db"),
    ADMIN_EMAILS: z
      .string()
      .default("")
      .transform((s) =>
        s
          .split(",")
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean),
      ),
    NEXT_PUBLIC_APP_URL: z.string().url().optional(),
    /** Both needed to send real email; without them mail is only recorded in the outbox table. */
    RESEND_API_KEY: z.string().optional().transform((v) => v || undefined),
    MAIL_FROM: z.string().optional().transform((v) => v || undefined),
  })
  .parse(process.env);

export const isProduction = env.NODE_ENV === "production";
