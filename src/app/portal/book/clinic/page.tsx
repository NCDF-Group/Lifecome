import { Suspense } from "react"
import type { Metadata } from "next"
import { GpBooking } from "@/components/portal/booking/GpBooking"
import { LoadingCards } from "@/components/portal/ui"

export const metadata: Metadata = { title: "Book an in-clinic GP | LifeCome Health" }

export default function ClinicGpBookingPage() {
  return (
    <Suspense fallback={<LoadingCards count={3} label="Loading your booking" />}>
      <GpBooking mode="clinic" />
    </Suspense>
  )
}
