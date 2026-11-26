import "server-only";
import type { z } from "zod";
import { all, one, run } from "@/server/db/connection";
import { newId, nowIso } from "@/lib/ids";
import { rtwHolds, type RtwMethod, type RtwSchema, type TaxDetailsSchema } from "./compliance-schema";

export { maskRef, RTW_METHODS, RtwSchema, TaxDetailsSchema, type RtwMethod } from "./compliance-schema";

// --- Tax details for HMRC's digital-platform reporting -------------------------------------------------------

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

// --- Right-to-work evidence ----------------------------------------------------------------------------------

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
  return rtwHolds(latest, today) ? latest : null;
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
