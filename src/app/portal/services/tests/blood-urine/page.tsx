import type { Metadata } from "next"
import { HealthCheckOverview } from "@/components/portal/services/tests/GeneralHealthCheck"

export const metadata: Metadata = { title: "Blood & Urine Tests | LifeCome Health" }

export default function BloodUrinePage() {
  return <HealthCheckOverview check="blood_urine" />
}
