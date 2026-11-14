import type { Metadata } from "next";
import Link from "next/link";
import { IconInfoCircle } from "@/components/icons";
import { ServiceIcon } from "@/components/service-icon";
import { getPublishedPosts, readingMinutes } from "@/features/blog/queries";
import { BRAND } from "@/lib/brand";
import { pageMeta } from "@/lib/seo";
import { serviceById } from "@/lib/services";

export const metadata: Metadata = pageMeta({
  title: "Home cleaning and repair guides for Birmingham",
  description: `Straight answers about home cleaning, repairs and gardening in Birmingham, Sutton Coldfield and Solihull: prices, checks and what to expect, from ${BRAND.name}.`,
  path: "/blog",
});

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

export default async function BlogIndex() {
  const posts = await getPublishedPosts();
  return (
    <main id="main" className="gutter mx-auto flex w-full max-w-4xl flex-col gap-10 py-16">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl">Guides</h1>
        <p className="measure text-lg text-text-2">What things cost, what the checks mean and what to expect, for households and for the pros who work for them. Written by the person running {BRAND.name}.</p>
      </header>
      {posts.length ? (
        <ul className="flex flex-col divide-y divide-border border-y border-border">
          {posts.map((p) => (
            <li key={p.id}>
              <Link href={`/blog/${p.slug}`} className="flex gap-5 py-6 text-text no-underline hover:no-underline">
                <span className="hidden size-12 shrink-0 items-center justify-center rounded-full bg-surface-3 text-text-2 sm:flex">
                  {p.service ? <ServiceIcon id={p.service} size={24} /> : <IconInfoCircle size={24} stroke={1.5} aria-hidden />}
                </span>
                <span className="flex flex-col gap-2">
                  <span className="text-xl font-bold leading-tight hover:underline">{p.title}</span>
                  <span className="text-text-2">{p.excerpt}</span>
                  <span className="text-xs text-muted">
                    {p.published_at ? dateFmt.format(new Date(p.published_at)) : ""} · {readingMinutes(p.body)} min read{p.service ? ` · ${serviceById(p.service).name}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-text-2">The first guides are on their way.</p>
      )}
    </main>
  );
}
