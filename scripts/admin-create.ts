// Makes an admin, or turns an existing account into one, with a password typed here.
// Public sign-up never makes an admin: nothing there proves the person typing an address owns it. This can,
// because only someone with a shell on the server can run it.
// Run: npm run admin:create -- <email> [--name "Your name"]
// Reads DATABASE_PATH like the app. Every run replaces the account's password and signs it out everywhere,
// so whoever signed up with the address first cannot keep using it.
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { z } from "zod";
import { db, one, run, transaction } from "../src/server/db/connection.ts";
import { hashPassword } from "../src/server/auth/password.ts";
import { newId, nowIso } from "../src/lib/ids.ts";

const MIN_PASSWORD = 12;
const USAGE = 'Usage: npm run admin:create -- <email> [--name "Your name"]';

const { positionals, values } = parseArgs({ allowPositionals: true, options: { name: { type: "string" } } });
const parsedEmail = z.string().trim().toLowerCase().email().safeParse(positionals[0] ?? "");
if (positionals.length !== 1 || !parsedEmail.success) {
  console.error(USAGE);
  process.exit(1);
}
const email = parsedEmail.data;
const name = values.name?.trim() || undefined;

// Piped input (a script, or a terminal that is not a TTY) is read a line at a time; nothing can be hidden there.
const piped = process.stdin.isTTY ? null : createInterface({ input: process.stdin });
const lines = piped?.[Symbol.asyncIterator]();

/** One line from the operator. In a terminal, `hidden` keeps the typing off the screen. */
async function ask(prompt: string, hidden = false): Promise<string> {
  process.stdout.write(prompt);
  if (lines) {
    const next = await lines.next();
    process.stdout.write("\n");
    return next.done ? "" : next.value;
  }
  const stdin = process.stdin;
  return new Promise((resolve, reject) => {
    let value = "";
    const finish = (then: () => void) => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      process.stdout.write("\n");
      then();
    };
    const onData = (chunk: Buffer) => {
      for (const ch of chunk.toString("utf8")) {
        if (ch === "\r" || ch === "\n") return finish(() => resolve(value));
        if (ch === "\u0003" || ch === "\u0004") return finish(() => reject(new Error("Cancelled. Nothing changed.")));
        if (ch === "\u007f" || ch === "\b") {
          if (value && !hidden) process.stdout.write("\b \b");
          value = value.slice(0, -1);
        } else {
          value += ch;
          if (!hidden) process.stdout.write(ch);
        }
      }
    };
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

function stop(message: string): never {
  console.error(message);
  piped?.close();
  process.exit(1);
}

async function main() {
  db();
  const existing = one<{ id: string; role: string; name: string }>("SELECT id, role, name FROM users WHERE email = ?", email);

  if (existing && existing.role !== "admin") {
    // Its household or pro profile stays where it is; the role is what every page and action checks.
    console.log(`${email} is a ${existing.role === "cleaner" ? "pro" : existing.role} account, "${existing.name}".`);
    const answer = await ask("Make it an admin, replace its password and sign it out everywhere? Type yes: ");
    if (answer.trim().toLowerCase() !== "yes") stop("Nothing changed.");
  }

  const password = await ask(`New password for ${email} (${MIN_PASSWORD} characters or more): `, true);
  if (password.length < MIN_PASSWORD) stop(`It needs ${MIN_PASSWORD} characters or more. Nothing changed.`);
  if ((await ask("Same again: ", true)) !== password) stop("The two passwords differ. Nothing changed.");
  const hash = await hashPassword(password);
  const now = nowIso();

  if (!existing) {
    run(
      "INSERT INTO users (id, email, password_hash, role, name, phone, created_at, updated_at) VALUES (?, ?, ?, 'admin', ?, '', ?, ?)",
      newId(),
      email,
      hash,
      name ?? "Fixture",
      now,
      now,
    );
    console.log(`Made ${email} an admin. Sign in at /sign-in.`);
  } else {
    transaction(() => {
      run("UPDATE users SET role = 'admin', password_hash = ?, name = COALESCE(?, name), updated_at = ? WHERE id = ?", hash, name ?? null, now, existing.id);
      run("DELETE FROM sessions WHERE user_id = ?", existing.id);
    });
    console.log(existing.role === "admin" ? `Replaced the password for ${email} and signed it out everywhere.` : `${email} is now an admin, with the new password, signed out everywhere.`);
  }
  piped?.close();
}

main().catch((e) => {
  stop(e instanceof Error ? e.message : String(e));
});
