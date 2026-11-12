import { Suspense } from "react"
import type { Metadata } from "next"
import { TestBooking } from "@/components/portal/services/tests/TestBooking"

export const metadata: Metadata = { title: "Book a Sexual Health Check | LifeCome Health" }

export default function SexualHealthBookingPage() {
  return (
    <Suspense>
      <TestBooking check="sexual_health" />
    </Suspense>
  )
}
