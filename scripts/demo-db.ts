// The last step of the Vercel demo build (vercel.json, deploy/README.md): folds the seeded database's write-ahead log
// back into the file, so the one file each server copies when it starts is the whole database.
// Run: DATABASE_PATH=data/demo.db node --experimental-strip-types scripts/demo-db.ts
import { DatabaseSync } from "node:sqlite";
import { resolve } from "node:path";

const conn = new DatabaseSync(resolve(process.env.DATABASE_PATH ?? "./data/app.db"));
conn.exec("PRAGMA journal_mode = DELETE");
conn.close();
