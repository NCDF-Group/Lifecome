"use client"

import Link from "next/link"
import { Info } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { PageContainer, PageHeader, TONES } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { ServiceChecklist } from "../shared"

/** The booking steps (TestBooking) */
const BOOKING = `${ROUTES.PORTAL.GENERAL_HEALTH_CHECK}/book`

const WHAT_IS_INCLUDED = [
  "Health and lifestyle discussion",
  "Blood pressure and body measurements where appropriate",
  "Individual risk review and agreed follow-up",
  "Additional laboratory tests only where appropriate",
]

export function GeneralHealthCheck() {
  return (
    <PageContainer className="space-y-5 sm:space-y-5">
      <PageHeader
        eyebrow={<span className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-emerald-700">Tests and health checks</span>}
        title="General Health Check"
        description="Understand your current health and what to do next."
      />

      <ServiceChecklist items={WHAT_IS_INCLUDED} label="What the check includes" />

      <section aria-labelledby="general-health-next" className={cn("rounded-2xl border p-4 sm:p-5", TONES.blue.card)}>
        <h2 id="general-health-next" className="text-[17px] font-bold text-slate-900">
          What happens next
        </h2>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          A clinician checks suitability and confirms the tests, sample requirements, full fee and expected result time before you commit.
        </p>
      </section>

      <Notice icon={Info}>A paid service. You&rsquo;ll see the full self-pay fee before you pay.</Notice>

      <Link href={BOOKING} className={actionButtonClass("primary", "justify-center")}>
        Continue with this check
      </Link>
    </PageContainer>
  )
}
