import "server-only";
import { all, one, run } from "@/server/db/connection";
import { nowIso } from "@/lib/ids";
import { parseOffersJson, type ServiceId, type ServiceOffer } from "@/lib/services";
import { parseSlotsJson, type Slot } from "@/lib/slots";
import type { MatchCleaner } from "./matching";

export type CleanerStatus = "pending" | "approved" | "paused" | "rejected";

export type CleanerProfile = {
  user_id: string;
  name: string;
  email: string;
  phone: string;
  created_at: string;
  headline: string;
  bio: string;
  years_experience: number;
  /** The lowest of the pro's rates, kept in step with `services` for sorting. */
  rate_pence: number;
  /** Which services, at what rate each. */
  services: ServiceOffer[];
  home_district: string;
  districts: string[];
  availability: Slot[];
  dbs_status: "none" | "applied" | "held";
  dbs_issued_on: string | null;
  insurance_status: "none" | "held";
  insurance_expires_on: string | null;
  status: CleanerStatus;
  status_reason: string;
  status_changed_at: string | null;
  updated_at: string;
  /** Bumped by every photo upload; null with no photo. The photo is at photoUrl(user_id, photo_version). */
  photo_version: number | null;
  /** A break the pro set: no new requests up to and including this London date. */
  away_until: string | null;
};

type Row = Omit<CleanerProfile, "districts" | "availability" | "services"> & { districts: string; availability: string; services: string };

const SELECT = `SELECT c.*, u.name, u.email, u.phone, u.created_at FROM cleaner_profiles c JOIN users u ON u.id = c.user_id`;

function fromRow(r: Row): CleanerProfile {
  let districts: string[] = [];
  try {
    const d = JSON.parse(r.districts);
    districts = Array.isArray(d) ? d.filter((x) => typeof x === "string") : [];
  } catch {
    districts = [];
  }
  return { ...r, districts, availability: parseSlotsJson(r.availability), services: parseOffersJson(r.services) };
}

/** The date a pro's break runs to, or null when they are taking requests today (London dates, YYYY-MM-DD). */
export function awayUntil(p: Pick<CleanerProfile, "away_until">, today: string): string | null {
  return p.away_until && p.away_until >= today ? p.away_until : null;
}

export function setCleanerPhoto(userId: string, version: number | null): void {
  run(`UPDATE cleaner_profiles SET photo_version = ?, updated_at = ? WHERE user_id = ?`, version, nowIso(), userId);
}

export function setCleanerAway(userId: string, until: string | null): void {
  run(`UPDATE cleaner_profiles SET away_until = ?, updated_at = ? WHERE user_id = ?`, until, nowIso(), userId);
}

export function getCleanerProfile(userId: string): CleanerProfile | null {
  const r = one<Row>(`${SELECT} WHERE c.user_id = ?`, userId);
  return r ? fromRow(r) : null;
}

/** What a household may see: approved only. */
export function getPublicCleaner(id: string): CleanerProfile | null {
  const r = one<Row>(`${SELECT} WHERE c.user_id = ? AND c.status = 'approved'`, id);
  return r ? fromRow(r) : null;
}

export function isCleanerComplete(p: CleanerProfile | null): boolean {
  return Boolean(p && p.headline && p.home_district && p.districts.length > 0 && p.availability.length > 0);
}

export function toMatchCleaner(p: CleanerProfile, recentCovers: Map<string, number> = new Map()): MatchCleaner {
  return {
    id: p.user_id,
    name: p.name,
    headline: p.headline,
    services: p.services,
    home_district: p.home_district,
    districts: p.districts,
    availability: p.availability,
    years_experience: p.years_experience,
    status: p.status,
    recentCovers: recentCovers.get(p.user_id) ?? 0,
    photo_version: p.photo_version,
  };
}

export function listApprovedCleaners(): CleanerProfile[] {
  return all<Row>(`${SELECT} WHERE c.status = 'approved' ORDER BY u.name`).map(fromRow);
}

