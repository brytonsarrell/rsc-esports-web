import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/members", "/apply", "/login", "/auth", "/no-access"],
      },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
