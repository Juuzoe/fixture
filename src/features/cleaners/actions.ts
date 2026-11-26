"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/server/auth/session";
import { isDistrict } from "@/lib/postcode";
import { parseSlotsParam } from "@/lib/slots";
import { endArrangement } from "@/features/introductions/end";
import { listForCleaner } from "@/features/introductions/queries";
import { CleanerProfileSchema, DecisionSchema, documentsChanged, isCalendarDate, offersFromForm } from "./schema";
import { addRightToWork, currentRightToWork, RtwSchema, saveTaxDetails, TaxDetailsSchema } from "./compliance";
import { getCleanerProfile, isCleanerComplete, saveCleanerProfile, setCleanerAway, setCleanerPhoto, setCleanerStatus } from "./queries";
import { PHOTO_MAX_BYTES, PHOTO_TYPES } from "@/lib/photos";
import { addDays, londonDate } from "@/lib/visits";
import { allow } from "@/server/rate-limit";
import { deletePhoto, storePhoto } from "@/server/photos";

export type FormState = {
  error?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: Record<string, string>;
  /** New on every failed save. The form is keyed on it (cleaner-form.tsx). */
  attempt?: number;
  saved?: boolean;
};

function issuesToFields(issues: Array<{ path: PropertyKey[]; message: string }>): Partial<Record<string, string>> {
  const out: Partial<Record<string, string>> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}

export async function saveCleaner(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAuth("cleaner");
  const raw = {
    headline: String(formData.get("headline") ?? ""),
    bio: String(formData.get("bio") ?? ""),
    years_experience: String(formData.get("years_experience") ?? ""),
    home_district: String(formData.get("home_district") ?? ""),
    districts_other: String(formData.get("districts_other") ?? ""),
    dbs_status: String(formData.get("dbs_status") ?? "none"),
    dbs_issued_on: String(formData.get("dbs_issued_on") ?? ""),
    insurance_status: String(formData.get("insurance_status") ?? "none"),
    insurance_expires_on: String(formData.get("insurance_expires_on") ?? ""),
  };
  // What the select said, before "Somewhere else" is swapped for a typed district: echoed back as chosen.
  const homeChoice = raw.home_district;
  const ticked = formData.getAll("districts").map((d) => String(d).toUpperCase());
  const other = raw.districts_other
    .split(",")
    .map((d) => d.trim().toUpperCase())
    .filter(Boolean);
  const badOther = other.find((d) => !isDistrict(d));
  const districts = Array.from(new Set([...ticked, ...other]));
  // "Somewhere else" in the home-district select means the first district typed by hand.
  if (raw.home_district === "OTHER") raw.home_district = other[0] ?? "";
  if (raw.home_district && !districts.includes(raw.home_district)) districts.unshift(raw.home_district);
  const availability = parseSlotsParam(formData.getAll("slots").map(String));
  // Each ticked service carries its own rate select, named rate_<service>: one each, however many copies were sent.
  const services = offersFromForm(formData);
  const offered = services.map((o) => o.id);
  // Everything ticked goes back on a failed save, so the tiles and the grid keep what was picked.
  const echo: Record<string, string> = {
    ...raw,
    home_district: homeChoice,
    services: offered.join(","),
    districts: ticked.join(","),
    slots: formData.getAll("slots").map(String).join(","),
  };
  for (const o of services) echo[`rate_${o.id}`] = o.rate_pence;
  const parsed = CleanerProfileSchema.safeParse({
    ...raw,
    services,
    districts,
    availability,
    dbs_issued_on: raw.dbs_issued_on || undefined,
    insurance_expires_on: raw.insurance_expires_on || undefined,
  });
  const fieldErrors = parsed.success ? {} : issuesToFields(parsed.error.issues);
  if (badOther) fieldErrors.districts_other = `${badOther} is not a postcode district`;
  if (!parsed.success || badOther) return { fieldErrors, values: echo, attempt: Date.now() };

  const before = getCleanerProfile(user.id);
  const firstTime = !isCleanerComplete(before);
  const documents = { ...parsed.data, dbs_issued_on: parsed.data.dbs_issued_on ?? null, insurance_expires_on: parsed.data.insurance_expires_on ?? null };
  saveCleanerProfile(user.id, documents);
  // The admin approves on the documents seen in person, and the list promises households they were seen. A pro who
  // changes either one after a decision (approved, paused or rejected) goes back to the queue, and off the list until
  // the admin has looked again. Their regular households carry on meanwhile, as on a pause.
  const sentBack = Boolean(before && before.status !== "pending" && documentsChanged(before, documents));
  if (sentBack) setCleanerStatus(user.id, "pending", "Documents changed; needs another look");
  // Rates and coverage feed the public From prices.
  updateTag("market");
  // Saved: on to the week view, which says what happens next (vetting, or that households can see the change).
  redirect(firstTime ? "/home?profile=sent" : sentBack ? "/home?profile=review" : "/home?profile=saved");
}

