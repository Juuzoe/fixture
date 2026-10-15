import { ChoiceTile, Field, Input } from "./field";
import { DISTRICT_GROUPS, LAUNCH_DISTRICTS } from "@/lib/districts";

/** Launch districts as named tiles, plus a line for any other district typed by hand. */
export function DistrictPicker({
  selected,
  otherDefault,
  error,
}: {
  selected: string[];
  /** Comma-separated districts outside the launch list, echoed back on a failed submit. */
  otherDefault?: string;
  error?: string;
}) {
  const picked = new Set(selected);
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="font-bold">Districts you cover</legend>
      <p className="text-xs text-muted">Pick every district you will travel to. Households only see you in the ones you tick.</p>
      {DISTRICT_GROUPS.map((group) => (
        <div key={group} className="flex flex-col gap-2">
          <p className="text-xs tracking-label text-text-2">{group}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
            {LAUNCH_DISTRICTS.filter((d) => d.group === group).map((d) => (
              <ChoiceTile key={d.code} type="checkbox" name="districts" value={d.code} label={<span className="font-mono">{d.code}</span>} detail={d.name} defaultChecked={picked.has(d.code)} />
            ))}
          </div>
        </div>
      ))}
      <Field label="Other districts" hint="Any other postcode district, separated by commas: B45, WS9." optional error={error}>
        {(a) => <Input {...a} name="districts_other" className="w-72 font-mono uppercase" defaultValue={otherDefault ?? ""} />}
      </Field>
    </fieldset>
  );
}
