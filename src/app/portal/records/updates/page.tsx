import type { Metadata } from "next"
import { RecordUpdates } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Professional record updates | LifeCome Health" }

export default function RecordUpdatesPage() {
  return <RecordUpdates />
}
