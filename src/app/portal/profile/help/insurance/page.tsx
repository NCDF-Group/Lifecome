import type { Metadata } from "next"
import { SupportRequestForm } from "@/components/portal/support/SupportRequestForm"

export const metadata: Metadata = { title: "Insurance support | LifeCome Health" }

// Other pages can link here with a topic chosen, e.g. ?topic=new-claim
export default async function InsuranceSupportPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams
  return <SupportRequestForm kind="insurance" initialTopic={topic} />
}
