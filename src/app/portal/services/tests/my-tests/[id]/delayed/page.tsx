import type { Metadata } from "next"
import { TestDelayed } from "@/components/portal/services/tests/MyTests"

export const metadata: Metadata = { title: "Your result is taking longer | LifeCome Health" }

export default async function TestDelayedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <TestDelayed id={id} />
}
