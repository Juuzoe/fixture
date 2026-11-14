import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import Link from "next/link";
import { Logo } from "@/components/logo";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = { title: "Page not found · Fixture", robots: { index: false, follow: false } };

/**
 * For an address no route matches. The site and the admin each have their own root layout, so there is no single
 * layout to put a 404 inside; this one brings its own document.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en-GB" className={`${figtree.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <main id="main" className="gutter mx-auto flex w-full max-w-3xl flex-col items-start gap-4 py-16">
          <Logo capHeight={18} />
          <h1 className="text-3xl">That page does not exist.</h1>
          <p className="measure text-text-2">The link may be old or mistyped. Nothing has been lost.</p>
          {/* This document has no header of its own, so it carries the ways back: the front page, the search, an account's home. */}
          <nav aria-label="Ways back" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/" className="font-bold">
              Go to the front page
            </Link>
            <Link href="/find">Find a pro</Link>
            <Link href="/home">Your home</Link>
          </nav>
        </main>
      </body>
    </html>
  );
}
