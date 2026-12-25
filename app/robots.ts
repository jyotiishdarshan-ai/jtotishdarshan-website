import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/learn", "/account", "/login", "/register", "/forgot-password"] },
    sitemap: absolute("/sitemap.xml"),
  };
}
