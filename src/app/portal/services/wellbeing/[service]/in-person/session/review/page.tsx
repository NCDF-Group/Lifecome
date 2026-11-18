import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { ReviewBooking } from "@/components/portal/services/wellbeing/ReviewBooking"
import { isWellbeingService, wellbeingPath } from "@/lib/wellbeing"

export const metadata: Metadata = { title: "Review wellbeing booking | LifeCome Health" }

export default async function ReviewBranchBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ service: string }>
  searchParams: Promise<{ clinic?: string; practitioner?: string; slot?: string }>
}) {
  const [{ service }, { clinic, practitioner, slot }] = await Promise.all([params, searchParams])
  if (!isWellbeingService(service)) notFound()
  if (!clinic) redirect(wellbeingPath(service, "branch"))
  return <ReviewBooking serviceId={service} clinicId={clinic} practitionerId={practitioner} slotId={slot} />
}
