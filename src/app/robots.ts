import type { MetadataRoute } from "next";
import { DOMAIN } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: ["/admin", "/owner", "/api"] }], sitemap: `https://${DOMAIN}/sitemap.xml` };
}
