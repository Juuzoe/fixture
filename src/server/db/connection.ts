// No "server-only" here on purpose: scripts/seed.ts imports this module directly under Node.
import { DatabaseSync } from "node:sqlite";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { migrate } from "./migrate.ts";

type Row = Record<string, unknown>;

/** One connection per process, kept on globalThis so dev-server reloads reuse it. */
const g = globalThis as unknown as { __fixtureDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (g.__fixtureDb) return g.__fixtureDb;
  const path = resolve(/* turbopackIgnore: true */ process.env.DATABASE_PATH ?? "./data/app.db");
  mkdirSync(dirname(path), { recursive: true });
  // A host with no lasting disk (the Vercel demo, deploy/README.md) starts each server from the database seeded at build.
  // The build itself seeds the template in place, so a template that is this file is left alone.
  const template = process.env.DATABASE_TEMPLATE ? resolve(/* turbopackIgnore: true */ process.env.DATABASE_TEMPLATE) : null;
  if (template && template !== path && !existsSync(path)) copyFileSync(template, path);
  // The portfolio demo only ever reads its seeded copy: SQLite itself refuses any write, so nothing a visitor types
  // can be stored. The seeded template is already migrated at build.
  const readOnly = Boolean(template && template !== path);
  const conn = new DatabaseSync(path, { readOnly });
  if (!readOnly) conn.exec("PRAGMA journal_mode = WAL");
  conn.exec("PRAGMA foreign_keys = ON");
  conn.exec("PRAGMA busy_timeout = 5000");
  if (!readOnly) migrate(conn);
  g.__fixtureDb = conn;
  return conn;
}

type Param = string | number | null;

export function one<T extends Row>(sql: string, ...params: Param[]): T | undefined {
  return db().prepare(sql).get(...params) as T | undefined;
}

export function all<T extends Row>(sql: string, ...params: Param[]): T[] {
  return db().prepare(sql).all(...params) as T[];
}

export function run(sql: string, ...params: Param[]): { changes: number | bigint } {
  const r = db().prepare(sql).run(...params);
  return { changes: r.changes };
}

/** Runs fn inside one transaction; rolls back on throw. */
export function transaction<T>(fn: () => T): T {
  const conn = db();
  conn.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    conn.exec("COMMIT");
    return out;
  } catch (e) {
    conn.exec("ROLLBACK");
    throw e;
  }
}
