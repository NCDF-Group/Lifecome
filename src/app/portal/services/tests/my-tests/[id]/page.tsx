import type { Metadata } from "next"
import { TestDetail } from "@/components/portal/services/tests/MyTests"

export const metadata: Metadata = { title: "Your test | LifeCome Health" }

export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <TestDetail id={id} />
}
