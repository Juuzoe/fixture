// What a live server still needs before real households use it, for /admin/health. Pure, so node:test can import it.
// The list is the part of a pre-launch check that the server can answer about itself; what only a person can test
// (a real card, a real inbox) is in deploy/README.md.

export type SetupFacts = {
  /** NEXT_PUBLIC_APP_URL is set. */
  siteAddress: boolean;
  /** NEXT_PUBLIC_SUPPORT_EMAIL is set. */
  supportEmail: boolean;
  payments: "stripe-live" | "stripe-test" | "stand-in";
  /** How many webhook signing secrets are set. */
  webhookSecrets: number;
  /** RESEND_API_KEY is set. */
  mailProvider: boolean;
  /** MAIL_FROM is still the address the code ships with. */
  mailFromIsExample: boolean;
  google: boolean;
  apple: boolean;
  reviewsPublic: boolean;
  searchIndexing: boolean;
  /** Accounts the seed script made (@fixture.local). */
  seededAccounts: number;
};

/** done: nothing to do. todo: the site is wrong or unsafe until it is done. choice: off or on by the owner's decision. */
export type SetupState = "done" | "todo" | "choice";

export type SetupCheck = {
  id: string;
  label: string;
  state: SetupState;
  detail: string;
  /** What to run, from the owner's own machine. A secret is typed when the command asks, never on the line. */
  command?: string;
};

const SET = "ssh vps app-env fixture";

export function setupChecks(f: SetupFacts): SetupCheck[] {
  const checks: SetupCheck[] = [];

  checks.push(
    f.siteAddress
      ? { id: "site-address", label: "The site's address", state: "done", detail: "Every link in an email and every return from Stripe is built from it." }
      : {
          id: "site-address",
          label: "The site's address",
          state: "todo",
          detail: "Not set, so links are built from whatever address a request arrived with, and the sitemap names fixture.example.",
          command: `${SET} NEXT_PUBLIC_APP_URL=https://<domain>`,
        },
  );

  checks.push(
    f.supportEmail
      ? { id: "support-email", label: "The address people write to", state: "done", detail: "Shown in the footer, the terms, the privacy notice and every email. A report that nobody came arrives there." }
      : {
          id: "support-email",
          label: "The address people write to",
          state: "todo",
          detail: "Not set, so the footer, the terms, the privacy notice and every email show hello@fixture.example, which receives nothing. A household's report that nobody came is emailed there too.",
          command: `${SET} NEXT_PUBLIC_SUPPORT_EMAIL=hello@<domain>`,
        },
  );

  if (f.payments === "stripe-live") {
    checks.push({ id: "payments", label: "Payments", state: "done", detail: "Stripe's live keys are set: cards are held and charged for real." });
  } else if (f.payments === "stripe-test") {
    checks.push({
      id: "payments",
      label: "Payments",
      state: "todo",
      detail: "Stripe is on test keys: the card form is Stripe's, and no money moves.",
      command: `${SET} STRIPE_SECRET_KEY`,
    });
  } else {
    checks.push({
      id: "payments",
      label: "Payments",
      state: "todo",
      detail: "The offline stand-in is running: a household picks a test card from a list and no money moves.",
      command: `${SET} STRIPE_SECRET_KEY`,
    });
  }

  if (f.payments !== "stand-in") {
    checks.push(
      f.webhookSecrets > 0
        ? { id: "webhook", label: "Stripe's events", state: "done", detail: `${f.webhookSecrets === 1 ? "One signing secret is" : `${f.webhookSecrets} signing secrets are`} set, so Stripe's events are accepted.` }
        : {
            id: "webhook",
            label: "Stripe's events",
            state: "todo",
            detail: "No signing secret is set, so every event Stripe sends about a hold, a card or a pro's account is refused.",
            command: `${SET} STRIPE_WEBHOOK_SECRET`,
          },
    );
  }

  if (!f.mailProvider) {
    checks.push({
      id: "email",
      label: "Email",
      state: "todo",
      detail: "No email provider is set, so nothing leaves the server: every email waits on the Emails page.",
      command: `${SET} RESEND_API_KEY`,
    });
  } else if (f.mailFromIsExample) {
    checks.push({
      id: "email",
      label: "Email",
      state: "todo",
      detail: "Emails are sent from hello@fixture.example. The provider refuses an address on a domain it has not verified.",
      command: `${SET} MAIL_FROM="Fixture <hello@<domain>>"`,
    });
  } else {
    checks.push({ id: "email", label: "Email", state: "done", detail: "Emails go out through the provider, from the site's own address." });
  }

  checks.push(
    f.seededAccounts === 0
      ? { id: "seeded-accounts", label: "Seeded accounts", state: "done", detail: "No account from the seed script is in this database." }
      : {
          id: "seeded-accounts",
          label: "Seeded accounts",
          state: "todo",
          detail: `${f.seededAccounts} ${f.seededAccounts === 1 ? "account" : "accounts"} from the seed script (@fixture.local) ${f.seededAccounts === 1 ? "is" : "are"} in this database. Their passwords are in the repository, so remove them before real households sign up.`,
        },
  );

  const providers = [f.google ? "Google" : null, f.apple ? "Apple" : null].filter((p): p is string => p !== null);
  checks.push({
    id: "sign-in",
    label: "Sign-in with Google and Apple",
    state: "choice",
    detail: providers.length === 2 ? "Both are on." : providers.length === 1 ? `${providers[0]} is on. The other button is hidden until its keys are set.` : "Both buttons are hidden until their keys are set. Email and password works without them.",
  });

  checks.push({
    id: "reviews",
    label: "Reviews",
    state: "choice",
    detail: f.reviewsPublic
      ? "Scores and reviews show on tiles and profiles."
      : "Reviews are collected, and shown to nobody but their author and you. PRODUCT.md, “Before reviews go public”, lists what to settle first.",
    command: f.reviewsPublic ? undefined : `${SET} REVIEWS_PUBLIC=1`,
  });

  checks.push({
    id: "search",
    label: "Search engines",
    state: "choice",
    detail: f.searchIndexing
      ? "The public pages are open to search engines. Find a pro, profiles and every signed-in page stay closed."
      : "Every page tells search engines to stay out.",
    command: f.searchIndexing ? undefined : `${SET} SEARCH_INDEXING=1`,
  });

  return checks;
}

/** How many checks still need the owner: what the board and the admin's front page count. */
export function setupLeft(checks: SetupCheck[]): number {
  return checks.filter((c) => c.state === "todo").length;
}
