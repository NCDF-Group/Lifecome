import type { Metadata } from "next"
import { InsuranceExplore } from "@/components/portal/services/insurance/InsuranceHome"

export const metadata: Metadata = { title: "Explore cover | LifeCome Health" }

export default function InsuranceExplorePage() {
  return <InsuranceExplore />
}
