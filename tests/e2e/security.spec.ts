import { expect, test } from "@playwright/test";
import { signIn } from "./support";

/**
 * The holes the November 2026 security review found, each kept shut by a test that fails if it reopens.
 * Needs the seed: the household priya@fixture.local, the pro agnieszka@fixture.local and the admin.
 */

// An address of its own, so these sign-ins count against nothing else in the run.
test.use({ extraHTTPHeaders: { "x-forwarded-for": `10.252.${Math.floor(Math.random() * 254)}.${1 + Math.floor(Math.random() * 254)}` } });

const ADMIN_PAGES = ["/admin/clients", "/admin/pros", "/admin/emails", "/admin/introductions", "/admin/board", "/admin/dashboard", "/admin/health"];

test("a household asking for an admin page gets none of its data, in the page or in the data behind it", async ({ page }) => {
  await signIn(page, "priya@fixture.local", "fixture-household-2026");
  for (const path of ADMIN_PAGES) {
    // Once as a page, once as the data a client navigation asks for.
    const asked: Array<Record<string, string>> = [{}, { rsc: "1" }];
    for (const headers of asked) {
      const body = await (await page.request.get(path, { headers })).text();
      const others = (body.match(/[a-z0-9.]+@fixture\.local/g) ?? []).filter((email) => email !== "priya@fixture.local");
      expect(others, `${path} ${JSON.stringify(headers)}`).toEqual([]);
    }
  }
  await page.goto("/admin/clients");
  await expect(page.getByRole("heading", { name: "This page is for the Fixture admin." })).toBeVisible();
});

test("the admin still sees the admin pages", async ({ page }) => {
  await signIn(page, "admin@fixture.local", "fixture-admin-2026");
  await page.goto("/admin/clients");
  await expect(page.getByRole("heading", { name: "Households" })).toBeVisible();
  // The list is paged, so any household's address will do: the point is that the admin gets the data.
  await expect(page.getByRole("main").getByText(/@fixture\.local/).filter({ visible: true }).first()).toBeVisible();
});

test("a next address that would leave the site is ignored at sign-in", async ({ page }) => {
  // A tab in the path is dropped by the browser, which turns the rest into another site's address.
  await page.goto(`/sign-in?next=${encodeURIComponent("/\t/evil.example")}`);
  await page.getByLabel("Email").fill("priya@fixture.local");
  await page.getByLabel("Password").fill("fixture-household-2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/home$/);
});

test("every page carries the security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).toContain("object-src 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
});

test("the health check says only whether it is healthy", async ({ request }) => {
  expect(Object.keys(await (await request.get("/api/health")).json()).sort()).toEqual(["migrations", "ok"]);
});

test("a confirmation link opened signed out asks for a sign-in, and confirms nothing", async ({ page, context }) => {
  const email = `e2e.sec.confirm.${Date.now()}@fixture.local`;
  await page.goto("/sign-up?role=cleaner");
  await page.getByLabel("Your name").fill("Sec Testwood");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mobile number").fill("07700 900654");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/account\?welcome=1/);

  const { row } = await import("./support");
  const { body } = row<{ body: string }>("SELECT body FROM email_outbox WHERE to_email = ? AND kind = 'email-verify' ORDER BY created_at DESC LIMIT 1", email);
  const link = body.match(/https?:\/\/\S+?(\/verify-email\?token=\S+)/)?.[1];
  expect(link).toBeTruthy();

  await context.clearCookies();
  await page.goto(link!);
  await expect(page.getByText("Sign in to confirm.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirm my email" })).toHaveCount(0);
  expect(row<{ email_verified_at: string | null }>("SELECT email_verified_at FROM users WHERE email = ?", email).email_verified_at).toBeNull();
});

// From the security audit of 15 November 2026.

