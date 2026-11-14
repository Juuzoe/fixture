import { expect, test } from "@playwright/test";

/**
 * The page each service has of its own (/services/[service]): the one kind of page about a single service that a
 * search engine may list, since Find a pro and the profiles name people and are kept out.
 */

test("a service's page says what it is, where, what it costs, and leads into Find a pro for that service", async ({ page }) => {
  await page.goto("/services/handyman");
  await expect(page.getByRole("heading", { level: 1, name: "Handyman jobs in Birmingham, Sutton Coldfield and Solihull" })).toBeVisible();
  await expect(page).toHaveTitle("Handyman jobs in Birmingham · Fixture");
  for (const heading of ["What is included", "What it costs", "Who does the work", "Areas we cover"]) {
    await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
  }
  // What the pilot cannot check is said, not left for the visit.
  await expect(page.getByText("Not gas work or notifiable electrical work")).toBeVisible();
  // Every district is on the page in words.
  await expect(page.getByRole("main")).toContainText("Bournville, Stirchley, Cotteridge (B30)");

  // The structured data names the service and Fixture as the one who arranges it, and no address or rating.
  const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(ld).toContain('"@type":"Service"');
  expect(ld).toContain('"@type":"BreadcrumbList"');
  expect(ld).not.toContain("aggregateRating");
  expect(ld).not.toContain('"address"');

  await page.getByRole("link", { name: "See handymen near you" }).click();
  await expect(page).toHaveURL(/\/find\?service=handyman/);
});

test("the footer and the landing page lead to each service's page, and it is in the sitemap", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Gardening" })).toHaveAttribute("href", "/services/gardening");
  await expect(page.getByRole("tabpanel").getByRole("link", { name: "About regular cleaning" })).toHaveAttribute("href", "/services/cleaning");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const id of ["cleaning", "deep-clean", "ironing", "handyman", "assembly", "gardening", "windows"]) {
    expect(sitemap).toContain(`/services/${id}</loc>`);
  }
});
