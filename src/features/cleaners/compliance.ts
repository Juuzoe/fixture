import "server-only";
import { z } from "zod";
import { all, one, run } from "@/server/db/connection";
import { newId, nowIso } from "@/lib/ids";
import { normalisePostcode } from "@/lib/postcode";

// --- Tax details for HMRC's digital-platform reporting -------------------------------------------------------
// Legal name, date of birth, address and a tax reference (National Insurance number or UTR) per pro; VAT number if registered.

const isoDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker: day, month, year");

function ageOn(dob: string, now = new Date()): number {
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
      .refine((v) => v === "" || /^(?!BG|GB|KN|NK|NT|TN|ZZ)[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z]\d{6}[A-D]$/.test(v), "Two letters, six digits, one letter, like QQ123456C"),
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

export type TaxDetails = z.infer<typeof TaxDetailsSchema> & { updated_at: string };

export function getTaxDetails(userId: string): TaxDetails | null {
  return (
    one<TaxDetails>(
      "SELECT legal_name, date_of_birth, address_line, postcode, ni_number, utr, vat_number, updated_at FROM pro_tax_details WHERE user_id = ?",
      userId,
    ) ?? null
  );
}

export function saveTaxDetails(userId: string, d: z.infer<typeof TaxDetailsSchema>): void {
  run(
    `INSERT INTO pro_tax_details (user_id, legal_name, date_of_birth, address_line, postcode, ni_number, utr, vat_number, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET legal_name = excluded.legal_name, date_of_birth = excluded.date_of_birth, address_line = excluded.address_line,
       postcode = excluded.postcode, ni_number = excluded.ni_number, utr = excluded.utr, vat_number = excluded.vat_number, updated_at = excluded.updated_at`,
    userId,
    d.legal_name,
    d.date_of_birth,
    d.address_line,
    d.postcode,
    d.ni_number,
    d.utr,
    d.vat_number,
    nowIso(),
  );
}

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

export type RightToWorkCheck = {
  id: string;
  method: RtwMethod;
  checked_on: string;
  expires_on: string | null;
  reference: string;
  notes: string;
  checked_by_name: string;
  created_at: string;
};

export function listRightToWork(userId: string): RightToWorkCheck[] {
  return all<RightToWorkCheck>(
    `SELECT r.id, r.method, r.checked_on, r.expires_on, r.reference, r.notes, r.created_at, u.name AS checked_by_name
       FROM right_to_work_checks r JOIN users u ON u.id = r.checked_by
      WHERE r.user_id = ? ORDER BY r.checked_on DESC, r.created_at DESC`,
    userId,
  );
}

/** The newest check, if it has no expiry or has not expired yet. */
export function currentRightToWork(userId: string, today = new Date().toISOString().slice(0, 10)): RightToWorkCheck | null {
  const latest = listRightToWork(userId)[0];
  if (!latest) return null;
  return latest.expires_on && latest.expires_on < today ? null : latest;
}

export function addRightToWork(userId: string, checkedBy: string, d: Omit<z.infer<typeof RtwSchema>, "cleanerId">): void {
  run(
    "INSERT INTO right_to_work_checks (id, user_id, method, checked_on, expires_on, reference, notes, checked_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    newId(),
    userId,
    d.method,
    d.checked_on,
    d.expires_on,
    d.reference,
    d.notes,
    checkedBy,
    nowIso(),
  );
}
