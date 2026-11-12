"use client"

import Link from "next/link"
import { Star } from "lucide-react"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { ServiceChecklist, ServiceRow } from "@/components/portal/services/shared"
import { PageContainer, PageHeader, TONES } from "@/components/portal/ui"
import { useSampleCheckIn } from "@/hooks/useWellbeingSession"
import { cn } from "@/lib/utils"
import { CHECK_IN_SCALE, SAMPLE_PLAN, WELLBEING_CHECK_IN_PATH, WELLBEING_MESSAGE_PATH, wellbeingPath } from "@/lib/wellbeing"

const STEPS = ["Choose one manageable daily habit", "Make time to reflect on your week", "Discuss progress at your next session"]

export default function WellbeingPlanPage() {
  const checkIn = useSampleCheckIn()

  return (
    <PageContainer className="space-y-5 sm:space-y-5">
      <PageHeader title="Your wellbeing plan" description="Small, practical steps for your week." />

      <section aria-labelledby="plan-focus" className={cn("border rounded-2xl p-4 sm:p-5", TONES.green.card)}>
        <h2 id="plan-focus" className="text-[17px] font-bold text-slate-900">
          Your focus
        </h2>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600">{SAMPLE_PLAN.goal}</p>
      </section>

      <ServiceChecklist items={STEPS} label="Your steps this week" />

      <ServiceRow
        size="lg"
        item={{
          title: "My weekly check-in",
          description: checkIn?.rating
            ? `${checkIn.rating} of ${CHECK_IN_SCALE} · latest check-in`
            : checkIn
              ? "Latest check-in completed"
              : "Not completed yet",
          href: WELLBEING_CHECK_IN_PATH,
          icon: Star,
          tone: "blue",
        }}
      />

      <div className="space-y-3">
        <Link href={wellbeingPath("lifestyle-coaching", "session")} className={actionButtonClass("primary", "justify-center")}>
          Book your next session
        </Link>
        <Link href={WELLBEING_MESSAGE_PATH} className={actionButtonClass("outline", "justify-center border-blue-200 text-[#0062F5]")}>
          Message your practitioner
        </Link>
      </div>
    </PageContainer>
  )
}
