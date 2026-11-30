// Runs the real server actions and routes under node:test: a database of its own in the temp folder, Next's request
// stubbed, no network and no email key. Import this first, then load what is under test with `load`.
// Needs Node 22.15 or later (module.registerHooks).
import { generateKeyPairSync } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const SRC = resolve(import.meta.dirname, "..");
const STUBS = new URL("./next-stubs.ts", import.meta.url).href;
const STUBBED = new Set(["next/headers", "next/navigation", "next/server", "next/cache", "react"]);

const dir = mkdtempSync(join(tmpdir(), "fixture-flows-"));
Object.assign(process.env, {
  NODE_ENV: "test",
  DATABASE_PATH: join(dir, "app.db"),
  RATE_LIMIT_DB_PATH: join(dir, "rate-limits.db"),
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPPORT_EMAIL: "support@fixture.local",
  TRUSTED_PROXY_HOPS: "1",
  RESEND_API_KEY: "",
  STRIPE_SECRET_KEY: "",
  DATABASE_TEMPLATE: "",
  GOOGLE_CLIENT_ID: "test-client",
  GOOGLE_CLIENT_SECRET: "test-secret",
  APPLE_CLIENT_ID: "test-client",
  APPLE_TEAM_ID: "TESTTEAM",
  APPLE_KEY_ID: "TESTKEY",
  APPLE_PRIVATE_KEY: generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
});
// With no key the app prints each email; here that is noise.
console.log = () => {};
// Nothing leaves the machine: a test that needs a provider's answer gives it here.
globalThis.fetch = async () => {
  throw new Error("No network in tests");
};

/** The file an import without an extension means, as the bundler would find it. */
function onDisk(path: string): string | null {
  return [path, `${path}.ts`, `${path}.tsx`, join(path, "index.ts")].find((p) => /\.tsx?$/.test(p) && existsSync(p)) ?? null;
}

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: "data:text/javascript,", format: "module", shortCircuit: true };
    const fromApp = context.parentURL !== STUBS && context.parentURL?.startsWith("file:") &&fileURLToPath(context.parentURL).startsWith(SRC);
    if (fromApp) {
      if (STUBBED.has(specifier)) return { url: STUBS, format: "module", shortCircuit: true };
      const path = specifier.startsWith("@/") ? join(SRC, specifier.slice(2)) : specifier.startsWith(".") ? resolve(fileURLToPath(context.parentURL!), "..", specifier) : null;
      const file = path && onDisk(path);
      if (file) return { url: pathToFileURL(file).href, format: "module", shortCircuit: true };
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.startsWith("file:") && /\.tsx?$/.test(url) && fileURLToPath(url).startsWith(SRC)) {
      const compilerOptions = { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 };
      return { format: "module", shortCircuit: true, source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), { compilerOptions }).outputText };
    }
    return next(url, context);
  },
});

const { current, Redirected, NextRequest } = await import(STUBS) as typeof import("./next-stubs");
const database = await load<typeof import("../server/db/connection")>("server/db/connection.ts");
const counts = await load<typeof import("../server/rate-limit-core")>("server/rate-limit-core.ts");

export function load<T>(path: string): Promise<T> {
  return import(pathToFileURL(join(SRC, path)).href) as Promise<T>;
}

export const { one, all, run } = database;

/** Throws the test database away. */
export function cleanUp(): void {
  database.db().close();
  counts.closeHits();
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    // Windows keeps a file that Payload's database driver still has open; the temp folder is cleared in its own time.
  }
}

/** What the visitor's browser gets, and how long it waited. `later` runs what the server does once it has answered. */
export type Answer = { status: number; redirect: string | null; state: unknown; signedIn: boolean; ms: number; later: () => Promise<void> };

function begin(ip: string, jar: Map<string, string>): void {
  current.headers = new Headers({ "x-forwarded-for": ip });
  current.jar = jar;
  current.after = [];
}

async function settle(): Promise<void> {
  const tasks = current.after;
  current.after = [];
  for (const t of tasks) await t();
}

let nextIp = 0;
/** An address nothing has come from yet, so one test's attempts never count against another's. */
export function freshIp(): string {
  nextIp++;
  return `10.${(nextIp >> 16) & 255}.${(nextIp >> 8) & 255}.${nextIp & 255}`;
}

/**
 * Submits a form to a server action. Next answers an action that returns with 200 and the state, and one that redirects
 * with 303 and the address; those are the two outcomes here.
 */
export async function submit(action: (prev: never, form: FormData) => Promise<unknown>, fields: Record<string, string>, opts: { ip?: string; jar?: Map<string, string> } = {}): Promise<Answer> {
  const jar = opts.jar ?? new Map<string, string>();
  begin(opts.ip ?? freshIp(), jar);
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  const started = performance.now();
  let state: unknown = null;
  let to: string | null = null;
  try {
    state = await action({} as never, form);
  } catch (e) {
    if (!(e instanceof Redirected)) throw e;
    to = e.to;
  }
  return { status: to ? 303 : 200, redirect: to, state, signedIn: jar.has("fixture_session"), ms: performance.now() - started, later: settle };
}

/** Asks a route handler, with the cookies a browser would send. */
export async function ask(handler: (req: never) => Promise<Response>, url: string, opts: { ip?: string; cookie?: string; form?: Record<string, string> } = {}): Promise<Answer> {
  const ip = opts.ip ?? freshIp();
  const jar = new Map<string, string>();
  begin(ip, jar);
  const headers: Record<string, string> = { "x-forwarded-for": ip };
  if (opts.cookie) headers.cookie = opts.cookie;
  const req = new NextRequest(new URL(url, "http://localhost:3000"), { method: opts.form ? "POST" : "GET", headers, body: opts.form ? new URLSearchParams(opts.form).toString() : undefined });
  const started = performance.now();
  const res = await handler(req as never);
  return { status: res.status, redirect: res.headers.get("location"), state: await res.text(), signedIn: jar.has("fixture_session"), ms: performance.now() - started, later: settle };
}

/** The answer as the visitor sees it, with the address they typed taken out so two addresses can be compared. */
export function seen(answer: Answer, email: string): unknown {
  const { status, redirect, state, signedIn } = answer;
  return JSON.parse(JSON.stringify({ status, redirect, state, signedIn }).replaceAll(email, "<email>"));
}

export const median = (ms: number[]): number => ms.toSorted((a, b) => a - b)[Math.floor(ms.length / 2)]!;
