import { IconBrandApple, IconBrandGoogle } from "@/components/icons";
import { Button } from "@/components/button";
import type { ProviderOption } from "@/server/auth/providers";

const ICONS = { google: IconBrandGoogle, apple: IconBrandApple } as const;

type Props = {
  providers: ProviderOption[];
  role?: "household" | "cleaner";
  next?: string;
  slots?: string;
  /** What follows the provider's name, when the button also chooses the role: ", I need help at home". */
  suffix?: string;
};

/**
 * One button per provider. A ready one is a plain link, not a form: the whole exchange is redirects handled by its
 * route. One that is not set up is a greyed-out button that says so, shown only while placeholders are on.
 */
export function ProviderButtons({ providers, role, next, slots, suffix = "" }: Props) {
  if (!providers.length) return null;
  const params = new URLSearchParams();
  if (role) params.set("role", role);
  if (next) params.set("next", next);
  if (slots) params.set("slots", slots);
  const query = params.size ? `?${params}` : "";
  return (
    <div className="flex flex-col gap-3">
      {providers.map((p) => {
        const Icon = ICONS[p.id];
        const label = `Continue with ${p.name}${suffix}`;
        return p.ready ? (
          <a
            key={p.id}
            href={`/api/auth/${p.id}/start${query}`}
            className="inline-flex min-h-11 w-full items-center justify-center gap-3 rounded-full border border-border-strong bg-surface px-4 font-bold text-text no-underline transition-colors dur-fast hover:border-text hover:no-underline"
          >
            <Icon size={20} aria-hidden />
            {label}
          </a>
        ) : (
          <Button key={p.id} variant="outline" disabled disabledReason={`${p.name} sign-in is not set up yet.`} icon={<Icon size={20} aria-hidden />} className="w-full">
            {label}
          </Button>
        );
      })}
    </div>
  );
}

/** Said once under the buttons while any of them is a placeholder. */
export function PlaceholderNote({ providers }: { providers: ProviderOption[] }) {
  const waiting = providers.filter((p) => !p.ready).map((p) => p.name);
  if (!waiting.length) return null;
  return (
    <p className="text-xs text-muted">
      {waiting.join(" and ")} sign-in {waiting.length === 1 ? "is" : "are"} not set up yet. The greyed-out {waiting.length === 1 ? "button shows" : "buttons show"} where {waiting.length === 1 ? "it" : "they"} will be, and {waiting.length === 1 ? "is" : "are"} hidden on the live site until the keys are in.
    </p>
  );
}

export function OrDivider() {
  return <p className="flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</p>;
}
