import type { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Applies every numbered .sql file in ./migrations that has not been applied, in order, each in its own transaction. */
export function migrate(conn: DatabaseSync): void {
  conn.exec(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)",
  );
  const applied = new Set(
    (conn.prepare("SELECT name FROM schema_migrations").all() as Array<{ name: string }>).map((r) => r.name),
  );
  const dir = join(migrationsDir(), "migrations");
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = readFileSync(join(dir, file), "utf8");
    conn.exec("BEGIN");
    try {
      conn.exec(sql);
      conn.prepare("INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)").run(file, new Date().toISOString());
      conn.exec("COMMIT");
    } catch (e) {
      conn.exec("ROLLBACK");
      throw new Error(`Migration ${file} failed: ${(e as Error).message}`);
    }
  }
}

function migrationsDir(): string {
  // Resolved from the project root so it works under Next (cwd = project) and under node scripts.
  return join(process.cwd(), "src", "server", "db");
}
