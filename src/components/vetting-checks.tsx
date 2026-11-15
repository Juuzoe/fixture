import { Tick } from "@/components/tick";
import { cn } from "@/lib/cn";
import { VETTING_CHECKS } from "@/lib/vetting";

/** The four things seen before a pro appears, as the landing page and each service's page list them. */
export function VettingChecks({ className }: { className?: string }) {
  return (
    <ul className={cn("grid gap-4 sm:grid-cols-2", className)}>
      {VETTING_CHECKS.map((t) => (
        <li key={t} className="flex items-start gap-3 rounded border border-border p-4">
          <Tick size={20} className="mt-0.5 shrink-0 text-accent-ink" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}
