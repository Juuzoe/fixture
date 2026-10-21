import Link from "next/link";
import { cn } from "@/lib/cn";
import { SERVICES, type ServiceId } from "@/lib/services";
import { ServiceIcon } from "./service-icon";

/** The strip of trades along the top of a list: one icon tab per service, the current one underlined in marigold. */
export function ServiceTabs({ active, hrefFor, label = "Services" }: { active: ServiceId; hrefFor: (id: ServiceId) => string; label?: string }) {
  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <ul className="flex min-w-max gap-1 border-b border-border">
        {SERVICES.map((s) => {
          const on = s.id === active;
          return (
            <li key={s.id}>
              <Link
                href={hrefFor(s.id)}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex w-24 flex-col items-center gap-1 border-b-2 px-2 pb-3 pt-2 text-center text-xs text-text no-underline transition-colors dur-fast hover:no-underline",
                  on ? "border-accent font-bold" : "border-transparent text-text-2 hover:border-border-strong hover:text-text",
                )}
              >
                <ServiceIcon id={s.id} size={28} />
                {s.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
