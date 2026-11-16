import type { Metadata } from "next"
import { CarePlans } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Your care plans | LifeCome Health" }

export default function CarePlansPage() {
  return <CarePlans />
}
