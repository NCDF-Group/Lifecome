"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { BranchList } from "@/components/portal/clinics/BranchList"
import { PageContainer, PageHeader } from "@/components/portal/ui"
import { WELLBEING_SERVICES, wellbeingPath, type WellbeingServiceId } from "@/lib/wellbeing"

/** In person, step 1: the branch. Its open times, with their practitioner, come next. */
export function ChooseBranch({ serviceId }: { serviceId: WellbeingServiceId }) {
  const router = useRouter()
  const service = WELLBEING_SERVICES[serviceId]

  return (
    <PageContainer narrow className="space-y-5">
      <PageHeader title="Choose a branch" description={`${service.title} · in person with a wellbeing practitioner`} />
      <BranchList
        onSelect={(clinic) => router.push(wellbeingPath(serviceId, "branchSession", { clinic: clinic.id }))}
        emptyDescription="There are no branches taking bookings right now. You can book an online session instead."
        emptyAction={
          <Link href={wellbeingPath(serviceId, "practitioner")} className={actionButtonClass("primary", "justify-center px-5")}>
            Book online instead
          </Link>
        }
      />
    </PageContainer>
  )
}
