import type { Metadata } from "next"
import { AppointmentBooked } from "@/components/portal/appointments/AppointmentBooked"

export const metadata: Metadata = { title: "You're booked in | LifeCome Health" }

export default async function AppointmentBookedPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ session_id?: string }>
}) {
  const [{ id }, { session_id: sessionId }] = await Promise.all([params, searchParams])
  return <AppointmentBooked id={id} sessionId={sessionId} />
}
