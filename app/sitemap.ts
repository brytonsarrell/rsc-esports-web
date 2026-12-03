import type { MetadataRoute } from "next";
import { site } from "@/content/site";

const PUBLIC_ROUTES = [
  "",
  "/divisions",
  "/divisions/call-of-duty",
  "/divisions/rainbow-six-siege",
  "/casual-gaming",
  "/membership",
  "/recruitment",
  "/privacy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_ROUTES.map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
