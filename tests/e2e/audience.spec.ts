import { expect, test } from "@playwright/test";
import { rows } from "./support";

// This file asks the cookie question for real: its browsers start without the answer the rest of the suite carries.
test.use({ storageState: { cookies: [], origins: [] } });

test("nothing is recorded before a yes, and a yes records the visit with its district, never the postcode", async ({ page, context }) => {
  await page.goto("/");
  const banner = page.getByRole("region", { name: "Cookie choice" });
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: "Essential only" }).click();
  await expect(banner).toBeHidden();
  expect((await context.cookies()).find((c) => c.name === "fixture_vid")).toBeUndefined();

  // Changed later, from the footer: now a yes.
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: "Allow analytics" }).click();
  const vid = (await context.cookies()).find((c) => c.name === "fixture_vid")?.value;
  expect(vid).toMatch(/^[a-z0-9]{16,32}$/);

  await page.goto("/find?service=cleaning&postcode=B15%202TT&utm_source=leaflet&utm_medium=print");
  await expect(page.getByRole("button", { name: "See who is free" })).toBeVisible();
  await expect
    .poll(() => rows<{ path: string; district: string; source: string }>("SELECT path, district, source FROM events WHERE visitor_id = ? AND path = '/find'", vid!).length)
    .toBeGreaterThan(0);
  const [find] = rows<{ path: string; district: string; service: string; source: string; medium: string }>(
    "SELECT path, district, service, source, medium FROM events WHERE visitor_id = ? AND path = '/find' ORDER BY id LIMIT 1",
    vid!,
  );
  expect(find).toMatchObject({ path: "/find", district: "B15", service: "cleaning", source: "leaflet", medium: "print" });
  // The full postcode is nowhere in the table.
  expect(rows("SELECT id FROM events WHERE path LIKE '%2TT%' OR district LIKE '%2TT%'")).toHaveLength(0);
});
