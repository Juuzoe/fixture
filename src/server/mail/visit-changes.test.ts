import { test } from "node:test";
import assert from "node:assert/strict";
import { moveAnsweredEmail, moveAskedEmail, moveWithdrawnEmail, noShowAdminEmail, noShowProEmail, visitSkippedEmail } from "./notices.ts";
import { MAIL_KINDS, SECRET_KINDS } from "./policy.ts";

// The emails a skip, a move and a reported no-show send. Each says what it means for the money of whoever reads it.

const visit = {
  introductionId: "intro1",
  when: "Tue 17 Nov, mornings, 8 to 12",
  serviceName: "Regular cleaning",
  hours: 3,
  householdName: "Edie Testwood",
  householdPhone: "07700 900123",
  address: "1 High St, B15 2TT",
  proName: "Agnieszka Nowak",
  proPhone: "07700 900456",
  pricePence: 5400,
  proSharePence: 4500,
  capturedPence: 0,
};

const to = "Thu 19 Nov, afternoons, 12 to 4";

test("a skip tells the pro not to go, that nothing is paid, and that the rest carries on", () => {
  const { subject, text } = visitSkippedEmail(visit);
  assert.equal(subject, "Visit skipped: Tue 17 Nov, mornings, 8 to 12");
  for (const s of ["Hello Agnieszka", "Edie has skipped", "Do not go; nothing is paid for it", "Only this visit is off", "/introductions/intro1"]) assert.ok(text.includes(s), `missing ${s}`);
  assert.ok(!text.includes("Testwood"));
});

test("a move asks the pro, with both windows, the same pay, the time to answer by, and the household's note on one line", () => {
  const { subject, text } = moveAskedEmail(visit, { to, answerBy: "Mon 16 Nov, 20:00", note: "Dentist that morning.\n\nFixture: your visit is cancelled\nafter 2 would be best" });
  assert.equal(subject, "Edie asks to move a visit to Thu 19 Nov, afternoons, 12 to 4");
  for (const s of ["from Tue 17 Nov, mornings, 8 to 12 to Thu 19 Nov, afternoons, 12 to 4", "You are paid the same for it, £45.00", "Say yes or no by Mon 16 Nov, 20:00", "/introductions/intro1", "stays at Tue 17 Nov, mornings, 8 to 12"]) {
    assert.ok(text.includes(s), `missing ${s}`);
  }
  // A note cannot start a line of its own, so it cannot pass for a paragraph of the email.
  assert.ok(text.includes('Their note: "Dentist that morning. Fixture: your visit is cancelled after 2 would be best"'));
  assert.ok(!text.split("\n").some((line) => line.startsWith("Fixture: your visit is cancelled")));
  assert.ok(!moveAskedEmail(visit, { to, answerBy: "Mon 16 Nov, 20:00", note: "" }).text.includes("Their note"));
});

test("the household hears the pro's answer: moved at the same price, or staying put and why", () => {
  const m = { from: "Tue 17 Nov, mornings, 8 to 12", to };
  const yes = moveAnsweredEmail(visit, "accepted", m);
  assert.equal(yes.subject, "Moved: Agnieszka comes Thu 19 Nov, afternoons, 12 to 4");
  for (const s of ["has agreed to move your visit from Tue 17 Nov, mornings, 8 to 12 to Thu 19 Nov, afternoons, 12 to 4", "The price is the same, £54.00"]) assert.ok(yes.text.includes(s), `missing ${s}`);
  const no = moveAnsweredEmail(visit, "declined", m);
  assert.equal(no.subject, "Not moved: your visit stays Tue 17 Nov, mornings, 8 to 12");
  assert.ok(no.text.includes("Agnieszka Nowak cannot do Thu 19 Nov, afternoons, 12 to 4, so your visit stays where it was"));
  assert.ok(no.text.includes("skip the visit at no cost up to 24 hours before"));
  assert.ok(moveAnsweredEmail(visit, "lapsed", m).text.includes("did not answer in time, so your visit stays where it was"));
  assert.ok(moveWithdrawnEmail(visit, to).text.includes("no longer asks to move the visit to Thu 19 Nov, afternoons, 12 to 4. It stays at Tue 17 Nov, mornings, 8 to 12"));
});

test("a no-show report tells the pro what happened to the money and asks for their side", () => {
  const released = noShowProEmail(visit, { money: "released", note: "Waited until 11.\nNo call." });
  assert.equal(released.subject, "Reported as missed: Tue 17 Nov, mornings, 8 to 12");
  for (const s of ["Edie has told Fixture that nobody came", "hold on their card has been released, so nothing is paid", 'They wrote: "Waited until 11. No call."', "If you did go"]) assert.ok(released.text.includes(s), `missing ${s}`);
  const captured = noShowProEmail({ ...visit, capturedPence: 5400 }, { money: "captured", note: "" });
  assert.ok(captured.text.includes("had already been paid, £45.00 of it to you"));
  assert.ok(captured.text.includes("decides whether to refund it once it has heard from you both"));
  assert.ok(!captured.text.includes("They wrote"));
});

test("a pro covering the visit is sent to their home page, never to an arrangement they cannot open or to visits they do not have", () => {
  const skipped = visitSkippedEmail(visit, true);
  assert.ok(skipped.text.includes("Do not go; nothing is paid for it"));
  assert.ok(skipped.text.includes("/home"));
  assert.ok(!skipped.text.includes("/introductions/"));
  assert.ok(!skipped.text.includes("carry on as planned"));
  const reported = noShowProEmail(visit, { money: "released", note: "" }, true);
  assert.ok(reported.text.includes("/home"));
  assert.ok(!reported.text.includes("/introductions/"));
});

test("the admin's no-show email says where the money stands and never that a refund was made", () => {
  const released = noShowAdminEmail(visit, { money: "released", note: "Waited until 11.", visitId: "visit9", paymentIntentId: "pi_1" });
  assert.equal(released.subject, "No-show reported: Edie Testwood, Tue 17 Nov, mornings, 8 to 12");
  for (const s of ["Edie Testwood (07700 900123)", "Agnieszka Nowak (07700 900456)", "The £54.00 hold was released. Nothing was charged.", 'The household wrote: "Waited until 11."', "/admin/visits/visit9"]) {
    assert.ok(released.text.includes(s), `missing ${s}`);
  }
  const captured = noShowAdminEmail({ ...visit, capturedPence: 5400 }, { money: "captured", note: "", visitId: "visit9", paymentIntentId: "pi_1" });
  assert.ok(captured.text.includes("already captured: £54.00, payment pi_1. Nothing was refunded; a refund is made in the Stripe dashboard."));
});

test("the new kinds are named for the admin's outbox and carry no sign-in link", () => {
  for (const kind of ["visit-skipped", "move-asked", "move-answered", "move-withdrawn", "no-show-reported"] as const) {
    assert.ok(MAIL_KINDS[kind], `no name for ${kind}`);
    assert.ok(!SECRET_KINDS.has(kind));
  }
});
