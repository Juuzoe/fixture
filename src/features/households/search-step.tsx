import Link from "next/link";
import { Button } from "@/components/button";
import { Field, Input } from "@/components/field";
import { SlotGrid } from "@/components/slot-grid";
import type { Slot } from "@/lib/slots";

/**
 * Find a pro's first step for someone not signed in: the postcode when it is not known yet, and the windows. A plain
 * GET form, so the search is the URL and nothing is saved; the account comes when they book.
 */
export function SearchStep({
  serviceId,
  pros,
  postcode,
  district,
  slots,
  carry,
  errors,
}: {
  serviceId: string;
  pros: string;
  /** Normalised when it was a postcode; otherwise what was typed, so it can be corrected. */
  postcode: string;
  /** Set once the postcode is a real one. */
  district?: string;
  slots: Slot[];
  /** Hours and how often, from the link that brought them here, kept for the list. */
  carry: Record<string, string>;
  errors: { postcode?: string; slots?: string };
}) {
  return (
    <form method="get" action="/find" className="flex max-w-2xl flex-col gap-6" noValidate>
      <input type="hidden" name="service" value={serviceId} />
      <input type="hidden" name="asked" value="1" />
      {Object.entries(carry).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {district ? (
        <>
          <input type="hidden" name="postcode" value={postcode} />
          <p className="text-xs text-text-2">
            Not in {district}? <Link href={`/find?service=${serviceId}`}>Change the postcode</Link>.
          </p>
        </>
      ) : (
        <Field label="Your postcode" hint="Pros are matched by district, the first half of it." error={errors.postcode}>
          {(a) => <Input {...a} name="postcode" autoComplete="postal-code" autoCapitalize="characters" autoCorrect="off" spellCheck={false} className="w-40 font-mono uppercase" placeholder="B15 2TT" defaultValue={postcode} required />}
        </Field>
      )}
      <div className="flex flex-col gap-2">
        <SlotGrid
          selected={slots}
          legend={district ? `When could someone come, in ${district}?` : "When could someone come?"}
          hint={`Tick every window you could do. The more you tick, the more ${pros} you see. Each booking is for one of them.`}
        />
        {errors.slots ? (
          <p role="alert" className="text-xs font-bold text-danger">
            {errors.slots}
          </p>
        ) : null}
      </div>
      <div>
        <Button type="submit">See who is free</Button>
      </div>
    </form>
  );
}
