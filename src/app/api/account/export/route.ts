import { exportAccount } from "@/features/account/export";
import { currentUser } from "@/server/auth/session";
import { allow } from "@/server/rate-limit";

/** The signed-in account's own data, as a file. A link, not a form: nothing changes, so a GET is the honest verb. */
export async function GET() {
  const user = await currentUser();
  if (!user) return new Response("Sign in first.", { status: 401 });
  if (!allow("export", user.id, 10, 60 * 60 * 1000)) return new Response("Too many downloads in an hour. Try again later.", { status: 429 });
  const data = exportAccount(user.id);
  if (!data) return new Response("No such account.", { status: 404 });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="fixture-your-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
