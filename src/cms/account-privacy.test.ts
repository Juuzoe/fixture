// The admin (Payload) comes with sign-in, password-reset and unlock operations of its own. The site's session replaces
// them (auth.ts), so each must refuse every address alike, before looking it up.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { cleanUp, load } from "../testing/flow-harness.ts";

const { default: built } = await load<typeof import("../payload.config")>("payload.config.ts");
const { getPayload } = await import("payload");
const config = await built;
// Outside production Payload writes payload-types.ts again as it starts; a test must not touch the source.
const payload = await getPayload({ config: { ...config, typescript: { ...config.typescript, autoGenerate: false } } });
await payload.create({ collection: "admins", data: { email: "admin.registered@fixture.local", name: "Ada Testwood", fixtureUserId: "test-admin" }, overrideAccess: true });

after(async () => {
  await payload.destroy();
  cleanUp();
});

async function refusal(go: (email: string) => Promise<unknown>, email: string) {
  try {
    await go(email);
  } catch (e) {
    const { status, message } = e as { status?: number; message: string };
    return { status, message };
  }
  return "not refused";
}

const operations: Record<string, (email: string) => Promise<unknown>> = {
  login: (email) => payload.login({ collection: "admins", data: { email, password: "not-the-password" } as never }),
  "forgot password": (email) => payload.forgotPassword({ collection: "admins", data: { email } as never, disableEmail: true }),
  unlock: (email) => payload.unlock({ collection: "admins", data: { email } as never, overrideAccess: false }),
};

for (const [name, go] of Object.entries(operations)) {
  test(`the admin's own ${name} refuses a registered and an unknown address alike`, async () => {
    const known = await refusal(go, "admin.registered@fixture.local");
    assert.notEqual(known, "not refused");
    assert.deepEqual(known, await refusal(go, "nobody@fixture.local"));
  });
}
