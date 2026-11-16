import { Suspense } from "react"
import type { Metadata } from "next"
import { TestBooking } from "@/components/portal/services/tests/TestBooking"

export const metadata: Metadata = { title: "Book Heart & Breathing | LifeCome Health" }

export default function HeartBreathingBookingPage() {
  return (
    <Suspense>
      <TestBooking check="heart_breathing" />
    </Suspense>
  )
}
