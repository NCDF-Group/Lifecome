import type { Metadata } from "next"
import { CareRequestTracker } from "@/components/portal/services/care/CareRequestTracker"

export const metadata: Metadata = { title: "Your care request | LifeCome Health" }

export default function MyCareRequestPage() {
  return <CareRequestTracker />
}
