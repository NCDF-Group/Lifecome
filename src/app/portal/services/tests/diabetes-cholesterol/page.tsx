import type { Metadata } from "next"
import { HealthCheckOverview } from "@/components/portal/services/tests/GeneralHealthCheck"

export const metadata: Metadata = { title: "Diabetes & Cholesterol | LifeCome Health" }

export default function DiabetesCholesterolPage() {
  return <HealthCheckOverview check="diabetes_cholesterol" />
}
