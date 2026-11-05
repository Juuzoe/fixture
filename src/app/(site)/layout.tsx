import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { Suspense } from "react";
import "../globals.css";
import { CookieBanner } from "@/features/analytics/cookie-banner";
import { Tracker } from "@/features/analytics/tracker";
import { TestNotice } from "@/components/test-notice";
import { BRAND } from "@/lib/brand";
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
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: THEME_COLOR,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" data-scroll-behavior="smooth" className={`${figtree.variable} h-full`}>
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
