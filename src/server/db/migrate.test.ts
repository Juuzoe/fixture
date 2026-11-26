import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { migrate } from "./migrate.ts";

const dir = join(process.cwd(), "src", "server", "db", "migrations");
const files = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

function tables(db: DatabaseSync): string[] {
  return (db.prepare("SELECT name FROM sqlite_master WHERE type IN ('table', 'index') ORDER BY name").all() as Array<{ name: string }>).map((r) => r.name);
}

test("migration numbers are four digits, unique and with no gaps", () => {
  const nums = files.map((f) => f.slice(0, 4));
  assert.ok(nums.every((n) => /^\d{4}$/.test(n)), nums.join(","));
  assert.deepEqual(nums, nums.map((_, i) => String(i + 1).padStart(4, "0")));
});

test("every migration applies in order to a fresh database", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  migrate(db);
  const applied = (db.prepare("SELECT name FROM schema_migrations ORDER BY name").all() as Array<{ name: string }>).map((r) => r.name);
  assert.deepEqual(applied, files);
  assert.ok(tables(db).includes("pro_tax_details"));
  assert.ok(tables(db).includes("right_to_work_checks"));
});

test("a database that already has every migration but the last takes only the last, and ends with the same schema", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("CREATE TABLE schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)");
  for (const f of files.slice(0, -1)) {
    db.exec(readFileSync(join(dir, f), "utf8"));
    db.prepare("INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)").run(f, "2026-01-01T00:00:00Z");
  }
  migrate(db);
  const fresh = new DatabaseSync(":memory:");
  migrate(fresh);
  assert.deepEqual(tables(db), tables(fresh));
  // Running again changes nothing.
  migrate(db);
  assert.equal((db.prepare("SELECT COUNT(*) AS n FROM schema_migrations").get() as { n: number }).n, files.length);
});
