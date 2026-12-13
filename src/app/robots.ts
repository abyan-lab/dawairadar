import type { MetadataRoute } from "next";
import { publicUrl } from "./seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/pharmacy/", "/partner", "/privacy"], disallow: ["/admin", "/api/", "/partner/"] },
    sitemap: publicUrl("/sitemap.xml"),
  };
}
