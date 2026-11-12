import type { Metadata } from "next"
import { DiscussionSent } from "@/components/portal/services/tests/MyTests"

export const metadata: Metadata = { title: "Request received | LifeCome Health" }

export default async function DiscussionSentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <DiscussionSent id={id} />
}