test("a dot-segment next address does not send a signed-in visitor to another site", async ({ page }) => {
  await signIn(page, "priya@fixture.local", "fixture-household-2026");
  // "/..//evil.example" resolves to "//evil.example", which a browser reads as another site.
  // Nothing may leave the machine: a request to the other site is answered here, and seen.
  await page.context().route(/evil\.example/, (r) => r.fulfill({ status: 200, body: "off-site" }));
  for (const path of [`/sign-in?next=${encodeURIComponent("/..//evil.example")}`, `/sign-up?next=${encodeURIComponent("/pros/..//evil.example")}`]) {
    const res = await page.request.get(path, { maxRedirects: 0 });
    expect(res.headers()["location"] ?? "", path).not.toContain("evil.example");
    // The streamed forms of a redirect: a meta refresh, and the redirect error Next sends to the client.
    expect(await res.text(), path).not.toMatch(/url=\/\/evil|NEXT_REDIRECT[^"]*evil/);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(new URL(page.url()).hostname, path).not.toContain("evil");
  }
});

test("a webhook body far larger than any Stripe event is refused without being read whole", async ({ request }) => {
  const res = await request.post("/api/stripe/webhook", {
    headers: { "stripe-signature": "t=1,v1=00", "content-type": "application/json" },
    data: Buffer.alloc(8 * 1024 * 1024, 97),
  });
  expect(res.status()).toBe(413);
});

test("an account whose address is unconfirmed gets no mail or waiting-list rows kept for that address", async ({ browser }) => {
  const { row } = await import("./support");
  const email = `e2e.sec.export.${Date.now()}@fixture.local`;
  // Someone on the waiting list, with their full postcode.
  row("INSERT INTO waitlist (id, email, postcode, district, created_at) VALUES (?, ?, 'B1 1AA', 'B1', ?) RETURNING id", `w${Date.now()}`, email, new Date().toISOString());
  // Someone else signs up with that address and asks for everything held about it.
  const other = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `10.251.${Math.floor(Math.random() * 254)}.9` } });
  const p = await other.newPage();
  await p.goto("/sign-up?role=cleaner");
  await p.getByLabel("Your name").fill("Export Testwood");
  await p.getByLabel("Email").fill(email);
  await p.getByLabel("Mobile number").fill("07700 900655");
  await p.getByLabel("Password").fill("fixture-e2e-2026");
  await p.getByRole("button", { name: "Create account" }).click();
  await expect(p).toHaveURL(/\/account\?welcome=1/);
  const data = await (await p.request.get("/api/account/export")).json();
  expect(data.account.email_verified_at).toBeNull();
  expect(data.waitlist).toEqual([]);
  expect(data.emails_sent_to_you).toEqual([]);
  await other.close();
});

test("nobody can sign up as Fixture's own support address", async ({ page }) => {
  const support = supportAddress();
  await page.goto("/sign-up?role=cleaner");
  await page.getByLabel("Your name").fill("Not Support");
  await page.getByLabel("Email").fill(support);
  await page.getByLabel("Mobile number").fill("07700 900656");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("This address cannot be used for an account.")).toBeVisible();
});

/** The support address the server uses, as its pages print it in the footer. */
function supportAddress(): string {
  return process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "hello@fixture.example";
}

test("a pro the admin has paused can decline a waiting request but not accept it", async ({ page }) => {
  // A windows pro no other spec uses, so pausing them for a moment disturbs nothing else in the run.
  const { db, row } = await import("./support");
  const pro = row<{ id: string }>("SELECT id FROM users WHERE email = 'sanjay.patel@fixture.local'");
  const stamp = Date.now().toString(36);
  const householdId = `e2ehh${stamp}`;
  const id = `e2eintro${stamp}`;
  const now = new Date().toISOString();
  db()
    .prepare("INSERT INTO users (id, email, password_hash, role, name, phone, heard_from, created_at, updated_at) VALUES (?, ?, 'google', 'household', 'Pause Testwood', '07700 900657', '', ?, ?)")
    .run(householdId, `e2e.sec.pause.${stamp}@fixture.local`, now, now);
  db().prepare("INSERT INTO household_profiles (user_id, postcode, district, address_line, slots, updated_at) VALUES (?, 'B31 2AA', 'B31', '1 Paused Road', '[]', ?)").run(householdId, now);
  db()
    .prepare(
      "INSERT INTO introductions (id, household_id, cleaner_id, service, day, window, hours, frequency, rate_pence, fee_pence, fee_visit_pence, created_by, created_at, updated_at) VALUES (?, ?, ?, 'windows', 2, 'am', 1.5, 'once', 1600, 400, 0, 'household', ?, ?)",
    )
    .run(id, householdId, pro.id, now, now);
  db().prepare("UPDATE cleaner_profiles SET status = 'paused' WHERE user_id = ?").run(pro.id);
  try {
    await signIn(page, "sanjay.patel@fixture.local", "fixture-seed-2026");
    await page.goto(`/introductions/${id}`);
    await page.getByRole("button", { name: "Accept" }).click();
    await expect(page.getByText("Your profile is not approved right now").first()).toBeVisible();
    expect(row<{ status: string }>("SELECT status FROM introductions WHERE id = ?", id).status).toBe("requested");
    await expect(page.getByText("1 Paused Road")).toHaveCount(0);
  } finally {
    db().prepare("UPDATE cleaner_profiles SET status = 'approved' WHERE user_id = ?").run(pro.id);
    db().prepare("DELETE FROM users WHERE id = ?").run(householdId);
  }
});

