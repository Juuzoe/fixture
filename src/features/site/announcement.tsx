import config from "@payload-config";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { getPayload } from "payload";

/** The admin's Site settings, cached until they change (the global's afterChange hook). */
async function announcement(): Promise<{ text: string; link: string | null; linkLabel: string | null } | null> {
  "use cache";
  cacheLife("days");
  cacheTag("site-settings");
  const payload = await getPayload({ config });
  const s = await payload.findGlobal({ slug: "site-settings", depth: 0 });
  const a = s.announcement;
  return a?.show && a.text ? { text: a.text, link: a.link || null, linkLabel: a.linkLabel || null } : null;
}

/** One line above the public header, written in the admin (Settings, Site settings). Nothing when it is off. */
export async function AnnouncementBar() {
  const a = await announcement();
  if (!a) return null;
  return (
    <div className="gutter border-b border-border bg-accent-tint py-2 text-center text-xs text-text">
      {a.text}
      {a.link ? (
        <>
          {" "}
          {a.link.startsWith("/") ? <Link href={a.link}>{a.linkLabel || "More"}</Link> : <a href={a.link}>{a.linkLabel || "More"}</a>}
        </>
      ) : null}
    </div>
  );
}
