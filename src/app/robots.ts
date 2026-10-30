import type { MetadataRoute } from "next";

/** The demo is closed to search engines for now. To open the public pages, allow "/" and keep the signed-in areas disallowed. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", disallow: "/" }],
  };
}
