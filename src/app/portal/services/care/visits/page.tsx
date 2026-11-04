import type { Metadata } from "next"
import { CareVisits } from "@/components/portal/services/care/CareVisits"

export const metadata: Metadata = { title: "Your care visits | LifeCome Health" }

export default function CareVisitsPage() {
  return <CareVisits />
}
