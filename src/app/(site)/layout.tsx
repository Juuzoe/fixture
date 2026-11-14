import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { Suspense } from "react";
import "../globals.css";
import { CookieBanner } from "@/features/analytics/cookie-banner";
import { Tracker } from "@/features/analytics/tracker";
import { TestNotice } from "@/components/test-notice";
import { BRAND } from "@/lib/brand";
import { env, searchIndexingOn } from "@/server/env";
import { THEME_COLOR } from "@/styles/theme";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: `${BRAND.name}: cleaners and handymen, checked in person, in Birmingham`, template: `%s · ${BRAND.name}` },
  description:
    "Regular cleaning, deep cleans, ironing, handyman jobs, flat-pack, gardening and windows in south-west Birmingham, Sutton Coldfield and Solihull. Every pro met in person. The price and their share shown up front.",
  metadataBase: new URL(BRAND.url),
  // What a link to the site looks like when it is pasted into WhatsApp, a Facebook group or a text: the channels the
  // pilot is spread through. The picture is src/app/opengraph-image.png (scripts/brand/build_og.mjs).
  // The picture is named here, not left to the file convention: an openGraph object in a layout replaces the one the
  // file would have filled in, so without this line the tags went out with no picture.
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    locale: "en_GB",
    title: `${BRAND.name}: cleaners and handymen, checked in person, in Birmingham`,
    description: BRAND.tagline,
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: `${BRAND.name}. ${BRAND.tagline}` }],
  },
  twitter: { card: "summary_large_image", images: ["/opengraph-image.png"] },
  // Closed to search engines until SEARCH_INDEXING=1. Open, the signed-in area's layout and the pages that list named
  // people still say no for themselves.
  robots: searchIndexingOn ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: THEME_COLOR,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" data-scroll-behavior="smooth" data-backdrop={env.BACKDROP === "none" ? undefined : env.BACKDROP} className={`${figtree.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-tooltip focus:rounded focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-fg"
        >
          Skip to content
        </a>
        <TestNotice />
        {children}
        <CookieBanner />
        <Suspense fallback={null}>
          <Tracker />
        </Suspense>
        {/* Persistent live region: mounted before any message so announcements are heard. */}
        <div id="live" aria-live="polite" aria-atomic="true" className="sr-only" />
      </body>
    </html>
  );
}
