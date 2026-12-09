import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { Suspense } from "react";
import "../globals.css";
import { CookieBanner } from "@/features/analytics/cookie-banner";
import { Tracker } from "@/features/analytics/tracker";
import { TestNotice } from "@/components/test-notice";
import { BRAND } from "@/lib/brand";
import { HOME_DESCRIPTION, HOME_TITLE, OG_IMAGE } from "@/lib/seo";
import { env, isResettingDemo, searchIndexingOn } from "@/server/env";
import { THEME_COLOR } from "@/styles/theme";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: HOME_TITLE, template: `%s · ${BRAND.name}` },
  description: HOME_DESCRIPTION,
  metadataBase: new URL(BRAND.url),
  // What a link to the site looks like when it is pasted into WhatsApp, a Facebook group or a text: the channels the
  // pilot is spread through. The picture is src/app/opengraph-image.png (scripts/brand/build_og.mjs).
  // The picture is named here, not left to the file convention: an openGraph object in a layout replaces the one the
  // file would have filled in, so without this line the tags went out with no picture.
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    locale: "en_GB",
    title: HOME_TITLE,
    description: BRAND.tagline,
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
  // Closed to search engines until SEARCH_INDEXING=1. Open, the signed-in area's layout and the pages that list named
  // people still say no for themselves.
  // Open, Google may also show a large picture and a snippet of any length: its defaults are a thumbnail and a short one.
  robots: searchIndexingOn ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } } : { index: false, follow: false },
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
        {/* The read-only demo records no page views, so it asks nobody about cookies. */}
        {isResettingDemo ? null : (
          <>
            <CookieBanner />
            <Suspense fallback={null}>
              <Tracker />
            </Suspense>
          </>
        )}
        {/* Persistent live region: mounted before any message so announcements are heard. */}
        <div id="live" aria-live="polite" aria-atomic="true" className="sr-only" />
      </body>
    </html>
  );
}
