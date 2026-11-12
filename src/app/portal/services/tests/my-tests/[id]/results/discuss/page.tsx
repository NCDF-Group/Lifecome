import type { Metadata } from "next"
import { ResultsDiscussion } from "@/components/portal/services/tests/MyTests"

export const metadata: Metadata = { title: "Discuss your results | LifeCome Health" }

export default async function ResultsDiscussionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ResultsDiscussion id={id} />
}
