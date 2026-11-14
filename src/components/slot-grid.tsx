import { cn } from "@/lib/cn";
import { DAYS, WINDOWS, slotKey, type Slot } from "@/lib/slots";
import { Tick } from "./tick";

/**
 * Seven days by three windows. Each cell is a real checkbox named "slots" with value "2am", so a plain form submit carries it.
 * On a phone each window's name sits on its own line above its seven cells: beside them it took 74px and left cells
 * about 30px wide. Same table and same inputs; every checkbox carries its own day and window in its label.
 */
export function SlotGrid({
  name = "slots",
  selected,
  available,
  legend,
  hint,
  compact,
  className,
}: {
  name?: string;
  selected: Slot[];
  /** When given, cells outside this set are disabled and marked: the cleaner is not free then. */
  available?: Slot[];
  legend: string;
  hint?: string;
  compact?: boolean;
  className?: string;
}) {
  const picked = new Set(selected.map(slotKey));
  const open = available ? new Set(available.map(slotKey)) : null;
  return (
    <fieldset className={cn("flex flex-col gap-2", className)}>
      <legend className="font-bold">{legend}</legend>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1 text-xs max-sm:block">
          <thead className="max-sm:block">
            <tr className="max-sm:grid max-sm:grid-cols-7 max-sm:gap-1">
              <th scope="col" className="sr-only">
                Window
              </th>
              {DAYS.map((d) => (
                <th key={d.n} scope="col" className="w-1/8 pb-1 text-center font-bold text-text-2 max-sm:w-auto">
                  <abbr title={d.long} className="no-underline">
                    {d.short}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="max-sm:flex max-sm:flex-col max-sm:gap-2">
            {WINDOWS.map((w) => (
              <tr key={w.id} className="max-sm:grid max-sm:grid-cols-7 max-sm:gap-1">
                <th scope="row" className="whitespace-nowrap pr-2 text-left font-bold max-sm:col-span-7 max-sm:flex max-sm:items-baseline max-sm:gap-2 max-sm:pr-0 max-sm:pt-1">
                  {w.label}
                  <span className="block font-normal text-muted max-sm:inline">{w.clock}</span>
                </th>
                {DAYS.map((d) => {
                  const s: Slot = { day: d.n, window: w.id };
                  const k = slotKey(s);
                  const disabled = open ? !open.has(k) : false;
                  return (
                    <td key={k} className="p-0">
                      <label
                        className={cn(
                          "flex cursor-pointer items-center justify-center rounded border border-border-control bg-surface transition-[background-color,border-color] dur-fast",
                          compact ? "h-11 lg:h-9" : "h-11",
                          "hover:bg-surface-2 has-checked:border-2 has-checked:border-text has-checked:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-focus has-focus-visible:outline-offset-2",
                          disabled && "cursor-not-allowed border-dashed bg-bg opacity-50 hover:bg-bg",
                        )}
                      >
                        <input
                          type="checkbox"
                          name={name}
                          value={k}
                          defaultChecked={picked.has(k)}
                          disabled={disabled}
                          className="peer sr-only"
                          aria-label={`${d.long} ${w.label.toLowerCase()}, ${w.clock}${disabled ? ", not available" : ""}`}
                        />
                        <span className="pop hidden peer-checked:inline-block" aria-hidden>
                          <Tick size={18} />
                        </span>
                      </label>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </fieldset>
  );
}
