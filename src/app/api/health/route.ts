import { connection } from "next/server";
import { one } from "@/server/db/connection";

/** What the release script polls. 200 only when the database answers. */
export async function GET() {
  await connection();
  try {
    const row = one<{ n: number }>("SELECT COUNT(*) AS n FROM schema_migrations");
    return Response.json({ ok: true, migrations: Number(row?.n ?? 0) }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return Response.json({ ok: false, error: (e as Error).message }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
