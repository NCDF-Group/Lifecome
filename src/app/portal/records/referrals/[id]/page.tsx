import type { Metadata } from "next"
import { ReferralDetail } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Referral details | LifeCome Health" }

export default async function ReferralDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ReferralDetail id={id} />
}
