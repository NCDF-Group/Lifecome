import type { Metadata } from "next"
import { HealthRecordsHub } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Health records | LifeCome Health" }

export default function HealthRecordsPage() {
  return <HealthRecordsHub />
}
