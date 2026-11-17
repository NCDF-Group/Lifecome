import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/constants"

// Only the public site is crawled; the patient account and sign-in pages stay out of search results
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/portal/", "/auth/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