export async function decideCleaner(formData: FormData): Promise<void> {
  await requireAuth("admin");
  const parsed = DecisionSchema.safeParse({
    cleanerId: formData.get("cleanerId"),
    decision: formData.get("decision"),
    reason: formData.get("reason") ?? "",
  });
  if (!parsed.success) throw new Error("Decision form was incomplete");
  const { cleanerId, decision, reason } = parsed.data;
  const profile = getCleanerProfile(cleanerId);
  if (!profile) throw new Error("No such pro");
  if (decision === "approved" && (profile.dbs_status !== "held" || profile.insurance_status !== "held")) {
    redirect(`/admin/pros/${cleanerId}?blocked=documents`);
  }
  if (decision === "approved" && !currentRightToWork(cleanerId)) {
    redirect(`/admin/pros/${cleanerId}?blocked=rtw`);
  }
  setCleanerStatus(cleanerId, decision, reason);
  // A rejected pro is no longer vetted by Fixture, so their regular arrangements end as if the admin ended each one,
  // at no cost to either side. A pause only takes a pro off the list, as the terms say; regulars carry on.
  let ended = 0;
  if (decision === "rejected") {
    for (const intro of listForCleaner(cleanerId).filter((i) => i.status === "accepted")) {
      await endArrangement(intro, "fixture");
      ended++;
    }
  }
  updateTag("market");
  redirect(`/admin/pros/${cleanerId}?decided=${decision}${ended ? `&ended=${ended}` : ""}`);
}

export async function saveTax(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAuth("cleaner");
  const keys = ["legal_name", "date_of_birth", "address_line", "postcode", "ni_number", "utr", "vat_number"];
  const raw = Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? "")]));
  const parsed = TaxDetailsSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: issuesToFields(parsed.error.issues), values: raw, attempt: Date.now() };
  saveTaxDetails(user.id, parsed.data);
  return { saved: true, values: raw };
}

export async function recordRightToWork(formData: FormData): Promise<void> {
  const admin = await requireAuth("admin");
  const cleanerId = String(formData.get("cleanerId") ?? "");
  const parsed = RtwSchema.safeParse({
    cleanerId,
    method: formData.get("method"),
    checked_on: formData.get("checked_on"),
    expires_on: formData.get("expires_on") ?? "",
    reference: formData.get("reference") ?? "",
    notes: formData.get("notes") ?? "",
  });
  if (!getCleanerProfile(cleanerId)) throw new Error("No such pro");
  if (!parsed.success) redirect(`/admin/pros/${cleanerId}?rtw=invalid`);
  addRightToWork(cleanerId, admin.id, parsed.data);
  redirect(`/admin/pros/${cleanerId}?rtw=saved`);
}

export type SmallFormState = { error?: string; done?: string };

export async function uploadPhoto(_prev: SmallFormState, formData: FormData): Promise<SmallFormState> {
  const user = await requireAuth("cleaner");
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a photo first." };
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) return { error: "That is not a JPEG, PNG or WebP photo." };
  if (file.size > PHOTO_MAX_BYTES) return { error: "That photo is over 10 MB. Try a smaller one." };
  if (!allow("photo", user.id, 20, 60 * 60 * 1000)) return { error: "That is a lot of photos in an hour. Try again later." };
  try {
    await storePhoto(user.id, Buffer.from(await file.arrayBuffer()));
  } catch {
    return { error: "We could not read that file as a photo. Try a JPEG or PNG." };
  }
  setCleanerPhoto(user.id, Math.floor(Date.now() / 1000));
  // The page shows the new photo's address, and so does the name menu.
  refresh();
  return { done: "Photo saved." };
}

export async function removePhoto(): Promise<void> {
  const user = await requireAuth("cleaner");
  deletePhoto(user.id);
  setCleanerPhoto(user.id, null);
  refresh();
}

/** A break of up to 90 days. Requests already accepted, and their visits, carry on; nobody new can ask until it ends. */
export async function takeBreak(_prev: SmallFormState, formData: FormData): Promise<SmallFormState> {
  const user = await requireAuth("cleaner");
  const until = String(formData.get("away_until") ?? "");
  const today = londonDate(new Date());
  if (!isCalendarDate(until)) return { error: "Pick the last day of your break." };
  if (until < today) return { error: "That day has passed. Pick today or a day after it." };
  if (until > addDays(today, 90)) return { error: "Breaks go up to 90 days. For longer, email us and we pause your profile." };
  setCleanerAway(user.id, until);
  updateTag("market");
  refresh();
  return { done: "Break saved." };
}

export async function endBreak(): Promise<void> {
  const user = await requireAuth("cleaner");
  setCleanerAway(user.id, null);
  updateTag("market");
  refresh();
}
