import type { Metadata } from "next"
import { Prescriptions } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Prescriptions | LifeCome Health" }

export default function PrescriptionsPage() {
  return <Prescriptions />
}
