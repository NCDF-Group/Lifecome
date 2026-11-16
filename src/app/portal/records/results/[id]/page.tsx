import type { Metadata } from "next"
import { ResultDetail } from "@/components/portal/records/HealthRecords"

export const metadata: Metadata = { title: "Result summary | LifeCome Health" }

export default async function ResultDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ResultDetail id={id} />
}
