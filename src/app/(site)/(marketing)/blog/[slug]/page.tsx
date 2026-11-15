import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinkButton } from "@/components/button";
import { IconChevronRight } from "@/components/icons";
import { Markdown } from "@/features/blog/markdown";
import { getPublishedPost, getPublishedPosts, readingMinutes } from "@/features/blog/queries";
import { BRAND } from "@/lib/brand";
import { JsonLd } from "@/lib/json-ld";
import { OG_IMAGE, snippet } from "@/lib/seo";
import { breadcrumbs, graph, guide } from "@/lib/structured-data";
import { serviceById } from "@/lib/services";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

/**
 * Every published post is prerendered. Cache Components needs at least one sample, so a fresh database with no
 * posts offers one that renders the not-found page. Posts published later render on first visit, then stay cached.
 */
export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "first-guide" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Guide not found" };
  return {
    // A title that already names Fixture does not need the site's name after it as well.
    title: post.title.includes(BRAND.name) ? { absolute: post.title } : post.title,
    description: snippet(post.excerpt),
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url: `/blog/${post.slug}`,
      siteName: BRAND.name,
      locale: "en_GB",
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      // A guide with no picture of its own still shows one when its link is pasted: the site's.
      images: [post.cover ? { url: post.cover.url, width: post.cover.width, height: post.cover.height, alt: post.cover.alt } : OG_IMAGE],
    },
    twitter: { card: "summary_large_image", images: [post.cover?.url ?? OG_IMAGE.url] },
  };
}

export default async function BlogPost({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();
  const service = post.service ? serviceById(post.service) : null;
  const more = (await getPublishedPosts()).filter((p) => p.id !== post.id).slice(0, 3);

  return (
    <main id="main" className="gutter mx-auto flex w-full max-w-3xl flex-col gap-10 py-12">
      <JsonLd data={graph(guide(post, service?.name), breadcrumbs([["Home", "/"], ["Guides", "/blog"], [post.title, `/blog/${post.slug}`]]))} />
      <nav aria-label="Breadcrumb" className="text-xs text-text-2">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <Link href="/">Home</Link>
          </li>
          <li aria-hidden>
            <IconChevronRight size={14} />
          </li>
          <li>
            <Link href="/blog">Guides</Link>
          </li>
        </ol>
      </nav>

      <article className="flex flex-col gap-6">
        <header className="flex flex-col gap-3">
          <h1 className="text-4xl">{post.title}</h1>
          <p className="text-xl text-text-2">{post.excerpt}</p>
          <p className="text-xs text-muted">
            {post.published_at ? <time dateTime={post.published_at}>{dateFmt.format(new Date(post.published_at))}</time> : null}
            {post.updated_at && post.published_at && post.updated_at.slice(0, 10) !== post.published_at.slice(0, 10) ? (
              <>
                , updated <time dateTime={post.updated_at}>{dateFmt.format(new Date(post.updated_at))}</time>
              </>
            ) : null}{" "}
            · {readingMinutes(post.body)} min read
          </p>
        </header>
        {post.cover ? (
          <Image src={post.cover.url} alt={post.cover.alt} width={post.cover.width} height={post.cover.height} unoptimized preload className="h-auto w-full rounded bg-surface-2" />
        ) : null}
        <div className="measure text-lg leading-body">
          <Markdown source={post.body} />
        </div>
      </article>

      <aside className="band flex flex-col gap-4 rounded p-6 text-on-night md:p-8">
        {service ? (
          <>
            <h2 className="text-2xl">Need {service.name.toLowerCase()}?</h2>
            <p className="text-on-night-2">See vetted {service.pros} who cover your district and are free when you are, with the price and their share shown before you ask anyone.</p>
            <div>
              <LinkButton href={`/find?service=${service.id}`} variant="accent">
                See {service.pros} near you
              </LinkButton>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-2xl">Help at home, from people we have met.</h2>
            <p className="text-on-night-2">Cleaners, handymen, gardeners and more in south-west Birmingham, Sutton Coldfield and Solihull, every one met in person.</p>
            <div>
              <LinkButton href="/find" variant="accent">
                Find a pro
              </LinkButton>
            </div>
          </>
        )}
      </aside>

      {more.length ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl">More guides</h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {more.map((p) => (
              <li key={p.id}>
                <Link href={`/blog/${p.slug}`} className="flex h-full flex-col gap-2 rounded border border-border p-4 text-text no-underline hover:border-text hover:no-underline">
                  <span className="font-bold leading-tight">{p.title}</span>
                  <span className="text-xs text-muted">{readingMinutes(p.body)} min read</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
