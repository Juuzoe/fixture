"use server";

import { redirect } from "next/navigation";
import { requireAuth } from "@/server/auth/session";
import { allow, clientKey } from "@/server/rate-limit";
import { districtOf, normalisePostcode } from "@/lib/postcode";
import { parseSlotsParam } from "@/lib/slots";
import { HouseholdProfileSchema, WaitlistSchema } from "./schema";
import { addToWaitlist, saveHouseholdProfile } from "./queries";

export type FormState = { error?: string; fieldErrors?: Partial<Record<string, string>>; values?: Record<string, string>; saved?: boolean };

function issuesToFields(issues: Array<{ path: PropertyKey[]; message: string }>): Partial<Record<string, string>> {
  const out: Partial<Record<string, string>> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}

export async function saveHousehold(_prev: FormState, formData: FormData): Promise<FormState> {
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
  const parsed = HouseholdProfileSchema.safeParse({ ...raw, slots });
  if (!parsed.success) return { fieldErrors: issuesToFields(parsed.error.issues), values: raw };
  const postcode = normalisePostcode(parsed.data.postcode);
  const district = postcode ? districtOf(postcode) : null;
  if (!postcode || !district) return { fieldErrors: { postcode: "That does not look like a UK postcode. Try B15 2TT." }, values: raw };
  saveHouseholdProfile(user.id, { ...parsed.data, postcode, district });
  const next = formData.get("next");
  if (typeof next === "string" && next.startsWith("/") && !next.startsWith("//")) redirect(next);
  return { saved: true };
}

export async function joinWaitlist(_prev: FormState, formData: FormData): Promise<FormState> {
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
