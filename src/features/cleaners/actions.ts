"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/server/auth/session";
import { isDistrict } from "@/lib/postcode";
import { isServiceId } from "@/lib/services";
import { parseSlotsParam } from "@/lib/slots";
import { CleanerProfileSchema, DecisionSchema } from "./schema";
import { addRightToWork, currentRightToWork, RtwSchema, saveTaxDetails, TaxDetailsSchema } from "./compliance";
import { getCleanerProfile, saveCleanerProfile, setCleanerStatus } from "./queries";

export type FormState = { error?: string; fieldErrors?: Partial<Record<string, string>>; values?: Record<string, string>; saved?: boolean };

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
  // Each ticked service carries its own rate select, named rate_<service>.
  const offered = formData.getAll("services").map(String).filter(isServiceId);
  const services = offered.map((id) => ({ id, rate_pence: String(formData.get(`rate_${id}`) ?? "") }));
  const echo: Record<string, string> = { ...raw, services: offered.join(",") };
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
  if (!parsed.success || badOther) return { fieldErrors, values: echo };

  const before = getCleanerProfile(user.id);
  saveCleanerProfile(user.id, {
    ...parsed.data,
    dbs_issued_on: parsed.data.dbs_issued_on ?? null,
    insurance_expires_on: parsed.data.insurance_expires_on ?? null,
  });
  // A paused or rejected pro who changes their documents goes back to the queue for a second look.
  if (before && before.status === "rejected" && (before.dbs_status !== parsed.data.dbs_status || before.insurance_status !== parsed.data.insurance_status)) {
    setCleanerStatus(user.id, "pending", "Documents changed; needs another look");
  }
  // Rates and coverage feed the public From prices.
  updateTag("market");
  return { saved: true };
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
  updateTag("market");
  redirect(`/admin/pros/${cleanerId}?decided=${decision}`);
}

export async function saveTax(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAuth("cleaner");
  const keys = ["legal_name", "date_of_birth", "address_line", "postcode", "ni_number", "utr", "vat_number"];
  const raw = Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? "")]));
  const parsed = TaxDetailsSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: issuesToFields(parsed.error.issues), values: raw };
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
