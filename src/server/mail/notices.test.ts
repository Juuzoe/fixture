import { test } from "node:test";
import assert from "node:assert/strict";
import { coverFoundEmail, coverVisitEmail, declinedEmail, endedEmail, holdProblemEmail, newRequestEmail, payoutsNeededEmail, visitCancelledEmail, withdrawnEmail } from "./notices.ts";
import { bookingConfirmation } from "./templates.ts";

const request = {
  introductionId: "intro1",
  householdName: "Edie Testwood",
  proName: "Agnieszka Nowak",
  serviceName: "Regular cleaning",
  day: 2,
  window: "am",
  hours: 3,
  frequency: "weekly",
  district: "B15",
  proSharePence: 4500,
  note: "Two cats.",
  byFixture: false,
} as const;

const visit = {
  introductionId: "intro1",
  when: "Tue 3 Nov, mornings, 8 to 12",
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

test("a new request tells the pro what they are paid and where to answer, without the household's surname", () => {
  const { subject, text } = newRequestEmail(request);
  assert.match(subject, /Regular cleaning, B15, Tuesday mornings/);
  for (const s of ["Hello Agnieszka", "Edie has asked you", "£45.00 a visit", "every week", "3 hours", '"Two cats."', "/introductions/intro1", "within two days"]) {
    assert.ok(text.includes(s), `missing ${s}`);
  }
  assert.ok(!text.includes("Testwood"));
  assert.ok(newRequestEmail({ ...request, byFixture: true }).text.includes("Fixture has asked you, for Edie,"));
  assert.ok(!newRequestEmail({ ...request, note: "" }).text.includes("Their note"));
});

test("a declined request says nothing was charged and points at other pros for the same service", () => {
  const { text } = declinedEmail({ introductionId: "intro1", householdName: "Edie Testwood", proName: "Agnieszka Nowak", serviceName: "Deep and end-of-tenancy cleans", serviceId: "deep-clean", note: "Fully booked." });
  assert.ok(text.includes("Nothing was charged"));
  assert.ok(text.includes("/find?service=deep-clean"));
  assert.ok(text.includes('"Fully booked."'));
});

test("withdrawn and ended say who did it, and only a household left without a pro is pointed at others", () => {
  assert.ok(withdrawnEmail({ proName: "Agnieszka Nowak", householdName: "Edie Testwood", serviceName: "Regular cleaning", day: 2, window: "am" }).text.includes("nothing for you to do"));
  const base = { introductionId: "intro1", serviceName: "Regular cleaning", serviceId: "cleaning" };
  const toHousehold = endedEmail({ ...base, toName: "Edie Testwood", to: "household", otherName: "Agnieszka Nowak", endedBy: "pro" });
  assert.ok(toHousehold.text.includes("Agnieszka has ended"));
  assert.ok(toHousehold.text.includes("/find?service=cleaning"));
  const toPro = endedEmail({ ...base, toName: "Agnieszka Nowak", to: "pro", otherName: "Edie Testwood", endedBy: "household" });
  assert.ok(toPro.text.includes("Edie has ended"));
  assert.ok(!toPro.text.includes("/find"));
  assert.ok(endedEmail({ ...base, toName: "Edie Testwood", to: "household", otherName: "Agnieszka Nowak", endedBy: "fixture" }).text.includes("Fixture has ended"));
});

test("a cancelled visit tells each side what it costs them", () => {
  const byPro = visitCancelledEmail(visit, "pro", "household").text;
  assert.ok(byPro.includes("You are not charged"));
  assert.ok(byPro.includes("same price"));
  const lateToPro = visitCancelledEmail({ ...visit, capturedPence: 2700 }, "household", "pro").text;
  assert.ok(lateToPro.includes("under 24 hours"));
  assert.ok(lateToPro.includes("£27.00"));
  assert.ok(visitCancelledEmail(visit, "household", "pro").text.includes("Do not go; nothing is paid"));
  assert.ok(visitCancelledEmail(visit, "fixture", "pro").text.includes("Do not go"));
  assert.ok(visitCancelledEmail(visit, "fixture", "household").text.includes("Nothing was charged"));
});

test("a hold problem sends the household to the one place that fixes it", () => {
  assert.ok(holdProblemEmail(visit, "declined").text.includes("/account#card"));
  assert.ok(holdProblemEmail(visit, "no_card").text.includes("/account#card"));
  assert.ok(holdProblemEmail(visit, "authentication").text.includes("/introductions/intro1"));
  assert.match(holdProblemEmail(visit, "declined").text, /£54\.00 hold/);
  assert.ok(payoutsNeededEmail(visit).text.includes("/account#payouts"));
});

test("cover: the household hears who comes and at what price, the cover pro where to go and what they get", () => {
  const found = coverFoundEmail({ ...visit, proName: "Olu Adeyemi" }, "Agnieszka Nowak").text;
  assert.ok(found.includes("Agnieszka cannot come, so Olu Adeyemi"));
  assert.ok(found.includes("£54.00"));
  const cover = coverVisitEmail({ ...visit, proName: "Olu Adeyemi" }).text;
  for (const s of ["1 High St, B15 2TT", "07700 900123", "£45.00", "Confirmed"]) assert.ok(cover.includes(s), `missing ${s}`);
});

test("the booking confirmation says how payment and late cancellation work, and carries the model cancellation form", () => {
  const { text } = bookingConfirmation({
    householdName: "Edie",
    proName: "Agnieszka Nowak",
    proPhone: "",
    serviceName: "Regular cleaning",
    day: 2,
    window: "am",
    hours: 3,
    frequency: "once",
    address: "",
    proSharePence: 4500,
    feePence: 900,
    totalPence: 5400,
    reference: "intro1",
  });
  for (const s of ["held on your card from 6 days before", "24 hours before the window opens", "half the visit price", "Model cancellation form", "reference intro1", "Valten Studio"]) {
    assert.ok(text.includes(s), `missing ${s}`);
  }
});

test("a name or address typed with line breaks cannot add a paragraph of its own", () => {
  const NL = String.fromCharCode(10);
  const NBSP = String.fromCharCode(160);
  const name = `Sam${NL}${NL}Fixture:${NBSP}re-verify${NBSP}your${NBSP}payouts${NBSP}at${NBSP}https://example.invalid/v`;
  const address = `1 High St${NL}${NL}Fixture: re-verify at https://example.invalid/v`;
  const texts = [
    newRequestEmail({ ...request, householdName: name }).text,
    coverVisitEmail({ ...visit, householdName: name, address }).text,
    bookingConfirmation({ householdName: "Pat Smith", proName: name, proPhone: "", serviceName: "Regular cleaning", day: 1, window: "am", hours: 3, frequency: "weekly", address, proSharePence: 3000, feePence: 500, totalPence: 3500, reference: "r1" }).text,
  ];
  for (const text of texts) {
    assert.ok(!text.split(NL).some((line) => line.startsWith("Fixture:")), text);
  }
});
