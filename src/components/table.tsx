import Link from "next/link";
import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { IconChevronDown } from "./icons";

export type TableStatus = "ready" | "loading" | "empty" | "error";

type TableProps = {
  /** Which branch to render. The three nodes are required so a surface cannot ship without them. */
  status: TableStatus;
  loading: ReactNode;
  empty: ReactNode;
  error: ReactNode;
  caption?: string;
  sticky?: boolean;
  compact?: boolean;
  className?: string;
  children: ReactNode;
};

/** Real <table> markup. Numbers right-aligned and tabular through <Td numeric>; empty cells render a dash through <Dash/>. */
export function Table({ status, loading, empty, error, caption, sticky = true, compact, className, children }: TableProps) {
  if (status === "loading") return <>{loading}</>;
  if (status === "empty") return <>{empty}</>;
  if (status === "error") return <>{error}</>;
  return (
    <div
      // The first column stays put while the rest scrolls sideways: on a phone a row scrolled to its last columns
      // otherwise showed neither whose row it was.
      className={cn(
        "w-full overflow-x-auto [&_td:first-child]:sticky [&_td:first-child]:left-0 [&_td:first-child]:z-[1] [&_td:first-child]:bg-inherit [&_th:first-child]:sticky [&_th:first-child]:left-0 [&_th:first-child]:z-[1] [&_th:first-child]:bg-bg max-md:[&_td:first-child]:max-w-[45vw]",
        className,
      )}
      data-density={compact ? "compact" : undefined}
      data-sticky={sticky || undefined}
      // It scrolls sideways on a phone, so the keyboard has to be able to land on it to scroll it.
      tabIndex={0}
      role="region"
      aria-label={caption ?? "Table"}
    >
      <table className="w-full leading-table">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="sticky top-0 z-sticky border-b-2 border-border-strong bg-bg text-xs tracking-label text-text-2">{children}</thead>;
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-border">{children}</tbody>;
}

export function Tr({ children, className, highlight }: { children: ReactNode; className?: string; highlight?: boolean }) {
  // A colour of its own on every row, for the pinned first cell to inherit: see-through, it would show the cells sliding under it.
  return <tr className={cn("row-h", highlight ? "bg-accent-tint" : "bg-bg", className)}>{children}</tr>;
}

type ThProps = ThHTMLAttributes<HTMLTableCellElement> & {
  numeric?: boolean;
  /** When set, the header is a link that sorts: href carries the sort param; `dir` marks the active direction. */
  sortHref?: string;
  dir?: "asc" | "desc";
};

export function Th({ numeric, sortHref, dir, className, children, ...rest }: ThProps) {
  const content = sortHref ? (
    <Link href={sortHref} className="inline-flex min-h-6 min-w-6 items-center gap-1 text-text-2 no-underline hover:text-text hover:no-underline">
      {children}
      {dir ? <IconChevronDown size={14} className={cn("transition-transform dur-fast", dir === "asc" && "rotate-180")} aria-hidden /> : null}
    </Link>
  ) : (
    children
  );
  return (
    <th
      scope="col"
      aria-sort={dir ? (dir === "asc" ? "ascending" : "descending") : undefined}
      className={cn("cell-px row-h whitespace-nowrap font-bold", numeric && "text-right", className)}
      {...rest}
    >
      {content}
    </th>
  );
}

export function Td({ numeric, className, children, ...rest }: TdHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <td className={cn("cell-px align-middle", numeric && "tnum text-right", className)} {...rest}>
      {children}
    </td>
  );
}

/** Absent is not zero and not failed. */
export function Dash() {
  return (
    <span className="text-muted">
      <span aria-hidden>—</span>
      <span className="sr-only">none</span>
    </span>
  );
}
