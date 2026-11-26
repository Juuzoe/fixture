import type { Metadata } from "next";
import { serviceById } from "@/lib/services";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { photoUrl } from "@/lib/photos";
import { Button } from "@/components/button";
import { Notice } from "@/components/feedback";
import { Field, Input, Select, Textarea } from "@/components/field";
import { Status } from "@/components/status";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { currentRightToWork, decideCleaner, getCleanerProfile, getTaxDetails, listRightToWork, maskRef, recordRightToWork, RTW_METHODS } from "@/features/cleaners";
import { listForCleaner } from "@/features/introductions";
import { GivenScore, HideReviewForm, listAllForCleaner, ReviewStatus, Score, summaryForCleaner } from "@/features/reviews";
import { formatDate, formatDateTime, relativeTime } from "@/lib/dates";
import { districtLabel } from "@/lib/districts";
import { formatPence } from "@/lib/money";
import { sortDistricts } from "@/lib/postcode";
import { DAYS, slotShort, WINDOWS } from "@/lib/slots";
import { requireAdmin } from "@/server/auth/session";
import { reviewsArePublic } from "@/server/env";

export const metadata: Metadata = { title: "Vet a pro" };

export default async function AdminPro({ params, searchParams }: PageProps<"/admin/pros/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/pros/${id}`);
  const c = getCleanerProfile(id);
  if (!c) notFound();
  const sp = await searchParams;
  const intros = listForCleaner(id);
  const regulars = intros.filter((i) => i.status === "accepted").length;
  const reviews = listAllForCleaner(id);
  const score = summaryForCleaner(id);
  const hiddenCount = reviews.filter((r) => r.hidden).length;
  const rtw = currentRightToWork(id);
  const rtwHistory = listRightToWork(id);
  const tax = getTaxDetails(id);
  const docsHeld = c.dbs_status === "held" && c.insurance_status === "held" && Boolean(rtw);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <article className="flex flex-col gap-8">
        <header className="flex items-start gap-4">
          <Avatar name={c.name} src={photoUrl(c.user_id, c.photo_version)} size="xl" />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xs tracking-label text-text-2">
              <Link href="/admin/pros">Pros</Link>
            </p>
            <h1 className="text-3xl">{c.name}</h1>
            <p className="text-text-2">{c.headline || "No headline yet"}</p>
            <div className="flex flex-wrap items-center gap-3 text-text-2">
              <Status kind={c.status === "pending" ? "vetting" : c.status} />
              {c.status_changed_at ? <span title={formatDateTime(c.status_changed_at)}>since {relativeTime(c.status_changed_at)}</span> : null}
              {c.status_reason ? <span>{c.status_reason}</span> : null}
              {/* The reviews are at the foot of a long page: this is the way down to them. */}
              <a href="#reviews" className="tnum">
                {reviews.length ? `${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}${hiddenCount ? `, ${hiddenCount} hidden` : ""}` : "No reviews yet"}
              </a>
            </div>
          </div>
        </header>

        {sp.decided ? (
          <Notice tone="ok" title={`Marked ${sp.decided}.`}>
            {sp.decided === "approved" ? "Households in their districts can see them now." : "Households cannot see them until this changes."}
            {sp.decided === "rejected" && Number(sp.ended) > 0
              ? ` Their ${Number(sp.ended) === 1 ? "regular arrangement has" : `${Number(sp.ended)} regular arrangements have`} ended: visits still to come are cancelled at no cost, and each household has been emailed.`
              : sp.decided === "paused"
                ? " Households they already visit carry on, as on a break."
                : null}
          </Notice>
        ) : null}
        {sp.blocked === "rtw" ? <Notice tone="danger" title="Not approved: no valid right-to-work check.">Record a check below first, with its date and any expiry.</Notice> : null}
        {sp.blocked === "documents" ? <Notice tone="danger" title="Not approved: documents missing.">Approval needs both a Basic DBS and liability insurance marked as held, after you have seen the originals.</Notice> : null}
        {sp.review === "hidden" ? <Notice tone="ok" title="Review hidden.">It is off the profile and the tile, and out of the score. The household still sees it on their introduction, marked hidden.</Notice> : null}
        {sp.review === "shown" ? <Notice tone="ok" title="Review shown again.">It counts in the score again.</Notice> : null}

        <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-[auto_1fr]">
          <dt className="font-bold">Email</dt>
          <dd className="font-mono">{c.email}</dd>
          <dt className="font-bold">Phone</dt>
          <dd className="font-mono">{c.phone || "—"}</dd>
          <dt className="font-bold">Joined</dt>
          <dd>{formatDate(c.created_at)}</dd>
          <dt className="font-bold">Rate</dt>
          <dd className="tnum">{c.services.map((o) => `${serviceById(o.id).name} ${formatPence(o.rate_pence)}`).join("; ") || "None set"}, an hour to them</dd>
          <dt className="font-bold">Experience</dt>
          <dd>{c.years_experience} years</dd>
          <dt className="font-bold">Lives in</dt>
          <dd>{c.home_district ? districtLabel(c.home_district) : "—"}</dd>
          <dt className="font-bold">Covers</dt>
          <dd className="font-mono">{c.districts.length ? sortDistricts(c.districts).join(", ") : "—"}</dd>
          <dt className="font-bold">Free</dt>
          <dd>
            {DAYS.map((d) => {
              const w = WINDOWS.filter((x) => c.availability.some((a) => a.day === d.n && a.window === x.id));
              return w.length ? `${d.short}: ${w.map((x) => x.id).join(", ")}` : null;
            })
              .filter(Boolean)
              .join(" · ") || "—"}
          </dd>
          <dt className="font-bold">Basic DBS</dt>
          <dd>
            <Status kind={c.dbs_status} /> {c.dbs_issued_on ? `issued ${c.dbs_issued_on}` : ""}
          </dd>
          <dt className="font-bold">Insurance</dt>
          <dd>
            <Status kind={c.insurance_status} /> {c.insurance_expires_on ? `expires ${c.insurance_expires_on}` : ""}
          </dd>
        </dl>

        {c.bio ? <p className="measure whitespace-pre-line text-text-2">{c.bio}</p> : null}

        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Right to work</h2>
          {sp.rtw === "saved" ? <Notice tone="ok" title="Check recorded." /> : null}
          {sp.rtw === "invalid" ? <Notice tone="danger" title="Not recorded.">Pick how it was checked and a check date that is not in the future.</Notice> : null}
          {rtw ? (
            <p>
              <Status kind="held" /> checked {rtw.checked_on}
              {rtw.expires_on ? `, holds until ${rtw.expires_on}` : ", no expiry"}
            </p>
          ) : (
            <p className="text-text-2">{rtwHistory.length ? "The last check has expired. Record a new one." : "No check recorded yet. Approval needs one."}</p>
          )}
          {rtwHistory.length ? (
            <ul className="flex flex-col gap-1 text-text-2">
              {rtwHistory.map((r) => (
                <li key={r.id}>
                  {r.checked_on}: {RTW_METHODS.find((m) => m.id === r.method)?.label}
                  {r.reference ? `, ref ${r.reference}` : ""}
                  {r.expires_on ? `, until ${r.expires_on}` : ""}, by {r.checked_by_name}
                  {r.notes ? ` (${r.notes})` : ""}
                </li>
              ))}
            </ul>
          ) : null}
          <form action={recordRightToWork} className="flex flex-col gap-4 rounded border border-border p-4">
            <input type="hidden" name="cleanerId" value={c.user_id} />
            <Field label="How it was checked">
              {(a) => (
                <Select {...a} name="method" defaultValue="" required>
                  <option value="">Choose</option>
                  {RTW_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <div className="flex flex-wrap gap-4">
              <Field label="Date checked">{(a) => <Input {...a} type="date" name="checked_on" required className="w-48" />}</Field>
              <Field label="Holds until" hint="Leave empty if it has no expiry." optional>
                {(a) => <Input {...a} type="date" name="expires_on" className="w-48" />}
              </Field>
            </div>
            <Field label="Share code or document reference" hint="Not the document itself." optional>
              {(a) => <Input {...a} name="reference" maxLength={60} />}
            </Field>
            <Field label="Notes" optional>
              {(a) => <Textarea {...a} name="notes" rows={2} maxLength={300} />}
            </Field>
            <div>
              <Button type="submit" variant="secondary">
                Record the check
              </Button>
            </div>
          </form>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Tax details for HMRC</h2>
          {tax ? (
            <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-[auto_1fr]">
              <dt className="font-bold">Legal name</dt>
              <dd>{tax.legal_name}</dd>
              <dt className="font-bold">Date of birth</dt>
              <dd>{tax.date_of_birth}</dd>
              <dt className="font-bold">Address</dt>
              <dd>
                {tax.address_line}, {tax.postcode}
              </dd>
              <dt className="font-bold">NI number</dt>
              <dd className="font-mono">{tax.ni_number ? maskRef(tax.ni_number) : "—"}</dd>
              <dt className="font-bold">UTR</dt>
              <dd className="font-mono">{tax.utr ? maskRef(tax.utr) : "—"}</dd>
              <dt className="font-bold">VAT number</dt>
              <dd className="font-mono">{tax.vat_number || "—"}</dd>
            </dl>
          ) : (
            <p className="text-text-2">Not given yet. The pro adds these on their profile page.</p>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Introductions</h2>
          <Table status={intros.length ? "ready" : "empty"} loading={null} error={null} caption="This pro’s introductions" empty={<p className="text-text-2">None yet.</p>}>
            <THead>
              <tr>
                <Th>Household</Th>
                <Th>Slot</Th>
                <Th>Status</Th>
                <Th>Sent</Th>
              </tr>
            </THead>
            <TBody>
              {intros.map((i) => (
                <Tr key={i.id}>
                  <Td>
                    <Link href={`/admin/clients/${i.household_id}`}>{i.household_name}</Link>
                  </Td>
                  <Td>{slotShort({ day: i.day, window: i.window })}</Td>
                  <Td>
                    <Status kind={i.status} />
                  </Td>
                  <Td>
                    <span title={formatDateTime(i.created_at)}>{relativeTime(i.created_at)}</span>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </section>

        <section id="reviews" className="flex flex-col gap-3">
          <h2 className="text-xl">Reviews</h2>
          <p className="measure text-text-2">
            {score ? (
              <>
                <Score summary={score} />.{" "}
              </>
            ) : reviews.length ? (
              "Every review is hidden, so there is no score. "
            ) : null}
            {reviewsArePublic ? "Households see the score on the tile and the reviews on the profile." : "Reviews are kept but not shown to households yet: REVIEWS_PUBLIC is off."}
          </p>
          <p className="measure text-xs text-muted">
            Hide a review that is abusive, gives away someone&apos;s address or phone number, or is not about a visit. A low score is not a reason: leaving out honest bad reviews is what the advertising code forbids.
          </p>
          {reviews.length ? (
            <ul className="flex flex-col divide-y divide-border rounded border border-border">
              {reviews.map((r) => (
                <li key={r.id} data-review-id={r.id} className="flex flex-col gap-3 px-4 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <span className="flex flex-wrap items-center gap-3">
                      <GivenScore rating={r.rating} />
                      <ReviewStatus hidden={Boolean(r.hidden)} shown={reviewsArePublic} />
                    </span>
                    <span className="text-xs text-text-2">
                      <Link href={`/admin/clients/${r.household_id}`}>{r.household_name}</Link>, <span title={formatDateTime(r.created_at)}>{formatDate(r.created_at)}</span>
                      {r.updated_at !== r.created_at ? <span title={formatDateTime(r.updated_at)}>, changed {relativeTime(r.updated_at)}</span> : null}
                    </span>
                  </div>
                  {r.body ? <p className="measure whitespace-pre-line">{r.body}</p> : <p className="text-text-2">A score with no words.</p>}
                  {r.hidden ? (
                    <p className="text-text-2">
                      Hidden {r.hidden_at ? relativeTime(r.hidden_at) : ""}: {r.hidden_reason}
                      {r.hidden_at && r.updated_at > r.hidden_at ? " The household has changed it since; read it again." : ""}
                    </p>
                  ) : r.hidden_at ? (
                    <p className="text-text-2">
                      Shown again. It was hidden {relativeTime(r.hidden_at)}: {r.hidden_reason}
                    </p>
                  ) : null}
                  <HideReviewForm reviewId={r.id} hidden={Boolean(r.hidden)} reviewer={r.household_name} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-text-2">None yet. A household can leave one once a visit with {c.name.split(" ")[0]} is paid for.</p>
          )}
        </section>
      </article>

      <aside className="flex h-fit flex-col gap-4 rounded border border-border bg-surface p-6">
        <h2 className="text-xl">Decision</h2>
        <p className="text-text-2">Approve only after seeing ID, the DBS certificate and the insurance schedule in person.</p>
        <form action={decideCleaner} className="flex flex-col gap-4">
          <input type="hidden" name="cleanerId" value={c.user_id} />
          <Field label="Reason" hint="Shown to the pro for pause and reject. Keep it plain." optional>
            {(a) => <Textarea {...a} name="reason" rows={3} maxLength={300} />}
          </Field>
          <div className="flex flex-col gap-2">
            {c.status !== "approved" ? (
              docsHeld ? (
                <Button type="submit" name="decision" value="approved">
                  Approve
                </Button>
              ) : (
                <Button type="submit" name="decision" value="approved" disabled disabledReason="Both documents must be marked as held, and a right-to-work check recorded, before approval">
                  Approve
                </Button>
              )
            ) : null}
            {c.status === "approved" ? (
              <Button type="submit" name="decision" value="paused" variant="secondary">
                Pause
              </Button>
            ) : null}
            {c.status === "paused" ? (
              docsHeld ? (
                <Button type="submit" name="decision" value="approved" variant="secondary">
                  Lift the pause
                </Button>
              ) : (
                <Button type="submit" name="decision" value="approved" variant="secondary" disabled disabledReason="Both documents must be marked as held, and a right-to-work check recorded">
                  Lift the pause
                </Button>
              )
            ) : null}
            {c.status !== "rejected" ? (
              <Button type="submit" name="decision" value="rejected" variant="danger">
                Reject
              </Button>
            ) : (
              <Button type="submit" name="decision" value="pending" variant="secondary">
                Put back in the queue
              </Button>
            )}
          </div>
          {!docsHeld && c.status !== "approved" ? <p className="text-xs text-muted">Both documents must be marked as held, and a right-to-work check recorded, before approval.</p> : null}
          {c.status !== "rejected" && regulars > 0 ? (
            <p className="text-xs text-muted">
              Rejecting ends their {regulars === 1 ? "regular arrangement" : `${regulars} regular arrangements`} and emails the {regulars === 1 ? "household" : "households"}. Pausing does not.
            </p>
          ) : null}
        </form>
      </aside>
    </div>
  );
}
