import type { Metadata } from "next"
import { ConsultationDetailView } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Consultation record | LifeCome Health" }

export default async function ConsultationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ConsultationDetailView id={id} />
}
