"use client"

import Link from "next/link"
import { Check, Info, Lock } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { Notice } from "@/components/portal/messages/shared"
import { FOCUS_RING, PageColumns, PageContainer, PageHeader, SidePanel } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"

/** The booking steps, shared with the General Health Check (TestBooking) */
const BOOKING = `${ROUTES.PORTAL.SEXUAL_HEALTH_CHECK}/book`

const WHAT_IS_INCLUDED = [
  "Clinical suitability and exposure-history review",
  "Chlamydia, gonorrhoea, HIV and syphilis tests considered according to your needs",
  "Urine, swab or blood samples as appropriate",
  "Clinician-reviewed results and an agreed next step",
]

export function SexualHealthCheck() {
  return (
    <PageContainer className="space-y-5">
      <PageHeader
        eyebrow={<span className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-emerald-700">Paid service · Adults 18+</span>}
        title="Sexual Health Check"
        description="Private support. Clear answers. A plan for what comes next."
      />

      <section aria-labelledby="sexual-health-intro" className="rounded-3xl border border-[#DCE8FB] bg-gradient-to-br from-[#EAF2FE] to-[#E8F7EE] p-6 sm:p-7">
        <Lock className="w-8 h-8 text-[#0062F5]" aria-hidden />
        <h2 id="sexual-health-intro" className="mt-4 text-xl sm:text-2xl font-bold text-slate-900">
          Your health, handled with care
        </h2>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-500 leading-relaxed">Choose a discreet contact method and discuss the tests that are right for you.</p>
      </section>

      <PageColumns
        aside={
          <SidePanel>
            <Notice icon={Info}>Testing too soon after an exposure may require a repeat test. Timing is confirmed by your clinician.</Notice>

            <div className="space-y-3">
              <Link href={BOOKING} className={actionButtonClass("primary", "justify-center")}>
                Continue with this check
              </Link>
              <Link href={ROUTES.PORTAL.SEXUAL_HEALTH_ADVICE} className={actionButtonClass("outline", "justify-center border-[#C9DCF8]")}>
                Symptoms or recent exposure?
              </Link>
            </div>

            <div className="text-center">
              <Link
                href={ROUTES.PORTAL.SEXUAL_HEALTH_PRIVACY}
                className={cn("inline-block rounded-lg px-4 py-2 text-base font-semibold text-[#0062F5] hover:underline", FOCUS_RING)}
              >
                How privacy works
              </Link>
            </div>
          </SidePanel>
        }
      >
        <ul className="space-y-2.5" aria-label="What the check includes">
          {WHAT_IS_INCLUDED.map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-sm sm:text-[15px] text-slate-600">
              <Check className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" aria-hidden />
              {item}
            </li>
          ))}
        </ul>

        <section aria-labelledby="sexual-health-fee" className="rounded-2xl border border-[#DCE8FB] bg-[#F0F6FF] p-4 sm:p-5">
          <h2 id="sexual-health-fee" className="text-base font-bold text-slate-900">
            A paid health check
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">
            The full fee and included tests will be shown before booking. Further tests or treatment may carry separate fees, explained in advance.
          </p>
        </section>
      </PageColumns>
    </PageContainer>
  )
}
