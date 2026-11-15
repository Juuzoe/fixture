import Link from "next/link";
import { Fragment } from "react";
import { IconChevronRight } from "@/components/icons";

export type Trail = Array<[name: string, path: string]>;

/**
 * The trail above a page's heading, from the same [name, path] pairs its JSON-LD gets (breadcrumbs() in
 * src/lib/structured-data.ts), so the two cannot disagree. The last pair is the page itself: shown as text, or left
 * out with `hideCurrent` where the heading below already says it.
 */
export function Breadcrumbs({ trail, hideCurrent = false }: { trail: Trail; hideCurrent?: boolean }) {
  const shown = hideCurrent ? trail.slice(0, -1) : trail;
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-text-2">
      <ol className="flex flex-wrap items-center gap-1">
        {shown.map(([name, path], i) => (
          <Fragment key={path}>
            {i > 0 ? (
              <li aria-hidden>
                <IconChevronRight size={14} />
              </li>
            ) : null}
            {/* Padded to 24px tall: a link on its own, not in a sentence, has to be a target a thumb can hit. */}
            <li>{i < trail.length - 1 ? <Link href={path} className="inline-block py-1">{name}</Link> : name}</li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
