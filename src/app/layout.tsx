import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/lib/brand";
import { THEME_COLOR } from "@/styles/theme";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: `${BRAND.name}: a vetted cleaner, every week, in Birmingham`, template: `%s · ${BRAND.name}` },
  description:
    "Weekly and fortnightly home cleaning in south-west Birmingham, Sutton Coldfield and Solihull. £18.50 an hour, your cleaner keeps £14.50, no contract.",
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
        {children}
        {/* Persistent live region: mounted before any message so announcements are heard. */}
        <div id="live" aria-live="polite" aria-atomic="true" className="sr-only" />
      </body>
    </html>
  );
}
