import type { Metadata } from "next"
import { BookingConfirmed } from "@/components/portal/services/wellbeing/BookingConfirmed"

export const metadata: Metadata = { title: "Wellbeing booking confirmed | LifeCome Health" }

export default async function BookingConfirmedPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ session_id?: string }>
}) {
  const [{ id }, { session_id: sessionId }] = await Promise.all([params, searchParams])
  return <BookingConfirmed id={id} sessionId={sessionId} />
}
