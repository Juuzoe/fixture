/** The cookie question already answered "essential only", for every browser the suite opens (playwright.config.ts). */
export const CONSENT_NO = {
  name: "fixture_consent",
  value: "no",
  domain: "localhost",
  path: "/",
  expires: -1,
  httpOnly: false,
  secure: false,
  sameSite: "Lax" as const,
};
