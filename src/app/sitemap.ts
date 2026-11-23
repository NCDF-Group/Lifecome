import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/constants"

// The public pages. INSURANCE PAUSED: add "/insurance" back when insurance returns.
const PAGES: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/gp-care", priority: 0.8, changeFrequency: "monthly" },
  { path: "/gp-services", priority: 0.8, changeFrequency: "monthly" },
  { path: "/clinic-appointments", priority: 0.8, changeFrequency: "weekly" },
  { path: "/tests-health-checks", priority: 0.8, changeFrequency: "monthly" },
  { path: "/wellbeing", priority: 0.8, changeFrequency: "monthly" },
  { path: "/professional-care", priority: 0.8, changeFrequency: "monthly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/help", priority: 0.3, changeFrequency: "yearly" },
  { path: "/accessibility", priority: 0.3, changeFrequency: "yearly" },
  { path: "/urgent-help", priority: 0.3, changeFrequency: "yearly" },
]

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(({ path, priority, changeFrequency }) => ({
    url: path === "/" ? SITE_URL : `${SITE_URL}${path}`,
    changeFrequency,
    priority,
  }))
}
