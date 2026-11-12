import type { Metadata } from "next"
import { TestPreparation } from "@/components/portal/services/tests/TestAfterBooking"

export const metadata: Metadata = { title: "Before your visit | LifeCome Health" }

export default async function TestPreparationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <TestPreparation id={id} />
}
