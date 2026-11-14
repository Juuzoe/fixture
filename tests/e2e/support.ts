import { DatabaseSync } from "node:sqlite";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type Page } from "@playwright/test";

/** The same SQLite file the dev server uses: DATABASE_PATH, else the env files Next reads, else its default. */
function databasePath(): string {
  if (process.env.DATABASE_PATH) return resolve(process.env.DATABASE_PATH);
  for (const file of [".env.development.local", ".env.local", ".env.development", ".env"]) {
    if (!existsSync(file)) continue;
    const m = readFileSync(file, "utf8").match(/^DATABASE_PATH=(.+)$/m);
    if (m?.[1]?.trim()) return resolve(m[1].trim());
  }
  return resolve("./data/app.db");
}

let conn: DatabaseSync | null = null;

/** The tests read results from the database and move visits in time; they never write anything else. */
export function db(): DatabaseSync {
  if (!conn) {
    conn = new DatabaseSync(databasePath());
    conn.exec("PRAGMA busy_timeout = 5000");
  }
  return conn;
}

export function row<T>(sql: string, ...params: Array<string | number>): T {
  const r = db().prepare(sql).get(...params) as T | undefined;
  if (!r) throw new Error(`No row for: ${sql} ${params.join(", ")}`);
  return r;
}

export function rows<T>(sql: string, ...params: Array<string | number>): T[] {
  return db().prepare(sql).all(...params) as T[];
}

const HOUR = 3_600_000;

/**
 * Puts a visit's window at a time relative to now, so the payment round has something due: a hold inside the six-day
 * window, a capture after the window closed, a cancellation under 24 hours before. The four-hour window keeps its length.
 */
export function moveVisit(visitId: string, startsInHours: number): void {
  const start = new Date(Date.now() + startsInHours * HOUR);
  db().prepare("UPDATE visits SET starts_at = ?, ends_at = ? WHERE id = ?").run(start.toISOString(), new Date(start.getTime() + 4 * HOUR).toISOString(), visitId);
}

/** £45.69, as the app prints money. */
export function gbp(pence: number): string {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: 2 }).format(pence / 100);
}

/**
 * The admin's button for the payment round, pressed twice. The server runs one round at a time and hands a second
 * caller the round already in flight, which may have read its lists before this test moved its visit. The round the
 * second press gets cannot have started before the first press returned, so it has seen the move: needed now that
 * more than one spec file runs rounds, on two workers.
 */
export async function runPaymentRound(admin: Page): Promise<void> {
  for (let press = 0; press < 2; press++) {
    await admin.goto("/admin/board");
    await admin.getByRole("button", { name: "Run the payment round now" }).click();
    await expect(admin).toHaveURL(/round=1/);
    await expect(admin.getByText("Payment round done.")).toBeVisible();
  }
}

export async function signIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/sign-in/);
}
