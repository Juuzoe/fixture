import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

/**
 * What a page may load and where it may send things. Scripts and styles are this site's own, plus Stripe's card form;
 * inline ones are allowed because Next writes the page's data inline and a nonce would stop pages being prerendered.
 * So this does not stop an injected inline script by itself: it stops one from loading code or sending data anywhere
 * but here and Stripe, stops the site being framed, and stops a form being pointed at another site.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://js.stripe.com https://*.js.stripe.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' https://api.stripe.com${dev ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
  "frame-src https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://connect.stripe.com",
  "object-src 'none'",
].join("; ");

/**
 * Which addresses carry noindex. Closed, which is the default, every one of them. With SEARCH_INDEXING=1
 * (src/server/env.ts), only the signed-in areas, the endpoints, the steps of signing in and the pages that list named
 * people. The same list as CLOSED_PATHS in src/lib/indexing.ts, and a test there holds the two together: this file
 * cannot import from src on every Node version.
 */
const CLOSED_PATHS = ["/admin", "/api", "/home", "/account", "/introductions", "/find", "/pros", "/sign-in", "/sign-up", "/forgot-password", "/sign-out", "/reset-password", "/verify-email"];
// The pictures uploaded for the guides are served from /api/media/file/ and belong to public pages: they alone under /api carry no noindex.
const closedSource = (p: string) => (p === "/api" ? "/api/((?!media/file/).*)" : `${p}/:path*`);
const indexingOn = process.env.SEARCH_INDEXING === "1";
const NOINDEX = { key: "X-Robots-Tag", value: "noindex, nofollow" };

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  // Cleaning-only routes from before multi-service; old links and bookmarks keep working.
  async redirects() {
    return [
      { source: "/cleaners/:id", destination: "/pros/:id", permanent: true },
      { source: "/admin/cleaners", destination: "/admin/pros", permanent: true },
      { source: "/admin/cleaners/:id", destination: "/admin/pros/:id", permanent: true },
      { source: "/for-cleaners", destination: "/for-pros", permanent: true },
      // The blog editor and the numbers moved into the admin (Payload) in November 2026.
      { source: "/admin/blog", destination: "/admin/collections/posts", permanent: false },
      { source: "/admin/blog/:path*", destination: "/admin/collections/posts", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          ...(indexingOn ? [] : [NOINDEX]),
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
          { key: "Content-Security-Policy", value: CSP },
          // A browser that has seen the site once will not ask for it over plain http again for a year. This host only:
          // the parent domain carries other products, and whether they are HTTPS-only is their decision.
          ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]),
        ],
      },
      // Open to search engines: the closed areas still say no, on the page and on everything under it.
      ...(indexingOn ? CLOSED_PATHS.map((p) => ({ source: closedSource(p), headers: [NOINDEX] })) : []),
    ];
  },
  partialPrefetching: true,
  // The Vercel demo (deploy/README.md) ships its seeded database with every route, and the migrations the connection
  // reads from disk when it opens. A server with the whole checkout, as on the VPS, needs neither.
  ...(process.env.DATABASE_TEMPLATE ? { outputFileTracingIncludes: { "/**": [process.env.DATABASE_TEMPLATE, "src/server/db/migrations/*.sql"] } } : {}),
  experimental: {
    // The site and the admin (Payload) each have their own root layout, so an unmatched address gets its own document.
    globalNotFound: true,
    // A pro's photo comes straight from a phone camera: up to 10 MB (lib/photos.ts), plus the form around it.
    serverActions: { bodySizeLimit: "11mb" },
    // The end-to-end server compiles from the source every run. A dev cache restored after the source changed with
    // no server running can leave next dev 16.4 reloading every page in a loop, failing the suite for nothing in the code.
    turbopackFileSystemCacheForDev: process.env.FIXTURE_E2E !== "1",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

/**
 * Payload's wrapper adds its build settings, and a colour-scheme client hint on every response for its admin theme.
 * The hint is kept to /admin: on the public pages, Critical-CH would make a browser fetch the first page twice.
 */
const withAdmin = withPayload(nextConfig, { devBundleServerPackages: false });
// Payload turns server fast refresh off in development. With it off, next dev 16.4.1 fails any server action whose page
// reads cookies after the first save ("underlying cookies object does not match"); with it on, both the site and the
// admin work. Development only: a build is the same either way.
if (withAdmin.experimental) delete withAdmin.experimental.turbopackServerFastRefresh;
const payloadHeaders = withAdmin.headers;
withAdmin.headers = async () => {
  const all = payloadHeaders ? await payloadHeaders() : [];
  return all.map((rule) =>
    rule.source === "/:path*" && rule.headers.some((h) => h.key === "Critical-CH") ? { ...rule, source: "/admin/:path*" } : rule,
  );
};

export default withAdmin;
