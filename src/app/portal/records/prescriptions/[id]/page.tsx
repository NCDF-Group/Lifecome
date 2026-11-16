import type { Metadata } from "next"
import { PrescriptionDetail } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Prescription record | LifeCome Health" }

export default async function PrescriptionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PrescriptionDetail id={id} />
}
