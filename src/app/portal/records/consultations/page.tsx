import type { Metadata } from "next"
import { ConsultationNotes } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Consultation notes | LifeCome Health" }

export default function ConsultationNotesPage() {
  return <ConsultationNotes />
}
