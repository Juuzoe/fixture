import { test } from "node:test";
import assert from "node:assert/strict";
import { bookingConfirmation, passwordResetEmail } from "./templates.ts";

const facts = {
  householdName: "Ana",
  proName: "Olu",
  proPhone: "07700 900123",
  serviceName: "Regular cleaning",
  day: 2,
  window: "am",
  hours: 2.5,
  frequency: "weekly",
  address: "1 High St, B15 2TT",
  proSharePence: 3625,
  feePence: 900,
  totalPence: 4525,
  reference: "abc123",
} as const;

test("booking confirmation names the pro, slot, price split and cancellation right", () => {
  const { subject, text } = bookingConfirmation(facts);
  assert.match(subject, /Olu/);
  for (const s of ["Regular cleaning", "Tuesday mornings", "2.5 hours", "£45.25", "£36.25", "£9.00", "14 days", "abc123", "1 High St"]) {
    assert.ok(text.includes(s), `missing ${s}`);
  }
  assert.ok(text.includes("every visit"));
});

test("a one-off booking does not promise a repeat price", () => {
  const { text } = bookingConfirmation({ ...facts, frequency: "once" });
  assert.ok(!text.includes("every visit"));
});

test("reset email carries the link and the lifetime", () => {
  const { text } = passwordResetEmail("Ana", "https://x.test/reset-password?token=t", 60);
  assert.ok(text.includes("https://x.test/reset-password?token=t"));
  assert.ok(text.includes("60 minutes"));
});
