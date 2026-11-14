import { cn } from "@/lib/cn";
import { DAYS, WINDOWS, slotKey, type Slot } from "@/lib/slots";
import { Tick } from "./tick";

/** Seven days by three windows. Each cell is a real checkbox named "slots" with value "2am", so a plain form submit carries it. */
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
        <table className="w-full border-separate border-spacing-1 text-xs">
          <thead>
            <tr>
              <th scope="col" className="sr-only">
                Window
              </th>
              {DAYS.map((d) => (
                <th key={d.n} scope="col" className="w-1/8 pb-1 text-center font-bold text-text-2">
                  <abbr title={d.long} className="no-underline">
                    {d.short}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {WINDOWS.map((w) => (
              <tr key={w.id}>
                <th scope="row" className="whitespace-nowrap pr-2 text-left font-bold">
                  {w.label}
                  <span className="block font-normal text-muted">{w.clock}</span>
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
                          compact ? "h-9" : "h-11",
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
