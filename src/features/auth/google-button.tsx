import { IconBrandGoogle } from "@tabler/icons-react";

/** A plain link, not a form: the whole exchange is redirects handled by the route. Rendered only when Google is configured. */
export function GoogleButton({ role, next, slots, label }: { role?: "household" | "cleaner"; next?: string; slots?: string; label: string }) {
  const params = new URLSearchParams();
  if (role) params.set("role", role);
  if (next) params.set("next", next);
  if (slots) params.set("slots", slots);
  const query = params.size ? `?${params}` : "";
  return (
    <a
      href={`/api/auth/google/start${query}`}
      className="inline-flex min-h-11 w-full items-center justify-center gap-3 rounded border border-border-strong bg-surface px-4 font-bold text-text hover:border-text"
    >
      <IconBrandGoogle size={20} aria-hidden />
      {label}
    </a>
  );
}

export function OrDivider() {
  return <p className="flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</p>;
}
