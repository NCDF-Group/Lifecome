import type { Metadata } from "next"
import { MySessions } from "@/components/portal/services/wellbeing/MySessions"

export const metadata: Metadata = { title: "My wellbeing sessions | LifeCome Health" }

export default function WellbeingSessionsPage() {
  return <MySessions />
}
