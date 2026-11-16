"use client"

import Link from "next/link"
import { Info } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { FOCUS_RING, PageColumns, PageContainer, PageHeader, SidePanel, TONES } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"
import { BOOKING_PATHS, CHECK_NAMES, type CheckType } from "@/lib/labTests"
import { cn } from "@/lib/utils"
import { ServiceChecklist } from "../shared"

/** The checks that share this overview; the Sexual Health Check has its own */
export type OverviewCheck = Exclude<CheckType, "sexual_health">

const OVERVIEWS: Record<OverviewCheck, { description: string; included: string[]; urgentHelp?: boolean }> = {
  general_health: {
    description: "Understand your current health and what to do next.",
    included: [
      "Health and lifestyle discussion",
      "Blood pressure and body measurements where appropriate",
      "Individual risk review and agreed follow-up",
      "Additional laboratory tests only where appropriate",
    ],
  },
  diabetes_cholesterol: {
    description: "Explore checks suited to your history and risk factors.",
    included: [
      "A clinician selects relevant glucose, HbA1c or lipid tests",
      "Preparation advice depends on the selected test",
      "Results reviewed in the context of your health",
      "A clear follow-up or GP referral where needed",
    ],
  },
  blood_urine: {
    description: "Testing guided by a clinical question.",
    included: [
      "Discuss symptoms, medicines and any existing test request",
      "Agree which samples and tests are appropriate",
      "Laboratory processing and clinician review",
      "Results explained with a follow-up plan",
    ],
  },
  heart_breathing: {
    description: "Planned checks following a clinical assessment.",
    included: [
      "Review your symptoms and history with a clinician",
      "Blood pressure, ECG or peak flow where appropriate and available",
      "Explanation of findings and next steps",
      "For severe chest pain or breathing difficulty, use urgent help",
    ],
    urgentHelp: true,
  },
}

export function HealthCheckOverview({ check }: { check: OverviewCheck }) {
  const overview = OVERVIEWS[check]
  const headingId = `${check}-next`

  return (
    <PageContainer className="space-y-5 sm:space-y-5">
      <PageHeader
        eyebrow={<span className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-emerald-700">Tests and health checks</span>}
        title={CHECK_NAMES[check]}
        description={overview.description}
      />

      <PageColumns
        aside={
          <SidePanel>
            <Notice icon={Info}>A paid service. You&rsquo;ll see the full self-pay fee before you pay.</Notice>
            <Link href={BOOKING_PATHS[check]} className={actionButtonClass("primary", "justify-center")}>
              Continue with this check
            </Link>
            {overview.urgentHelp && (
              <div className="text-center">
                <Link href={ROUTES.PORTAL.URGENT_HELP} className={cn("inline-block rounded-lg px-4 py-2 text-base font-semibold text-[#0062F5] hover:underline", FOCUS_RING)}>
                  Need urgent help?
                </Link>
              </div>
            )}
          </SidePanel>
        }
      >
        <ServiceChecklist items={overview.included} label="What the check includes" />

        <section aria-labelledby={headingId} className={cn("rounded-2xl border p-4 sm:p-5", TONES.blue.card)}>
          <h2 id={headingId} className="text-[17px] font-bold text-slate-900">
            What happens next
          </h2>
          <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">
            A clinician checks suitability and confirms the tests, sample requirements, full fee and expected result time before you commit.
          </p>
        </section>
      </PageColumns>
    </PageContainer>
  )
}

export function GeneralHealthCheck() {
  return <HealthCheckOverview check="general_health" />
}