// From the security audit of 15 November 2026, run 2. Each uses a seeded pro no other spec signs in as or picks.

/** A household made in the database, signed in by nobody: the other side of an arrangement under test. */
async function householdRow(stamp: string, district: string, addressLine: string): Promise<string> {
  const { db } = await import("./support");
  const id = `e2ehh${stamp}`;
  const now = new Date().toISOString();
  db()
    .prepare("INSERT INTO users (id, email, password_hash, role, name, phone, heard_from, created_at, updated_at) VALUES (?, ?, 'google', 'household', 'Audit Testwood', '07700 900658', '', ?, ?)")
    .run(id, `e2e.sec.${stamp}@fixture.local`, now, now);
  db().prepare("INSERT INTO household_profiles (user_id, postcode, district, address_line, slots, updated_at) VALUES (?, ?, ?, ?, '[]', ?)").run(id, `${district} 2AA`, district, addressLine, now);
  return id;
}

test("an approved pro who changes a document date goes back to the admin, and off the list until it is checked", async ({ page, request }) => {
  const { db, row } = await import("./support");
  const email = "winston.campbell@fixture.local";
  const before = row<{ id: string; status_reason: string; insurance_expires_on: string | null }>(
    "SELECT u.id, cp.status_reason, cp.insurance_expires_on FROM users u JOIN cleaner_profiles cp ON cp.user_id = u.id WHERE u.email = ? AND cp.status = 'approved'",
    email,
  );
  // The profile page streams, so a pro who is not listed gets "Pro not found" with a 200: read the page, not the status.
  const profile = async () => (await request.get(`/pros/${before.id}`)).text();
  try {
    expect(await profile()).toContain("Vetted in person");
    await signIn(page, email, "fixture-seed-2026");
    await page.goto("/account");
    // Moving the expiry later is how an expiring policy used to drop off the admin's "Documents to renew".
    await page.getByLabel("Insurance expiry").fill("2031-01-31");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(/\/home\?profile=review/);
    await expect(page.getByText("Your documents changed, so we look again.")).toBeVisible();
    expect(row<{ status: string }>("SELECT status FROM cleaner_profiles WHERE user_id = ?", before.id).status).toBe("pending");
    const after = await profile();
    expect(after).toContain("Pro not found");
    expect(after).not.toContain("Vetted in person");
  } finally {
    db().prepare("UPDATE cleaner_profiles SET status = 'approved', status_reason = ?, insurance_expires_on = ? WHERE user_id = ?").run(before.status_reason, before.insurance_expires_on, before.id);
  }
});

