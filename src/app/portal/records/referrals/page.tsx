import type { Metadata } from "next"
import { Referrals } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Referrals | LifeCome Health" }

export default function ReferralsPage() {
  return <Referrals />
}
