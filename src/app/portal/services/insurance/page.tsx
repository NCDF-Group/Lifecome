import type { Metadata } from "next"
import { InsuranceHome } from "@/components/portal/services/insurance/InsuranceHome"

export const metadata: Metadata = { title: "Insurance | LifeCome Health" }

export default function InsurancePage() {
  return <InsuranceHome />
}
