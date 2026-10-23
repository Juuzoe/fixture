import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/button";
import { EmptyState, Notice } from "@/components/feedback";
import { Status } from "@/components/status";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/table";
import { listPosts } from "@/features/blog/queries";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { serviceById } from "@/lib/services";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Blog" };

export default async function AdminBlog({ searchParams }: PageProps<"/admin/blog">) {
  await requireUser("/admin/blog");
  const sp = await searchParams;
  const posts = listPosts();
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl">Blog</h1>
          <p className="text-text-2">Guides for households and pros. Each one is a page search engines can find, so write what people actually search for.</p>
        </div>
        <LinkButton href="/admin/blog/new">New post</LinkButton>
      </header>
      {sp.deleted ? <Notice tone="info" title="Deleted.">The post is gone from the blog and the sitemap.</Notice> : null}
      <Table
        status={posts.length ? "ready" : "empty"}
        loading={null}
        error={null}
        caption="Posts"
        empty={
          <EmptyState title="No posts yet." action={<LinkButton href="/admin/blog/new">Write the first one</LinkButton>}>
            Start with the questions households ask before they book: what a clean costs, what a DBS check is, what an end-of-tenancy clean covers.
          </EmptyState>
        }
      >
        <THead>
          <tr>
            <Th>Title</Th>
            <Th>Status</Th>
            <Th>Service</Th>
            <Th>Updated</Th>
            <Th>Live</Th>
          </tr>
        </THead>
        <TBody>
          {posts.map((p) => (
            <Tr key={p.id}>
              <Td>
                <Link href={`/admin/blog/${p.id}`} className="font-bold">
                  {p.title}
                </Link>
                <span className="block font-mono text-xs text-muted">/blog/{p.slug}</span>
              </Td>
              <Td>{p.status === "published" ? <Status kind="active" word="Published" /> : <Status kind="vetting" word="Draft" />}</Td>
              <Td className="text-xs text-text-2">{p.service ? serviceById(p.service).short : "—"}</Td>
              <Td>
                <span title={formatDateTime(p.updated_at)}>{relativeTime(p.updated_at)}</span>
              </Td>
              <Td>{p.status === "published" ? <Link href={`/blog/${p.slug}`}>View</Link> : "—"}</Td>
            </Tr>
          ))}
        </TBody>
      </Table>
    </div>
  );
}
