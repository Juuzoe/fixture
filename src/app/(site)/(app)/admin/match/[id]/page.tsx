import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/button";
import { EmptyState, Notice } from "@/components/feedback";
import { ChoiceTile, Field, Select } from "@/components/field";
import { SlotGrid } from "@/components/slot-grid";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { listApprovedCleaners, rankCleaners, toMatchCleaner } from "@/features/cleaners";
import { getHouseholdWithUser } from "@/features/households";
import { introduceFromBoard, listForHousehold } from "@/features/introductions";
import { districtLabel } from "@/lib/districts";
import { formatPence } from "@/lib/money";
import { hoursOptions, parseServiceParam, SERVICES } from "@/lib/services";
import { frequencyChoice, frequencyLabel, hoursLabel, parseSlotsParam, slotKey, slotShort, slotsToParam, type Frequency } from "@/lib/slots";
import { countRecentCovers } from "@/features/visits";
import { requireAdmin } from "@/server/auth/session";

export const metadata: Metadata = { title: "Match" };

/** The board. The named exception: compact density, because the admin reads forty rows here and nowhere else. */
export default async function MatchBoard({ params, searchParams }: PageProps<"/admin/match/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/match/${id}`);
  const h = getHouseholdWithUser(id);
  if (!h) notFound();
  const sp = await searchParams;
  const slotsFromUrl = parseSlotsParam(sp.slots);
  const slots = slotsFromUrl.length ? slotsFromUrl : h.slots;
  const service = parseServiceParam(sp.service);
  const askedHours = Number(sp.hours);
  const hours = hoursOptions(service).includes(askedHours) ? askedHours : service.id === "cleaning" ? h.hours : service.hours.default;
  const askedFrequency = String(sp.frequency ?? "") as Frequency;
  const frequency: Frequency = service.frequencies.includes(askedFrequency)
    ? askedFrequency
    : service.frequencies.includes(h.frequency)
      ? h.frequency
      : service.defaultFrequency;
  const relaxed = sp.relaxed === "1";
  const covers = countRecentCovers();
  const approved = listApprovedCleaners().map((p) => toMatchCleaner(p, covers));
  const matches = rankCleaners({ service: service.id, district: h.district, slots, hours, frequency }, approved, { relaxed });
  const existing = listForHousehold(id).filter((i) => i.service === service.id && (i.status === "requested" || i.status === "accepted"));
  const openWith = new Map(existing.map((i) => [i.cleaner_id, i]));
  const toggleRelaxedHref = `/admin/match/${id}?${new URLSearchParams({ service: service.id, slots: slotsToParam(slots), hours: String(hours), frequency, ...(relaxed ? {} : { relaxed: "1" }) })}`;

  return (
    <div className="flex flex-col gap-6" data-density="compact">
      <header className="flex flex-col gap-1">
        <p className="text-xs tracking-label text-text-2">
          <Link href={`/admin/clients/${id}`}>{h.name}</Link>
        </p>
        <h1 className="text-3xl">Match {h.name.split(" ")[0]} in {districtLabel(h.district)}</h1>
        <p className="text-text-2">
          {h.slots.length ? `Usual slots: ${h.slots.map(slotShort).join(", ")}.` : "No slots set on their profile; pick some below."} {service.name}, {hoursLabel(hours)}, {frequencyLabel(frequency)}.
        </p>
      </header>

      {sp.introduced ? (
        <Notice tone="ok" title="Introduction sent.">
          The pro is asked to accept. <Link href={`/introductions/${sp.introduced}`}>Open it</Link>.
        </Notice>
      ) : null}
      {sp.already ? (
        <Notice tone="info" title="Already open with that pro for this service.">
          <Link href={`/introductions/${sp.already}`}>Open the existing introduction</Link>.
        </Notice>
      ) : null}

      <form method="get" action={`/admin/match/${id}`} className="flex flex-col gap-4 rounded border border-border bg-surface p-4">
        <SlotGrid selected={slots} legend="Slots to match on" compact />
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Service" className="w-56">
            {(a) => (
              <Select {...a} name="service" defaultValue={service.id}>
                {SERVICES.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Hours" className="w-32">
            {(a) => (
              <Select {...a} name="hours" defaultValue={String(hours)}>
                {hoursOptions(service).map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <fieldset className="flex flex-col gap-1">
            <legend className="font-bold">Frequency</legend>
            <div className="flex flex-wrap gap-2">
              {service.frequencies.map((f) => (
                <ChoiceTile key={f} type="radio" name="frequency" value={f} label={frequencyChoice(f)} defaultChecked={frequency === f} />
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 pb-3">
            <input type="checkbox" name="relaxed" value="1" defaultChecked={relaxed} className="size-5 accent-accent" />
            Also show same-day and nearby pros
          </label>
          <Button type="submit" variant="secondary">
            Rank
          </Button>
        </div>
      </form>

      <Table
        status={matches.length ? "ready" : "empty"}
        loading={null}
        error={null}
        compact
        caption="Ranked pros"
        empty={
          <EmptyState title={relaxed ? `No approved ${service.pro} works anywhere near ${h.district}.` : `No approved ${service.pro} covers ${h.district} in these slots.`}>
            {relaxed ? (
              <p>Recruit in {h.district}: the waitlist on the board shows how many others are waiting there.</p>
            ) : (
              <p>
                <Link href={toggleRelaxedHref}>Show same-day and nearby pros</Link> to see who could stretch.
              </p>
            )}
          </EmptyState>
        }
      >
        <THead>
          <tr>
            <Th numeric>Score</Th>
            <Th>Pro</Th>
            <Th>Why</Th>
            <Th numeric>Cover</Th>
            <Th numeric>Avail</Th>
            <Th numeric>Exp</Th>
            <Th numeric>
              <abbr title="Took a cover visit for another pro in the last four weeks">Boost</abbr>
            </Th>
            <Th numeric>Rate</Th>
            <Th>Introduce for</Th>
          </tr>
        </THead>
        <TBody>
          {matches.map((m) => {
            const open = openWith.get(m.cleaner.id);
            const candidate = m.exactSlots[0] ?? m.sameDaySlots[0];
            return (
              <Tr key={m.cleaner.id} highlight={Boolean(open)}>
                <Td numeric>
                  <strong>{m.score}</strong>
                </Td>
                <Td>
                  <Link href={`/admin/pros/${m.cleaner.id}`} className="font-bold">
                    {m.cleaner.name}
                  </Link>
                  <span className="block max-w-xs truncate text-xs text-muted" title={m.cleaner.headline}>
                    {m.cleaner.headline}
                  </span>
                </Td>
                <Td className="text-xs text-text-2">{m.reasons.join(". ")}</Td>
                <Td numeric>{m.parts.coverage}</Td>
                <Td numeric>{m.parts.availability}</Td>
                <Td numeric>{m.parts.experience}</Td>
                <Td numeric>{m.parts.cover}</Td>
                <Td numeric>{formatPence(m.ratePence)}</Td>
                <Td>
                  {open ? (
                    <Link href={`/introductions/${open.id}`} className="text-xs">
                      {open.status === "accepted" ? `Already their ${service.pro}` : "Request open"}
                    </Link>
                  ) : (
                    <form action={introduceFromBoard} className="flex items-center gap-2">
                      <input type="hidden" name="householdId" value={id} />
                      <input type="hidden" name="cleanerId" value={m.cleaner.id} />
                      <input type="hidden" name="service" value={service.id} />
                      <input type="hidden" name="hours" value={hours} />
                      <input type="hidden" name="frequency" value={frequency} />
                      <select name="slot" defaultValue={candidate ? slotKey(candidate) : ""} aria-label={`Slot to introduce ${m.cleaner.name} for`} className="h-8 rounded border border-border-strong bg-surface px-2 text-xs">
                        {m.exactSlots.map((s) => (
                          <option key={slotKey(s)} value={slotKey(s)}>
                            {slotShort(s)}
                          </option>
                        ))}
                        {m.sameDaySlots.map((s) => (
                          <option key={slotKey(s)} value={slotKey(s)} disabled>
                            {slotShort(s)} (not free)
                          </option>
                        ))}
                        {!m.exactSlots.length && m.cleaner.availability.map((s) => (
                          <option key={slotKey(s)} value={slotKey(s)}>
                            {slotShort(s)} (their free slot)
                          </option>
                        ))}
                      </select>
                      <Button type="submit" size="sm">
                        Introduce
                      </Button>
                    </form>
                  )}
                </Td>
              </Tr>
            );
          })}
        </TBody>
      </Table>
    </div>
  );
}
