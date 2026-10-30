import "server-only";
import { all, one, run } from "@/server/db/connection";
import { newId, nowIso } from "@/lib/ids";
import { parseSlotsJson, type RegularFrequency, type Slot } from "@/lib/slots";

export type HouseholdProfile = {
  user_id: string;
  postcode: string;
  district: string;
  address_line: string;
  bedrooms: number;
  bathrooms: number;
  hours: number;
  frequency: RegularFrequency;
  slots: Slot[];
  notes: string;
  updated_at: string;
};

type Row = Omit<HouseholdProfile, "slots"> & { slots: string };

function fromRow(r: Row): HouseholdProfile {
  return { ...r, slots: parseSlotsJson(r.slots) };
}

export function getHouseholdProfile(userId: string): HouseholdProfile | null {
  const r = one<Row>("SELECT * FROM household_profiles WHERE user_id = ?", userId);
  return r ? fromRow(r) : null;
}

/** True once the household has told us enough to match: a district and at least one slot. */
export function isHouseholdReady(p: HouseholdProfile | null): p is HouseholdProfile {
  return Boolean(p && p.district && p.slots.length > 0);
}

export function saveHouseholdProfile(
  userId: string,
  data: { postcode: string; district: string; address_line: string; bedrooms: number; bathrooms: number; hours: number; frequency: RegularFrequency; slots: Slot[]; notes: string },
): void {
  run(
    `INSERT INTO household_profiles (user_id, postcode, district, address_line, bedrooms, bathrooms, hours, frequency, slots, notes, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET postcode = excluded.postcode, district = excluded.district, address_line = excluded.address_line,
       bedrooms = excluded.bedrooms, bathrooms = excluded.bathrooms, hours = excluded.hours, frequency = excluded.frequency,
       slots = excluded.slots, notes = excluded.notes, updated_at = excluded.updated_at`,
    userId,
    data.postcode,
    data.district,
    data.address_line,
    data.bedrooms,
    data.bathrooms,
    data.hours,
    data.frequency,
    JSON.stringify(data.slots),
    data.notes,
    nowIso(),
  );
}

/** The first step on Find a pro: where and when, with the rest of the home left as it is. */
export function saveHouseholdSlots(userId: string, data: { postcode: string; district: string; slots: Slot[] }): void {
  run(
    `INSERT INTO household_profiles (user_id, postcode, district, slots, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET postcode = excluded.postcode, district = excluded.district, slots = excluded.slots, updated_at = excluded.updated_at`,
    userId,
    data.postcode,
    data.district,
    JSON.stringify(data.slots),
    nowIso(),
  );
}

export type HouseholdListRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  created_at: string;
  postcode: string;
  district: string;
  hours: number;
  frequency: RegularFrequency;
  slots: Slot[];
  open_introductions: number;
  active_introductions: number;
};

export function listHouseholds(opts: { q?: string; district?: string; page?: number; pageSize?: number }): { rows: HouseholdListRow[]; total: number; totalUnfiltered: number } {
  const where: string[] = [];
  const params: Array<string | number> = [];
  if (opts.q) {
    where.push("(u.name LIKE ? OR u.email LIKE ? OR h.postcode LIKE ?)");
    const like = `%${opts.q}%`;
    params.push(like, like, like);
  }
  if (opts.district) {
    where.push("h.district = ?");
    params.push(opts.district.toUpperCase());
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const base = `FROM users u JOIN household_profiles h ON h.user_id = u.id ${w}`;
  const total = Number(one<{ n: number }>(`SELECT COUNT(*) AS n ${base}`, ...params)?.n ?? 0);
  const totalUnfiltered = Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM household_profiles")?.n ?? 0);
  const pageSize = opts.pageSize ?? 25;
  const page = Math.max(1, opts.page ?? 1);
  const rows = all<Omit<HouseholdListRow, "slots"> & { slots: string }>(
    `SELECT u.id, u.name, u.email, u.phone, u.created_at, h.postcode, h.district, h.hours, h.frequency, h.slots,
       (SELECT COUNT(*) FROM introductions i WHERE i.household_id = u.id AND i.status = 'requested') AS open_introductions,
       (SELECT COUNT(*) FROM introductions i WHERE i.household_id = u.id AND i.status = 'accepted') AS active_introductions
     ${base} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
    ...params,
    pageSize,
    (page - 1) * pageSize,
  ).map((r) => ({ ...r, slots: parseSlotsJson(r.slots) }));
  return { rows, total, totalUnfiltered };
}

export function getHouseholdWithUser(id: string): (HouseholdProfile & { name: string; email: string; phone: string; created_at: string }) | null {
  const r = one<Row & { name: string; email: string; phone: string; created_at: string }>(
    "SELECT h.*, u.name, u.email, u.phone, u.created_at FROM household_profiles h JOIN users u ON u.id = h.user_id WHERE h.user_id = ? AND u.role = 'household'",
    id,
  );
  return r ? { ...fromRow(r), name: r.name, email: r.email, phone: r.phone, created_at: r.created_at } : null;
}

export function addToWaitlist(email: string, postcode: string, district: string): void {
  run("INSERT INTO waitlist (id, email, postcode, district, created_at) VALUES (?, ?, ?, ?, ?)", newId(), email, postcode, district, nowIso());
}

export function countWaitlistByDistrict(): Array<{ district: string; n: number }> {
  return all<{ district: string; n: number }>("SELECT district, COUNT(*) AS n FROM waitlist GROUP BY district ORDER BY n DESC");
}
