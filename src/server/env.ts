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
    /** Outgoing email goes through Resend's HTTP API. Unset, emails wait in email_outbox. */
    RESEND_API_KEY: z.string().min(1).optional(),
    MAIL_FROM: z.string().min(3).default("Fixture <hello@fixture.example>"),
  })
  .parse(process.env);

export const isProduction = env.NODE_ENV === "production";
