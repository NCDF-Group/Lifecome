import type { Metadata } from "next"
import { ClinicalResults } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Test results | LifeCome Health" }

export default function TestResultsPage() {
  return <ClinicalResults />
}
