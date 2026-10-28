import "server-only";
import { z } from "zod";

/** Unset and empty mean the same: the end-to-end run blanks the Stripe keys to force the offline test double. */
const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());

/** Parsed once at boot. A missing variable fails here with its name, not on the first request that needs it. */
export const env = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_PATH: z.string().min(1).default("./data/app.db"),
    NEXT_PUBLIC_APP_URL: z.string().url().optional(),
    /** Outgoing email goes through Resend's HTTP API. Unset, emails wait in email_outbox. */
    RESEND_API_KEY: optional,
    MAIL_FROM: z.string().min(3).default("Fixture <hello@fixture.example>"),
    /** Google sign-in, from an OAuth client in Google Cloud. Both unset: the "Continue with Google" buttons are hidden. */
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    // Stripe, test mode only until Valten Studio Ltd is registered. With no secret key, payments run on the offline
    // test double in src/features/payments/test-double.ts, which moves no money and needs no network.
    STRIPE_SECRET_KEY: optional.refine((k) => k === undefined || /^(sk|rk)_test_/.test(k), "STRIPE_SECRET_KEY must be a test key (sk_test_ or rk_test_). Live keys wait for the Ltd."),
    // One signing secret per webhook endpoint, comma-separated: Fixture's own events, and connected accounts' events.
    STRIPE_WEBHOOK_SECRET: optional.transform((s) => (s ?? "").split(",").map((x) => x.trim()).filter(Boolean)),
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: optional.refine((k) => k === undefined || k.startsWith("pk_test_"), "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY must be a test key (pk_test_)."),
  })
  .refine((e) => Boolean(e.GOOGLE_CLIENT_ID) === Boolean(e.GOOGLE_CLIENT_SECRET), {
    message: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET go together: set both or neither.",
  })
  // The secret key is the switch: without it the publishable key is ignored and the double runs.
  .refine((e) => !e.STRIPE_SECRET_KEY || Boolean(e.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY), {
    message: "STRIPE_SECRET_KEY is set without NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: the card form needs the publishable key.",
  })
  .parse(process.env);

export const isProduction = env.NODE_ENV === "production";
