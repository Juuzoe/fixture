import { Button } from "@/components/button";
import { ChoiceTile, Field, Select } from "@/components/field";
import { SlotGrid } from "@/components/slot-grid";
import { formatPence } from "@/lib/money";
import { hoursOptions, rateOptions, type Service } from "@/lib/services";
import { frequencyChoice, hoursLabel, type Frequency, type Slot } from "@/lib/slots";

/**
 * The filter rail. A plain GET form, so the URL is the state: refresh and back both work and nothing needs
 * JavaScript. Its questions mirror what the ask form asks, in the same order.
 */
export function FindFilters({
  service,
  slots,
  hours,
  frequency,
  maxRatePence,
  district,
  postcode,
}: {
  service: Service;
  slots: Slot[];
  hours: number;
  frequency: Frequency;
  maxRatePence?: number;
  district: string;
  /** Someone not signed in searches by the postcode in the URL, so it goes along with every change. */
  postcode?: string;
}) {
  return (
    <form method="get" action="/find" className="flex flex-col gap-6">
      <input type="hidden" name="service" value={service.id} />
      {postcode ? <input type="hidden" name="postcode" value={postcode} /> : null}
      <SlotGrid selected={slots} legend={`When, in ${district}?`} hint={`Only ${service.pros} free in a ticked window appear.`} compact />
      <Field label="Hours per visit">
        {(a) => (
          <Select {...a} name="hours" defaultValue={String(hours)}>
            {hoursOptions(service).map((h) => (
              <option key={h} value={h}>
                {hoursLabel(h)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {service.frequencies.length > 1 ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="font-bold">How often</legend>
          <div className="grid grid-cols-2 gap-2">
            {service.frequencies.map((f) => (
              <ChoiceTile key={f} type="radio" name="frequency" value={f} label={frequencyChoice(f)} defaultChecked={frequency === f} />
            ))}
          </div>
        </fieldset>
      ) : (
        <input type="hidden" name="frequency" value={service.frequencies[0]} />
      )}
      <Field label="Highest rate a pro charges" hint="Their own rate an hour. Fixture’s fee is added on top.">
        {(a) => (
          <Select {...a} name="max" defaultValue={maxRatePence ? String(maxRatePence) : ""}>
            <option value="">Any</option>
            {rateOptions(service).map((p) => (
              <option key={p} value={p}>
                {formatPence(p)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div>
        <Button type="submit" variant="outline">
          Show {service.pros}
        </Button>
      </div>
    </form>
  );
}