export function saveCleanerProfile(
  userId: string,
  d: Omit<CleanerProfile, "user_id" | "name" | "email" | "phone" | "created_at" | "rate_pence" | "status" | "status_reason" | "status_changed_at" | "updated_at" | "photo_version" | "away_until">,
): void {
  run(
    `UPDATE cleaner_profiles SET headline = ?, bio = ?, years_experience = ?, rate_pence = ?, services = ?, home_district = ?, districts = ?, availability = ?,
       dbs_status = ?, dbs_issued_on = ?, insurance_status = ?, insurance_expires_on = ?, updated_at = ? WHERE user_id = ?`,
    d.headline,
    d.bio,
    d.years_experience,
    Math.min(...d.services.map((o) => o.rate_pence)),
    JSON.stringify(d.services),
    d.home_district,
    JSON.stringify(d.districts),
    JSON.stringify(d.availability),
    d.dbs_status,
    d.dbs_issued_on,
    d.insurance_status,
    d.insurance_expires_on,
    nowIso(),
    userId,
  );
}

export function setCleanerStatus(userId: string, status: CleanerStatus, reason: string): void {
  run("UPDATE cleaner_profiles SET status = ?, status_reason = ?, status_changed_at = ?, updated_at = ? WHERE user_id = ?", status, reason, nowIso(), nowIso(), userId);
}

export type CleanerSort = "name" | "rate" | "status" | "joined";

export function listCleaners(opts: {
  status?: CleanerStatus;
  service?: ServiceId;
  district?: string;
  q?: string;
  sort?: CleanerSort;
  dir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}): { rows: CleanerProfile[]; total: number; totalUnfiltered: number } {
  const where: string[] = [];
  const params: Array<string | number> = [];
  if (opts.status) {
    where.push("c.status = ?");
    params.push(opts.status);
  }
  if (opts.service) {
    where.push("c.services LIKE ?");
    params.push(`%"id":"${opts.service}"%`);
  }
  if (opts.district) {
    where.push("(c.home_district = ? OR c.districts LIKE ?)");
    params.push(opts.district.toUpperCase(), `%"${opts.district.toUpperCase()}"%`);
  }
  if (opts.q) {
    where.push("(u.name LIKE ? OR u.email LIKE ? OR c.headline LIKE ?)");
    const like = `%${opts.q}%`;
    params.push(like, like, like);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const order = { name: "u.name", rate: "c.rate_pence", status: "c.status", joined: "u.created_at" }[opts.sort ?? "joined"];
  const dir = opts.dir === "asc" ? "ASC" : "DESC";
  const pageSize = opts.pageSize ?? 25;
  const page = Math.max(1, opts.page ?? 1);
  const total = Number(one<{ n: number }>(`SELECT COUNT(*) AS n FROM cleaner_profiles c JOIN users u ON u.id = c.user_id ${w}`, ...params)?.n ?? 0);
  const totalUnfiltered = Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM cleaner_profiles")?.n ?? 0);
  const rows = all<Row>(`${SELECT} ${w} ORDER BY ${order} ${dir}, u.name ASC LIMIT ? OFFSET ?`, ...params, pageSize, (page - 1) * pageSize).map(fromRow);
  return { rows, total, totalUnfiltered };
}

export function countCleanersByStatus(): Record<CleanerStatus, number> {
  const rows = all<{ status: CleanerStatus; n: number }>("SELECT status, COUNT(*) AS n FROM cleaner_profiles GROUP BY status");
  const out: Record<CleanerStatus, number> = { pending: 0, approved: 0, paused: 0, rejected: 0 };
  for (const r of rows) out[r.status] = Number(r.n);
  return out;
}

export function listPendingCleaners(limit = 10): CleanerProfile[] {
  return all<Row>(`${SELECT} WHERE c.status = 'pending' ORDER BY c.updated_at ASC LIMIT ?`, limit).map(fromRow);
}
