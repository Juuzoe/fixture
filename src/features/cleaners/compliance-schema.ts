import { z } from "zod";
import { normalisePostcode } from "../../lib/postcode.ts";

// --- Tax details for HMRC's digital-platform reporting -------------------------------------------------------
// Legal name, date of birth, address and a tax reference (National Insurance number or UTR) per pro; VAT number if registered.

const isoDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker: day, month, year");

export function ageOn(dob: string, now = new Date()): number {
  const d = new Date(`${dob}T00:00:00Z`);
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) age -= 1;
  return age;
}

export const TaxDetailsSchema = z
  .object({
    legal_name: z.string().trim().min(2, "Your full name as it is on your ID").max(120),
    date_of_birth: isoDate.refine((v) => !Number.isNaN(Date.parse(v)) && ageOn(v) >= 18 && ageOn(v) < 100, "Enter your date of birth; you must be 18 or over"),
    address_line: z.string().trim().min(5, "Your home address, first line and town").max(160),
    postcode: z
      .string()
      .trim()
      .transform((v) => normalisePostcode(v))
      .refine((v): v is string => Boolean(v), "That does not look like a UK postcode. Try B15 2TT."),
    ni_number: z
      .string()
      .trim()
      .transform((v) => v.replace(/\s+/g, "").toUpperCase())
      .refine((v) => v === "" || /^(?!BG|GB|KN|NK|NT|TN|ZZ)[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z]\d{6}[A-D]$/.test(v), "Two letters, six digits, one letter, like AB123456C"),
    utr: z
      .string()
      .trim()
      .transform((v) => v.replace(/\s+/g, ""))
      .refine((v) => v === "" || /^\d{10}$/.test(v), "A UTR is 10 digits"),
    vat_number: z
      .string()
      .trim()
      .transform((v) => v.replace(/\s+/g, "").toUpperCase())
      .refine((v) => v === "" || /^(GB)?\d{9}$/.test(v), "A VAT number is nine digits, like GB123456789"),
  })
  .refine((v) => v.ni_number !== "" || v.utr !== "", { message: "Give your National Insurance number or your UTR, or both", path: ["ni_number"] });

/** Shows the last two characters only, for lists and the admin page; the full value stays in the database. */
export function maskRef(v: string): string {
  return v.length <= 2 ? v : `${"•".repeat(v.length - 2)}${v.slice(-2)}`;
}

// --- Right-to-work evidence ----------------------------------------------------------------------------------

export const RTW_METHODS = [
  { id: "passport_uk", label: "British or Irish passport (original seen)" },
  { id: "share_code", label: "Home Office online check with a share code" },
  { id: "other_document", label: "Other original document from the Home Office list" },
] as const;

export type RtwMethod = (typeof RTW_METHODS)[number]["id"];

export const RtwSchema = z.object({
  cleanerId: z.string().min(1),
  method: z.enum(["passport_uk", "share_code", "other_document"], { message: "Choose how it was checked" }),
  checked_on: isoDate.refine((v) => !Number.isNaN(Date.parse(v)) && v <= new Date().toISOString().slice(0, 10), "The check date cannot be in the future"),
  expires_on: z.string().trim().optional().transform((v) => v || null).pipe(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker").nullable()),
  reference: z.string().trim().max(60).default(""),
  notes: z.string().trim().max(300).default(""),
});

/** Whether a check still holds on a given day: no expiry, or an expiry on or after it. */
export function rtwHolds(check: { expires_on: string | null } | undefined, today: string): boolean {
  if (!check) return false;
  return !check.expires_on || check.expires_on >= today;
}
