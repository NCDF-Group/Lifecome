import type { Metadata } from "next"
import { TestResults } from "@/components/portal/services/tests/MyTests"

export const metadata: Metadata = { title: "Your results | LifeCome Health" }

export default async function TestResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <TestResults id={id} />
}
