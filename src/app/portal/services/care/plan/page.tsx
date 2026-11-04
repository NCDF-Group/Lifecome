import type { Metadata } from "next"
import { CarePlan } from "@/components/portal/services/care/CarePlan"

export const metadata: Metadata = { title: "Your care plan | LifeCome Health" }

export default function CarePlanPage() {
  return <CarePlan />
}
