import "server-only";
import { all, one } from "@/server/db/connection";
import { shortName } from "@/lib/names";
import { reviewsArePublic } from "@/server/env";

type Row = Record<string, unknown>;

/**
 * Everything Fixture holds about one account, for that account: the rights of access and portability in the privacy
 * notice, without an email to anyone. Other people appear only as the names this account has already been shown;
 * their phone numbers, addresses and notes about their homes are theirs and are left out. Password hashes, session
 * tokens and Stripe's ids are left out too: they are not information about the person.
 */
export function exportAccount(userId: string): Row | null {
  const account = one<Row>("SELECT id, email, role, name, phone, created_at, updated_at, email_verified_at, heard_from, first_source FROM users WHERE id = ?", userId);
  if (!account) return null;
  const email = String(account.email);
  // The outbox and the waitlist are kept by email address, not by account, and anyone can sign up with an address they
  // do not own. So they are exported only once this account has confirmed it owns the address, and the outbox only
  // from the day the account was made: earlier mail to that address (the support inbox's, or a deleted account's)
  // belongs to whoever it was sent for.
  const ownsAddress = Boolean(account.email_verified_at);
  const household = one<Row>(
    "SELECT postcode, district, address_line, bedrooms, bathrooms, hours, frequency, slots, notes, updated_at, card_brand, card_last4, card_saved_at FROM household_profiles WHERE user_id = ?",
    userId,
  );
  const pro = one<Row>(
    `SELECT headline, bio, years_experience, rate_pence, home_district, districts, availability, services, dbs_status, dbs_issued_on, insurance_status,
            insurance_expires_on, status, status_reason, status_changed_at, payouts_status, away_until, updated_at
       FROM cleaner_profiles WHERE user_id = ?`,
    userId,
  );
  const introductions = all<Row>(
    `SELECT i.id, i.service, i.day, i.window, i.hours, i.frequency, i.rate_pence, i.fee_pence, i.fee_visit_pence, i.status, i.created_at, i.decided_at,
            i.household_note, i.cleaner_note, h.name AS household_name, c.name AS pro_name
       FROM introductions i JOIN users h ON h.id = i.household_id JOIN users c ON c.id = i.cleaner_id
      WHERE i.household_id = ? OR i.cleaner_id = ? ORDER BY i.created_at`,
    userId,
    userId,
  );
  const visits = all<Row>(
    `SELECT v.id, v.introduction_id, v.starts_at, v.ends_at, v.hours, v.price_pence, v.pro_share_pence, v.fee_pence, v.status, v.problem, v.captured_pence,
            v.captured_at, v.cancelled_by, v.cancelled_late, v.cancelled_at, v.skipped_at, v.moved_from, v.no_show_reported_at, v.no_show_note,
            v.no_show_money, v.no_show_resolved_at
       FROM visits v JOIN introductions i ON i.id = v.introduction_id
      WHERE i.household_id = ? OR v.cleaner_id = ? ORDER BY v.starts_at`,
    userId,
    userId,
  );
  // Requests to move a visit, with the line the household wrote: both sides were shown it, in the request's email.
  const visitMoves = all<Row>(
    `SELECT m.visit_id, m.from_starts_at, m.to_starts_at, m.note, m.status, m.created_at, m.answered_at
       FROM visit_moves m JOIN visits v ON v.id = m.visit_id JOIN introductions i ON i.id = v.introduction_id
      WHERE i.household_id = ? OR v.cleaner_id = ? ORDER BY m.created_at`,
    userId,
    userId,
  );
  // A household's own reviews, whole: its words, whether Fixture hid one and the reason given.
  const reviewsWritten = all<Row>(
    `SELECT r.introduction_id, c.name AS pro_name, r.rating, r.body, r.created_at, r.updated_at, r.hidden, r.hidden_reason, r.hidden_at
       FROM reviews r JOIN introductions i ON i.id = r.introduction_id JOIN users c ON c.id = i.cleaner_id
      WHERE i.household_id = ? ORDER BY r.created_at`,
    userId,
  );
  // A pro's reviews as their profile shows them: only once reviews are public, only the ones not hidden, and the
  // household by first name and initial. A review nobody else can read yet is still the household's own words.
  const reviewsReceived = reviewsArePublic
    ? all<Row>(
        `SELECT r.introduction_id, h.name AS household_name, r.rating, r.body, r.created_at, r.updated_at
           FROM reviews r JOIN introductions i ON i.id = r.introduction_id JOIN users h ON h.id = i.household_id
          WHERE i.cleaner_id = ? AND r.hidden = 0 ORDER BY r.created_at`,
        userId,
      ).map((r) => ({ ...r, household_name: shortName(String(r.household_name)) }))
    : [];
  return {
    exported_at: new Date().toISOString(),
    about: "Everything Fixture holds about your account. Money is in pence. Times are UTC.",
    account,
    household_profile: household ?? null,
    pro_profile: pro ?? null,
    pro_tax_details:
      one<Row>("SELECT legal_name, date_of_birth, address_line, postcode, ni_number, utr, vat_number, updated_at FROM pro_tax_details WHERE user_id = ?", userId) ?? null,
    right_to_work_checks: all<Row>(
      "SELECT method, checked_on, expires_on, reference, notes, created_at FROM right_to_work_checks WHERE user_id = ? ORDER BY checked_on",
      userId,
    ),
    sign_in_providers: all<Row>("SELECT provider, created_at FROM user_identities WHERE user_id = ?", userId),
    introductions,
    visits,
    visit_moves: visitMoves,
    reviews_you_wrote: reviewsWritten,
    reviews_of_you: reviewsReceived,
    emails_sent_to_you: ownsAddress
      ? all<Row>("SELECT kind, subject, status, created_at, sent_at FROM email_outbox WHERE to_email = ? AND created_at >= ? ORDER BY created_at", email, String(account.created_at))
      : [],
    analytics_events: all<Row>("SELECT at, name, path, source, medium, campaign, device, district, service FROM events WHERE user_id = ? ORDER BY at", userId),
    waitlist: ownsAddress ? all<Row>("SELECT postcode, district, created_at FROM waitlist WHERE email = ?", email) : [],
    ...(ownsAddress ? {} : { note: "Confirm your email address to include the emails we sent it and any waiting-list entry made with it." }),
  };
}
