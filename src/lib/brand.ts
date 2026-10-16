/** The one place the product's name and public facts live. Rename here, nowhere else. */
export const BRAND = {
  name: "Fixture",
  tagline: "Your cleaner, every week, same slot.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "https://fixture.example",
  city: "Birmingham",
  supportEmail: "hello@fixture.example",
} as const;

/** Fixture's fixed fee on top of the cleaner's rate, in pence per hour. */
export const FEE_PENCE_PER_HOUR = 400;

/** The band a cleaner may set their hourly rate within, in pence. */
export const RATE_MIN_PENCE = 1350;
export const RATE_MAX_PENCE = 1650;
export const RATE_STEP_PENCE = 50;
export const RATE_DEFAULT_PENCE = 1450;
