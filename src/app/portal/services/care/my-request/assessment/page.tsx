import type { Metadata } from "next"
import { CareAssessment } from "@/components/portal/services/care/CareAssessment"

export const metadata: Metadata = { title: "Your care assessment | LifeCome Health" }

export default function CareAssessmentPage() {
  return <CareAssessment />
}
