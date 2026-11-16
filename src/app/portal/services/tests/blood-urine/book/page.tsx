import { Suspense } from "react"
import type { Metadata } from "next"
import { TestBooking } from "@/components/portal/services/tests/TestBooking"

export const metadata: Metadata = { title: "Book Blood & Urine Tests | LifeCome Health" }

export default function BloodUrineBookingPage() {
  return (
    <Suspense>
      <TestBooking check="blood_urine" />
    </Suspense>
  )
}
