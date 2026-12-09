"use server";

import { DEMO_SAVES_NOTHING } from "@/lib/demo";
import { isResettingDemo } from "@/server/env";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { safeNext } from "@/features/auth/schema";
import { requireAuth } from "@/server/auth/session";
import { allow, clientKey } from "@/server/rate-limit";
import { districtOf, normalisePostcode, POSTCODE_INVALID } from "@/lib/postcode";
import { isServiceId } from "@/lib/services";
import { parseSlotsParam, slotKey } from "@/lib/slots";
import { HouseholdProfileSchema, HouseholdSlotsSchema, WaitlistSchema } from "./schema";
import { addToWaitlist, getHouseholdProfile, saveHouseholdProfile, saveHouseholdSlots } from "./queries";

export type FormState = {
  error?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: Record<string, string>;
  saved?: boolean;
  /** New on every save of Your details, good or refused; its form is keyed on it, so it is built again from what was submitted. */
  attempt?: number;
};

function issuesToFields(issues: Array<{ path: PropertyKey[]; message: string }>): Partial<Record<string, string>> {
  const out: Partial<Record<string, string>> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}

export async function saveHousehold(_prev: FormState, formData: FormData): Promise<FormState> {
  if (isResettingDemo) return { error: DEMO_SAVES_NOTHING };
  const user = await requireAuth("household");
  const raw = {
    postcode: String(formData.get("postcode") ?? ""),
    address_line: String(formData.get("address_line") ?? ""),
    bedrooms: String(formData.get("bedrooms") ?? ""),
    bathrooms: String(formData.get("bathrooms") ?? ""),
    hours: String(formData.get("hours") ?? ""),
    frequency: String(formData.get("frequency") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  };
  const slots = parseSlotsParam(formData.getAll("slots").map(String));
  // A failed save sends back the windows too, with a fresh stamp the form is keyed on (household-form.tsx).
  const failed = (fieldErrors: Partial<Record<string, string>>): FormState => ({
    fieldErrors,
    values: { ...raw, slots: slots.map(slotKey).join(",") },
    attempt: Date.now(),
  });
  const parsed = HouseholdProfileSchema.safeParse({ ...raw, slots });
  if (!parsed.success) return failed(issuesToFields(parsed.error.issues));
  const postcode = normalisePostcode(parsed.data.postcode);
  const district = postcode ? districtOf(postcode) : null;
  if (!postcode || !district) return failed({ postcode: POSTCODE_INVALID });
  saveHouseholdProfile(user.id, { ...parsed.data, postcode, district });
  const next = formData.get("next");
  const back = typeof next === "string" ? safeNext(next, "") : "";
  if (back) redirect(back);
  // React puts a form back to what it was drawn with once its action ends, and the page is not drawn again by itself.
  // Without these, a good save showed the old values again, and a second Save wrote them back over the new ones.
  refresh();
  return { saved: true, values: { ...raw, postcode, slots: slots.map(slotKey).join(",") }, attempt: Date.now() };
}

/** The first step on Find a pro. The postcode comes from the profile unless the form asks for it (a Google sign-up has none). */
export async function saveSlots(_prev: FormState, formData: FormData): Promise<FormState> {
  if (isResettingDemo) return { error: DEMO_SAVES_NOTHING };
  const user = await requireAuth("household");
  const slots = parseSlotsParam(formData.getAll("slots").map(String));
  const raw = { postcode: String(formData.get("postcode") ?? getHouseholdProfile(user.id)?.postcode ?? ""), slots: slots.map(slotKey).join(",") };
  const parsed = HouseholdSlotsSchema.safeParse({ ...raw, slots });
  if (!parsed.success) return { fieldErrors: issuesToFields(parsed.error.issues), values: raw };
  const postcode = normalisePostcode(parsed.data.postcode);
  const district = postcode ? districtOf(postcode) : null;
  if (!postcode || !district) return { fieldErrors: { postcode: POSTCODE_INVALID }, values: raw };
  saveHouseholdSlots(user.id, { postcode, district, slots: parsed.data.slots });
  const service = formData.get("service");
  redirect(isServiceId(service) ? `/find?service=${service}` : "/find");
}

export async function joinWaitlist(_prev: FormState, formData: FormData): Promise<FormState> {
  if (isResettingDemo) return { error: DEMO_SAVES_NOTHING };
  const raw = { email: String(formData.get("email") ?? ""), postcode: String(formData.get("postcode") ?? "") };
  const parsed = WaitlistSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: issuesToFields(parsed.error.issues), values: raw };
  const postcode = normalisePostcode(parsed.data.postcode);
  const district = postcode ? districtOf(postcode) : null;
  if (!postcode || !district) return { fieldErrors: { postcode: "That does not look like a UK postcode." }, values: raw };
  if (!allow("waitlist-ip", await clientKey(), 5, 60 * 60_000)) {
    return { error: "Too many sign-ups from here. Try again later.", values: raw };
  }
  addToWaitlist(parsed.data.email, postcode, district);
  return { saved: true, values: { postcode } };
}