test("rejecting a pro ends their regular arrangements: the visits to come are cancelled at no cost, and the household is told", async ({ page }) => {
  const { db, row } = await import("./support");
  // A handyman with no arrangement of his own in the seed, so the only one rejecting him ends is the test's.
  const pro = row<{ id: string; status_reason: string }>("SELECT u.id, cp.status_reason FROM users u JOIN cleaner_profiles cp ON cp.user_id = u.id WHERE u.email = 'mihai.popescu@fixture.local' AND cp.status = 'approved'");
  expect(row<{ n: number }>("SELECT COUNT(*) AS n FROM introductions WHERE cleaner_id = ? AND status IN ('requested', 'accepted')", pro.id).n).toBe(0);
  const stamp = Date.now().toString(36);
  const householdId = await householdRow(stamp, "B16", "1 Rejected Road");
  const introId = `e2eintro${stamp}`;
  const visitId = `e2evisit${stamp}`;
  const now = new Date().toISOString();
  // Ten days out: outside the hold window, so no payment round touches it while the test runs.
  const start = new Date(Date.now() + 10 * 24 * 3_600_000);
  db()
    .prepare(
      "INSERT INTO introductions (id, household_id, cleaner_id, service, day, window, hours, frequency, rate_pence, fee_pence, fee_visit_pence, status, created_by, created_at, updated_at, decided_at) VALUES (?, ?, ?, 'handyman', 4, 'am', 2, 'weekly', 1800, 300, 0, 'accepted', 'household', ?, ?, ?)",
    )
    .run(introId, householdId, pro.id, now, now, now);
  db()
    .prepare("INSERT INTO visits (id, introduction_id, cleaner_id, starts_at, ends_at, hours, pro_share_pence, fee_pence, price_pence, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 2, 3600, 600, 4200, 'scheduled', ?, ?)")
    .run(visitId, introId, pro.id, start.toISOString(), new Date(start.getTime() + 4 * 3_600_000).toISOString(), now, now);
  try {
    await signIn(page, "admin@fixture.local", "fixture-admin-2026");
    await page.goto(`/admin/pros/${pro.id}`);
    await expect(page.getByText("Rejecting ends their regular arrangement")).toBeVisible();
    await page.getByRole("button", { name: "Reject" }).click();
    await expect(page).toHaveURL(/decided=rejected&ended=1/);
    await expect(page.getByText("regular arrangement has ended")).toBeVisible();
    expect(row<{ status: string }>("SELECT status FROM introductions WHERE id = ?", introId).status).toBe("ended");
    const visit = row<{ status: string; cancelled_by: string; captured_pence: number }>("SELECT status, cancelled_by, captured_pence FROM visits WHERE id = ?", visitId);
    expect(visit).toMatchObject({ status: "cancelled", cancelled_by: "fixture", captured_pence: 0 });
    expect(row<{ n: number }>("SELECT COUNT(*) AS n FROM email_outbox WHERE kind = 'introduction-ended' AND ref = ?", `${introId}:household`).n).toBe(1);
  } finally {
    db().prepare("UPDATE cleaner_profiles SET status = 'approved', status_reason = ? WHERE user_id = ?").run(pro.status_reason, pro.id);
    db().prepare("DELETE FROM users WHERE id = ?").run(householdId);
  }
});

test("a household that has asked the same pro three times this week cannot ask a fourth time", async ({ page }) => {
  const { db, row } = await import("./support");
  const pro = row<{ id: string }>("SELECT id FROM users WHERE email = 'gareth.bowen@fixture.local'");
  const email = `e2e.sec.asks.${Date.now()}@fixture.local`;
  await page.goto("/sign-up?role=household");
  await page.getByLabel("Your name").fill("Asks Testwood");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mobile number").fill("07700 900659");
  await page.getByLabel("Postcode").fill("B15 2TT");
  await page.getByLabel("Password").fill("fixture-e2e-2026");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/find/);
  const household = row<{ id: string }>("SELECT id FROM users WHERE email = ?", email);
  // Tuesday afternoons, which the pro is free for; and three requests already sent and withdrawn this week.
  db().prepare("UPDATE household_profiles SET slots = ? WHERE user_id = ?").run('[{"day":2,"window":"pm"}]', household.id);
  const now = new Date().toISOString();
  const ask = db().prepare(
    "INSERT INTO introductions (id, household_id, cleaner_id, service, day, window, hours, frequency, rate_pence, fee_pence, fee_visit_pence, status, created_by, created_at, updated_at) VALUES (?, ?, ?, 'gardening', 2, 'pm', 2, 'once', 1800, 300, 0, 'withdrawn', 'household', ?, ?)",
  );
  for (let i = 0; i < 3; i++) ask.run(`e2eask${Date.now().toString(36)}${i}`, household.id, pro.id, now, now);
  try {
    await page.goto(`/pros/${pro.id}?service=gardening`);
    await page.getByRole("button", { name: "Book with obligation to pay" }).click();
    await expect(page.getByText("You have asked Gareth 3 times this week.", { exact: false })).toBeVisible();
    expect(row<{ n: number }>("SELECT COUNT(*) AS n FROM introductions WHERE household_id = ?", household.id).n).toBe(3);
  } finally {
    db().prepare("DELETE FROM users WHERE id = ?").run(household.id);
  }
});
