import type { MetadataRoute } from "next";
import { DOMAIN } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/jobs", "/about", "/salary", "/govt-jobs", "/contact", "/privacy", "/terms", "/refund-policy"].map((p) => ({ url: `https://${DOMAIN}${p}` }));
}
