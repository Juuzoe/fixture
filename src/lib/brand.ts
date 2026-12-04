/** The one place the product's name and public facts live. Rename here, nowhere else. */
export const BRAND = {
  name: "Fixture",
  tagline: "Help at home, from pros we check in person.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "https://fixture.example",
  city: "Birmingham",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "hello@fixture.example",
} as const;

/** Who runs Fixture, as the terms and privacy notice name it. A sole trader must also show their own name and address. */
export const OPERATOR = {
  tradingName: "Valten Studio",
  form: "a sole trader trading as Valten Studio, until Valten Studio Ltd is registered",
} as const;

/** Pros set their own rate. These bounds only catch typing mistakes; each service's usual range is guidance, not a rule. */
export const RATE_LIMITS = { min: 1000, max: 6000 } as const;
export const RATE_STEP_PENCE = 50;
