import Link from "next/link";
import { cn } from "@/lib/cn";

/** One headline number with its label and a line of context. A number this size is the chart; no plot needed. */
export function StatTile({ label, value, sub, href, tone }: { label: string; value: string; sub?: string; href?: string; tone?: "warn" }) {
  const body = (
    <>
      <span className="text-xs font-bold text-text-2">{label}</span>
      <span className="text-3xl font-bold leading-tight tnum">{value}</span>
      {sub ? <span className={cn("text-xs", tone === "warn" ? "font-bold text-warn" : "text-text-2")}>{sub}</span> : null}
    </>
  );
  const cls = "flex flex-col gap-1 rounded border border-border bg-surface p-4";
  return href ? (
    <Link href={href} className={cn(cls, "text-text no-underline transition-colors dur-fast hover:border-text hover:no-underline")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
