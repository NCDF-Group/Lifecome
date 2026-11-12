import { Suspense } from "react"
import type { Metadata } from "next"
import { TestBooking } from "@/components/portal/services/tests/TestBooking"

export const metadata: Metadata = { title: "Book a General Health Check | LifeCome Health" }

export default function GeneralHealthBookingPage() {
  return (
    <Suspense>
      <TestBooking check="general_health" />
    </Suspense>
  )
}
