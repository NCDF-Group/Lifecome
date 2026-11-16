import type { Metadata } from "next"
import { MenopauseCarePlan } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Menopause care plan | LifeCome Health" }

export default function MenopauseCarePlanPage() {
  return <MenopauseCarePlan />
}
