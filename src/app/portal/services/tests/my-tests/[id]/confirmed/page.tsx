import type { Metadata } from "next"
import { TestConfirmed } from "@/components/portal/services/tests/TestAfterBooking"

export const metadata: Metadata = { title: "Appointment booked | LifeCome Health" }

export default async function TestConfirmedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <TestConfirmed id={id} />
}
