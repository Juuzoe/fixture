import Link from "next/link";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { IconAlertTriangle, IconInfoCircle } from "./icons";
import { Tick } from "./tick";

type Tone = "info" | "ok" | "warn" | "danger";

const TONES: Record<Tone, string> = {
  info: "border-border bg-surface-2 text-text",
  ok: "border-ok/30 bg-ok-tint text-text",
  warn: "border-warn/30 bg-warn-tint text-text",
  danger: "border-danger/30 bg-danger-tint text-text",
};

/** App-wide or section-wide state. Not for errors the user must fix at a field, which belong under the field. */
export function Notice({ tone = "info", title, children, className }: { tone?: Tone; title?: string; children?: ReactNode; className?: string }) {
  const Icon = tone === "ok" ? Tick : tone === "info" ? IconInfoCircle : IconAlertTriangle;
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("arrive flex gap-3 rounded border px-4 py-3", TONES[tone], className)}>
      <Icon size={20} className={cn("mt-0.5 shrink-0", tone === "ok" && "text-ok", tone === "warn" && "text-warn", tone === "danger" && "text-danger", tone === "info" && "text-text-2")} aria-hidden />
      {/* min-w-0 and wrap-anywhere: a long email address in a notice used to push a phone's page sideways. */}
      <div className="flex min-w-0 flex-col gap-1 wrap-anywhere">
        {title ? <p className="font-bold">{title}</p> : null}
        {children ? <div className="text-text-2">{children}</div> : null}
      </div>
    </div>
  );
}

/** The four-part error: what failed, why, what to do, and the detail kept quiet. */
export function InlineError({ what, why, action, detail }: { what: string; why?: string; action?: ReactNode; detail?: string }) {
  return (
    <div role="alert" className="flex gap-3 rounded border border-danger/30 bg-danger-tint px-4 py-3">
      <IconAlertTriangle size={20} className="mt-0.5 shrink-0 text-danger" aria-hidden />
      <div className="flex min-w-0 flex-col gap-1 wrap-anywhere">
        <p className="font-bold">{what}</p>
        {why ? <p className="text-text-2">{why}</p> : null}
        {action ? <div className="pt-1">{action}</div> : null}
        {detail ? (
          <details className="text-xs text-muted">
            <summary className="cursor-pointer">Detail</summary>
            <code className="block pt-1">{detail}</code>
          </details>
        ) : null}
      </div>
    </div>
  );
}

/** First run: what this is for, what makes it appear, one action. */
export function EmptyState({ title, children, action, secondary }: { title: string; children?: ReactNode; action?: ReactNode; secondary?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded border border-dashed border-border-strong bg-surface px-6 py-8">
      <h2 className="text-xl">{title}</h2>
      {children ? <div className="measure text-text-2">{children}</div> : null}
      {action ? <div className="pt-2">{action}</div> : null}
      {secondary ? <div className="text-xs">{secondary}</div> : null}
    </div>
  );
}

/** Filtered to zero: name the filters, give the unfiltered count, offer the way out. */
export function NoMatches({ what, filters, total, clearHref, children }: { what: string; filters: string[]; total: number; clearHref: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded border border-border bg-surface px-6 py-8">
      <h2 className="text-xl">No {what} match these filters.</h2>
      {filters.length ? <p className="text-text-2">{filters.join(" · ")}</p> : null}
      <p className="text-text-2">
        <span className="tnum">{total}</span> {what} without filters.
      </p>
      {children}
      <Link href={clearHref} className="font-bold">
        Clear filters
      </Link>
    </div>
  );
}

export function Forbidden({ requiredRole, backHref = "/home" }: { requiredRole: "household" | "cleaner" | "admin"; backHref?: string }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded border border-border bg-surface px-6 py-8">
      <h1 className="text-xl">This page is for {requiredRole === "admin" ? "the Fixture admin" : `${requiredRole === "cleaner" ? "pro" : requiredRole}s`}.</h1>
      <p className="measure text-text-2">You are signed in with a different kind of account. If you should be able to see this, write to {BRAND.supportEmail} and say which page.</p>
      <Link href={backHref} className="font-bold">
        Back to your home
      </Link>
    </div>
  );
}

export function NotFoundBlock({ what, parentHref, parentLabel }: { what: string; parentHref: string; parentLabel: string }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded border border-border bg-surface px-6 py-8">
      <h1 className="text-xl">That {what} does not exist.</h1>
      <p className="measure text-text-2">It may have been removed, or the link may be wrong.</p>
      <Link href={parentHref} className="font-bold">
        {parentLabel}
      </Link>
    </div>
  );
}
