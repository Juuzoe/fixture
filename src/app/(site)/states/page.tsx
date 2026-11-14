import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { LinkButton } from "@/components/button";
import { EmptyState, Forbidden, InlineError, NoMatches, Notice, NotFoundBlock } from "@/components/feedback";
import { ChoiceTile, Field, Input, Select, Textarea } from "@/components/field";
import { PriceSplit } from "@/components/price";
import { quoteFee } from "@/lib/pricing";
import { Skeleton } from "@/components/skeleton";
import { Status, type StatusKind } from "@/components/status";
import { Dash, Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { Lockup, Logo, Monogram, Wordmark } from "@/components/logo";
import { Stamp } from "@/components/stamp";
import { Tick } from "@/components/tick";
import { StatesClient } from "./states-client";

const STATUSES: StatusKind[] = ["requested", "vetting", "approved", "accepted", "active", "paused", "declined", "rejected", "withdrawn", "ended", "held", "applied", "none", "scheduled", "confirmed", "unconfirmed", "paid", "cancelled", "skipped", "move-asked", "moved", "no-show", "payouts-on", "payouts-off"];

/** Every primitive in every state, on one page. Kept out of production builds. */
export default function StatesPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main id="main" className="gutter mx-auto flex w-full max-w-6xl flex-col gap-16 py-12">
      <header className="flex flex-col gap-2">
        <Logo capHeight={18} />
        <h1 className="text-3xl">Primitives, every state</h1>
        <p className="text-text-2">The regression page. If a state is missing here, it is missing everywhere.</p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl">Signature</h2>
        <div className="flex flex-wrap items-center gap-6">
          <Lockup capHeight={40} />
          <Monogram size={48} />
          <Monogram size={32} tone="ink" />
          <Monogram size={16} />
          <span className="rounded bg-text p-3 text-bg">
            <Wordmark capHeight={20} />
          </span>
          <Stamp />
          <Tick size={24} className="text-text" />
          <Status kind="approved" />
          <ul className="list-none">
            <li className="flex items-center gap-2">
              <Tick size={18} className="text-accent-ink" /> As a bullet
            </li>
          </ul>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl">Button</h2>
        <StatesClient />
        <div className="flex flex-wrap items-center gap-3">
          <LinkButton href="#">Link as button</LinkButton>
          <LinkButton href="#" variant="secondary" size="sm">
            Small secondary link
          </LinkButton>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl">Field, input, select, textarea, choice</h2>
        <div className="grid max-w-3xl gap-6 md:grid-cols-2">
          <Field label="Default" hint="A hint shown before failure.">
            {(a) => <Input {...a} defaultValue="Harborne" />}
          </Field>
          <Field label="With error" error="Enter your postcode so we can check who covers your street">
            {(a) => <Input {...a} defaultValue="B1" className="w-40 font-mono uppercase" />}
          </Field>
          <Field label="Disabled" hint="Set by the admin">
            {(a) => <Input {...a} defaultValue="Approved" disabled />}
          </Field>
          <Field label="Optional select" optional>
            {(a) => (
              <Select {...a} defaultValue="weekly">
                <option value="weekly">Every week</option>
                <option value="fortnightly">Every two weeks</option>
              </Select>
            )}
          </Field>
          <Field label="Textarea" className="md:col-span-2">
            {(a) => <Textarea {...a} defaultValue="Two cats, both friendly. Key under the plant pot is not a thing, we will be in." />}
          </Field>
          <fieldset className="grid grid-cols-3 gap-3 md:col-span-2">
            <ChoiceTile type="radio" name="w" value="am" label="Mornings" detail="8 to 12" defaultChecked />
            <ChoiceTile type="radio" name="w" value="pm" label="Afternoons" detail="12 to 4" />
            <ChoiceTile type="radio" name="w" value="eve" label="Evenings" detail="4 to 8" disabled />
          </fieldset>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl">Status, every kind</h2>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((k) => (
            <Status key={k} kind={k} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl">Feedback</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Notice tone="info" title="Your profile is being vetted.">
            We check ID, Basic DBS and insurance in person. Most are done in three days.
          </Notice>
          <Notice tone="ok" title="Introduction accepted.">
            {"Agnieszka’s number is now on the introduction page."}
          </Notice>
          <Notice tone="warn" title="Insurance expires in 12 days.">
            Upload the renewal or your profile pauses on the day.
          </Notice>
          <InlineError what="Could not send the introduction." why="Beata already has an open request from you." action={<LinkButton href="#" size="sm" variant="secondary">Open that request</LinkButton>} detail="ref 8f21c4 · 409" />
          <EmptyState title="You have not asked anyone yet." action={<LinkButton href="#">Find a cleaner</LinkButton>} secondary={<a href="#">or tell us your slot and we will suggest someone</a>}>
            Pick a slot and see who is free. Introductions appear here once you ask.
          </EmptyState>
          <NoMatches what="cleaners" filters={["Status: Approved", "District: B45"]} total={38} clearHref="#" />
          <Forbidden requiredRole="admin" />
          <NotFoundBlock what="cleaner" parentHref="#" parentLabel="Back to the list" />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl">Table, ready</h2>
        <Table status="ready" loading={null} empty={null} error={null} caption="Example introductions">
          <THead>
            <tr>
              <Th sortHref="#" dir="desc">
                Household
              </Th>
              <Th>Cleaner</Th>
              <Th>Slot</Th>
              <Th numeric sortHref="#">
                Rate
              </Th>
              <Th>Status</Th>
            </tr>
          </THead>
          <TBody>
            <Tr>
              <Td>Priya Chauhan</Td>
              <Td>
                <span className="inline-flex items-center gap-2">
                  <Avatar name="Agnieszka Nowak" size="sm" /> Agnieszka Nowak
                </span>
              </Td>
              <Td>Tuesday mornings</Td>
              <Td numeric>£14.50</Td>
              <Td>
                <Status kind="accepted" />
              </Td>
            </Tr>
            <Tr highlight>
              <Td>Tom Whitehouse</Td>
              <Td>
                <Dash />
              </Td>
              <Td>Thursday evenings</Td>
              <Td numeric>£16.00</Td>
              <Td>
                <Status kind="requested" />
              </Td>
            </Tr>
          </TBody>
        </Table>
        <h3 className="text-lg">Table, loading</h3>
        <Skeleton shape="table" rows={3} />
        <h3 className="text-lg">Tiles, loading</h3>
        <Skeleton shape="tiles" rows={2} />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl">Price split</h2>
        <div className="grid gap-8 md:grid-cols-2">
          <PriceSplit quote={quoteFee({ ratePence: 1450, hours: 2.5, frequency: "weekly", market: { demand: 3, supply: 3 }, proRegulars: 4 })} size="lg" animate />
          <PriceSplit quote={quoteFee({ ratePence: 1600, hours: 1, frequency: "fortnightly", market: { demand: 9, supply: 2 }, proRegulars: 0 })} frequency="fortnightly" />
        </div>
      </section>
    </main>
  );
}
