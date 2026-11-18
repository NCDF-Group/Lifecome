import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { ChooseSession } from "@/components/portal/services/wellbeing/ChooseSession"
import { isWellbeingService, wellbeingPath } from "@/lib/wellbeing"

export const metadata: Metadata = { title: "Choose wellbeing session | LifeCome Health" }

export default async function ChooseBranchSessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ service: string }>
  searchParams: Promise<{ clinic?: string }>
}) {
  const [{ service }, { clinic }] = await Promise.all([params, searchParams])
  if (!isWellbeingService(service)) notFound()
  // Times belong to a branch, so without one the patient chooses a branch first
  if (!clinic) redirect(wellbeingPath(service, "branch"))
  return <ChooseSession serviceId={service} clinicId={clinic} />
}
