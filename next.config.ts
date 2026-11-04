import type { NextConfig } from "next";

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
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // The demo is not for search engines yet; remove this and the robots settings in layout.tsx and robots.ts to launch.
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  partialPrefetching: true,
  // The Vercel demo (deploy/README.md) ships its seeded database with every route, and the migrations the connection
  // reads from disk when it opens. A server with the whole checkout, as on the VPS, needs neither.
  ...(process.env.DATABASE_TEMPLATE ? { outputFileTracingIncludes: { "/**": [process.env.DATABASE_TEMPLATE, "src/server/db/migrations/*.sql"] } } : {}),
  experimental: {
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

export default nextConfig;
