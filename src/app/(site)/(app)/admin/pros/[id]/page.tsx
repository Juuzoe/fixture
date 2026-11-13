import type { Metadata } from "next";
import { serviceById } from "@/lib/services";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { photoUrl } from "@/lib/photos";
import { Button } from "@/components/button";
import { Notice } from "@/components/feedback";
import { Field, Textarea } from "@/components/field";
import { Status } from "@/components/status";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { decideCleaner, getCleanerProfile } from "@/features/cleaners";
import { listForCleaner } from "@/features/introductions";
import { formatDate, formatDateTime, relativeTime } from "@/lib/dates";
import { districtLabel } from "@/lib/districts";
import { formatPence } from "@/lib/money";
import { sortDistricts } from "@/lib/postcode";
import { DAYS, slotShort, WINDOWS } from "@/lib/slots";
import { requireAdmin } from "@/server/auth/session";

export const metadata: Metadata = { title: "Vet a pro" };

export default async function AdminPro({ params, searchParams }: PageProps<"/admin/pros/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/pros/${id}`);
  const c = getCleanerProfile(id);
  if (!c) notFound();
  const sp = await searchParams;
  const intros = listForCleaner(id);
  const docsHeld = c.dbs_status === "held" && c.insurance_status === "held";

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <article className="flex flex-col gap-8">
        <header className="flex items-start gap-4">
          <Avatar name={c.name} src={photoUrl(c.user_id, c.photo_version)} size="xl" />
          <div className="flex flex-col gap-1">
            <p className="text-xs tracking-label text-text-2">
              <Link href="/admin/pros">Pros</Link>
            </p>
            <h1 className="text-3xl">{c.name}</h1>
            <p className="text-text-2">{c.headline || "No headline yet"}</p>
            <div className="flex flex-wrap items-center gap-3 text-text-2">
              <Status kind={c.status === "pending" ? "vetting" : c.status} />
              {c.status_changed_at ? <span title={formatDateTime(c.status_changed_at)}>since {relativeTime(c.status_changed_at)}</span> : null}
              {c.status_reason ? <span>{c.status_reason}</span> : null}
            </div>
          </div>
        </header>

        {sp.decided ? <Notice tone="ok" title={`Marked ${sp.decided}.`}>{sp.decided === "approved" ? "Households in their districts can see them now." : "Households cannot see them until this changes."}</Notice> : null}
        {sp.blocked ? <Notice tone="danger" title="Not approved: documents missing.">Approval needs both a Basic DBS and liability insurance marked as held, after you have seen the originals.</Notice> : null}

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
                <Button type="submit" name="decision" value="approved" disabled disabledReason="Both documents must be marked as held before approval">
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
                <Button type="submit" name="decision" value="approved" variant="secondary" disabled disabledReason="Both documents must be marked as held">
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
          {!docsHeld && c.status !== "approved" ? <p className="text-xs text-muted">Both documents must be marked as held before approval.</p> : null}
        </form>
      </aside>
    </div>
  );
}
