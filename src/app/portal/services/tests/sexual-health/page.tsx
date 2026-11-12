import type { Metadata } from "next"
import { SexualHealthCheck } from "@/components/portal/services/tests/SexualHealthCheck"

export const metadata: Metadata = { title: "Sexual Health Check | LifeCome Health" }

export default function SexualHealthCheckPage() {
  return <SexualHealthCheck />
}
