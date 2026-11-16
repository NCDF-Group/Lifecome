import type { Metadata } from "next"
import { HealthCheckOverview } from "@/components/portal/services/tests/GeneralHealthCheck"

export const metadata: Metadata = { title: "Heart & Breathing | LifeCome Health" }

export default function HeartBreathingPage() {
  return <HealthCheckOverview check="heart_breathing" />
}
