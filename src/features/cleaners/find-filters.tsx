import { Button } from "@/components/button";
import { ChoiceTile, Field, Select } from "@/components/field";
import { SlotGrid } from "@/components/slot-grid";
import { RATE_MAX_PENCE, RATE_MIN_PENCE, RATE_STEP_PENCE } from "@/lib/brand";
import { formatPence, pricePerHourPence } from "@/lib/money";
import { HOURS_OPTIONS, type Frequency, type Slot } from "@/lib/slots";

const RATES: number[] = [];
for (let p = RATE_MIN_PENCE; p <= RATE_MAX_PENCE; p += RATE_STEP_PENCE) RATES.push(p);

/** A plain GET form. The URL is the state, so refresh and back both work and nothing needs JavaScript. */
export function FindFilters({ slots, hours, frequency, maxRatePence, district }: { slots: Slot[]; hours: number; frequency: Frequency; maxRatePence?: number; district: string }) {
  return (
    <form method="get" action="/find" className="flex flex-col gap-6 p-4">
      <SlotGrid selected={slots} legend={`When, in ${district}?`} hint="Only cleaners free in a ticked window appear." compact />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Hours per visit">
          {(a) => (
            <Select {...a} name="hours" defaultValue={String(hours)}>
              {HOURS_OPTIONS.map((h) => (
                <option key={h} value={h}>
                  {h} hours
                </option>
              ))}
            </Select>
          )}
        </Field>
        <fieldset className="flex flex-col gap-1">
          <legend className="font-bold">How often</legend>
          <div className="grid grid-cols-2 gap-2">
            <ChoiceTile type="radio" name="frequency" value="weekly" label="Weekly" defaultChecked={frequency === "weekly"} />
            <ChoiceTile type="radio" name="frequency" value="fortnightly" label="Fortnightly" defaultChecked={frequency === "fortnightly"} />
          </div>
        </fieldset>
        <Field label="Most you would pay an hour" hint="Including Fixture’s £4.00.">
          {(a) => (
            <Select {...a} name="max" defaultValue={maxRatePence ? String(maxRatePence) : ""}>
              <option value="">Any</option>
              {RATES.map((p) => (
                <option key={p} value={p}>
                  {formatPence(pricePerHourPence(p))}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <div>
        <Button type="submit" variant="secondary">
          Show cleaners
        </Button>
      </div>
    </form>
  );
}
