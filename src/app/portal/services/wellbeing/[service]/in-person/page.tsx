import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ChooseBranch } from "@/components/portal/services/wellbeing/ChooseBranch"
import { isWellbeingService } from "@/lib/wellbeing"

export const metadata: Metadata = { title: "Choose a branch | LifeCome Health" }

export default async function ChooseBranchPage({ params }: { params: Promise<{ service: string }> }) {
  const { service } = await params
  if (!isWellbeingService(service)) notFound()
  return <ChooseBranch serviceId={service} />
}
