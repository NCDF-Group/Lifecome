import type { Metadata } from "next"
import { SupportRequestForm } from "@/components/portal/support/SupportRequestForm"

export const metadata: Metadata = { title: "Contact support | LifeCome Health" }

// Other pages can link here with a topic chosen, e.g. ?topic=booking
export default async function ContactSupportPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams
  return <SupportRequestForm kind="general" initialTopic={topic} />
}
