import type { Metadata } from "next"
import { PolicyDetail } from "@/components/portal/services/insurance/Policies"

export const metadata: Metadata = { title: "Your policy | LifeCome Health" }

export default async function PolicyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PolicyDetail id={id} />
}
