import type { Metadata } from "next"
import { GeneralHealthCheck } from "@/components/portal/services/tests/GeneralHealthCheck"

export const metadata: Metadata = { title: "General Health Check | LifeCome Health" }

export default function GeneralHealthCheckPage() {
  return <GeneralHealthCheck />
}
