// Addresses an operator might once have listed in ADMIN_EMAILS, fresh each run. The config sets E2E_RUN in the
// runner, so the server it starts and every worker agree on them.
process.env.E2E_RUN ??= Date.now().toString(36);

export const ADMIN_ADDRESSES = {
  household: `e2e.admin.household.${process.env.E2E_RUN}@fixture.local`,
  pro: `e2e.admin.pro.${process.env.E2E_RUN}@fixture.local`,
};
