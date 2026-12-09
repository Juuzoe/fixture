import "server-only";
import { z } from "zod";

/** Unset and empty mean the same: the end-to-end run blanks the Stripe keys to force the offline test double. */
const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());

/** Parsed once at boot. A missing variable fails here with its name, not on the first request that needs it. */
export const env = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_PATH: z.string().min(1).default("./data/app.db"),
    /** Set only for the Vercel demo (deploy/README.md): each server starts from this seeded copy, so the data resets. */
    DATABASE_TEMPLATE: optional,
    NEXT_PUBLIC_APP_URL: z.string().url().optional(),
    /** The surface the ink and quiet bands get (src/styles/backdrops.css). "none" is the flat fill of October 2026. */
    BACKDROP: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["graphite", "halftone", "paper", "none"]).default("halftone")),
    /** Outgoing email goes through Resend's HTTP API. Unset, emails wait in email_outbox. */
    RESEND_API_KEY: optional,
    MAIL_FROM: z.string().min(3).default("Fixture <hello@fixture.example>"),
    /** Google sign-in, from an OAuth client in Google Cloud. Both unset: the "Continue with Google" buttons are hidden. */
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    /** Sign in with Apple, from the Apple developer account: the Services ID, the team, and a Sign in with Apple key (its id and the .p8 text). All four unset: hidden. */
    APPLE_CLIENT_ID: optional,
    APPLE_TEAM_ID: optional,
    APPLE_KEY_ID: optional,
    APPLE_PRIVATE_KEY: optional,
    /** Shows a sign-in provider that is not set up yet as a greyed-out button, to see the page as it will be. On in development unless set to 0; off in production unless set to 1. */
    AUTH_PLACEHOLDERS: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["0", "1"]).optional()),
    /**
     * Shows households' reviews of pros to other people: the score on tiles and profiles, and the reviews themselves.
     * Off unless set to 1. Reviews are collected either way; PRODUCT.md, "Before reviews go public", lists what the
     * owner settles first (the Online Safety Act check).
     */
    REVIEWS_PUBLIC: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["0", "1"]).optional()),
    /**
     * Opens the public pages to search engines. Off unless set to 1: every page then tells them to stay out. On, the
     * home page, For pros, Pricing, each service's page, the guides, the terms and the privacy notice are open; Find a
     * pro, profiles, the sign-in pages and every signed-in page stay closed: the first two list named people. Read at build (next.config.ts sends the
     * header), so release after changing it. The rules themselves are in src/lib/indexing.ts.
     */
    SEARCH_INDEXING: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["0", "1"]).optional()),
    // Stripe, test or live keys. With no secret key, payments run on the offline test double in
    // src/features/payments/test-double.ts, which moves no money and needs no network.
    STRIPE_SECRET_KEY: optional.refine((k) => k === undefined || /^(sk|rk)_(test|live)_/.test(k), "STRIPE_SECRET_KEY must be a secret or restricted key (sk_ or rk_, test or live)."),
    // One signing secret per webhook endpoint, comma-separated: Fixture's own events, and connected accounts' events.
    STRIPE_WEBHOOK_SECRET: optional.transform((s) => (s ?? "").split(",").map((x) => x.trim()).filter(Boolean)),
    /** Says the offline stand-in is meant. Needed on a live server with no Stripe key: see the check below. */
    PAYMENTS: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["test-double"]).optional()),
    /** The address people write to, shown in the footer, the privacy notice and every email. Public, like the site's own address. */
    NEXT_PUBLIC_SUPPORT_EMAIL: z.preprocess((v) => (v === "" ? undefined : v), z.string().email().optional()),
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: optional.refine((k) => k === undefined || /^pk_(test|live)_/.test(k), "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY must be a publishable key (pk_test_ or pk_live_)."),
  })
  .refine((e) => Boolean(e.GOOGLE_CLIENT_ID) === Boolean(e.GOOGLE_CLIENT_SECRET), {
    message: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET go together: set both or neither.",
  })
  .refine((e) => new Set([e.APPLE_CLIENT_ID, e.APPLE_TEAM_ID, e.APPLE_KEY_ID, e.APPLE_PRIVATE_KEY].map(Boolean)).size === 1, {
    message: "APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY go together: set all four or none.",
  })
  // The secret key is the switch: without it the publishable key is ignored and the double runs.
  .refine((e) => !e.STRIPE_SECRET_KEY || Boolean(e.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY), {
    message: "STRIPE_SECRET_KEY is set without NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: the card form needs the publishable key.",
  })
  // A live server with no Stripe key used to start on the offline stand-in without a word: households "paid" by picking
  // a test card, visits showed Paid, and no money existed. Now it has to be said on purpose. The demo that resets
  // (DATABASE_TEMPLATE) is the stand-in by design, and a build reads this file with no server settings at all.
  .refine((e) => e.NODE_ENV !== "production" || process.env.NEXT_PHASE === "phase-production-build" || Boolean(e.STRIPE_SECRET_KEY) || e.PAYMENTS === "test-double" || Boolean(e.DATABASE_TEMPLATE), {
    message: "STRIPE_SECRET_KEY is not set, so payments would run on the offline stand-in that moves no money. Set the key, or set PAYMENTS=test-double to run the stand-in on purpose.",
  })
  .parse(process.env);

export const isProduction = env.NODE_ENV === "production";

/** Whether reviews are shown to anyone but their author and the admin. The one switch for it. */
export const reviewsArePublic = env.REVIEWS_PUBLIC === "1";

/** Whether search engines are let into the public pages. The one switch for it. */
export const searchIndexingOn = env.SEARCH_INDEXING === "1";

/**
 * The read-only portfolio demo on Vercel (deploy/README.md): every page says so, the database is opened read-only,
 * forms save nothing, and sign-in, the admin and background jobs are off.
 */
export const isResettingDemo = Boolean(env.DATABASE_TEMPLATE);
