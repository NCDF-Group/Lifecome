import { Suspense } from "react"
import type { Metadata } from "next"
import { MenopauseAssessmentForm } from "@/components/portal/booking/MenopauseCare"
import { LoadingCards } from "@/components/portal/ui"

export const metadata: Metadata = { title: "Menopause assessment | LifeCome Health" }

export default function MenopauseAssessmentPage() {
  return (
    <Suspense fallback={<LoadingCards count={2} label="Loading your assessment" />}>
      <MenopauseAssessmentForm />
    </Suspense>
  )
}
