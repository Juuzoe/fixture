import config from "@payload-config";
import { generatePageMetadata, RootPage } from "@payloadcms/next/views";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/server/auth/session";
import { isResettingDemo } from "@/server/env";
import { importMap } from "../importMap.js";

type Args = { params: Promise<{ segments: string[] }>; searchParams: Promise<{ [key: string]: string | string[] }> };

export const generateMetadata = ({ params, searchParams }: Args): Promise<Metadata> => generatePageMetadata({ config, params, searchParams });

/**
 * Payload's admin, with its own sign-in screens sent to the site's: the admin signs in once, at /sign-in, and Payload
 * trusts that session (src/cms/auth.ts). Signing out is the site's too.
 */
export default async function Page({ params, searchParams }: Args) {
  // The read-only demo has no admin: nobody can sign in there, and its content store is never edited.
  if (isResettingDemo) notFound();
  const { segments = [] } = await params;
  if (["login", "forgot", "reset", "create-first-user", "verify", "unlock"].includes(segments[0] ?? "")) {
    // Someone signed in who is not the admin would bounce between here and the sign-in page; the site's admin pages
    // tell them plainly that this is the admin's.
    const user = await currentUser();
    redirect(user ? (user.role === "admin" ? "/admin" : "/admin/board") : "/sign-in?next=/admin");
  }
  if (segments[0] === "logout" || segments[0] === "logout-inactivity") redirect("/sign-out");
  return RootPage({ config, params, searchParams, importMap });
}
