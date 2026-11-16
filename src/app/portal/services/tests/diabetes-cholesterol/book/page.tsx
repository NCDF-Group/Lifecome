import { Suspense } from "react"
import type { Metadata } from "next"
import { TestBooking } from "@/components/portal/services/tests/TestBooking"

export const metadata: Metadata = { title: "Book Diabetes & Cholesterol | LifeCome Health" }

export default function DiabetesCholesterolBookingPage() {
  return (
    <Suspense>
      <TestBooking check="diabetes_cholesterol" />
    </Suspense>
  )
}
