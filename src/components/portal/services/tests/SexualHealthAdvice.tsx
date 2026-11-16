"use client"

import Link from "next/link"
import { actionButtonClass } from "@/components/portal/appointments/shared"
import { PageContainer, PageHeader } from "@/components/portal/ui"
import { ROUTES } from "@/lib/constants"
import { cn } from "@/lib/utils"

function AdviceCard({ id, title, children, tone }: { id: string; title: string; children: React.ReactNode; tone: "blue" | "grey" }) {
  return (
    <section
      aria-labelledby={id}
      className={cn("rounded-2xl border p-4 sm:p-5", tone === "blue" ? "border-[#DCE8FB] bg-[#F0F6FF]" : "border-slate-200 bg-slate-50")}
    >
      <h2 id={id} className="text-base sm:text-lg font-bold text-slate-900">
        {title}
      </h2>
      <p className="mt-1.5 text-sm sm:text-[15px] text-slate-500 leading-relaxed">{children}</p>
    </section>
  )
}

/** Reached from the Sexual Health Check when someone has symptoms or a recent exposure */
export function SexualHealthAdvice() {
  return (
    <PageContainer narrow className="space-y-4">
      <PageHeader title="Get advice before testing" description="Routine testing may not be the right next step." />

      <div className="space-y-4 pt-2">
        <AdviceCard id="advice-urgent" title="Urgent symptoms" tone="blue">
          For a medical emergency, call 999. For urgent advice that is not an emergency, use NHS 111 or a local urgent service.
        </AdviceCard>

        <AdviceCard id="advice-exposure" title="Recent sexual exposure or symptoms" tone="grey">
          Contact a sexual health clinic promptly for assessment. Preventive treatment can be time-sensitive; do not wait for a
          routine test appointment.
        </AdviceCard>

        <Link href={ROUTES.PORTAL.URGENT_HELP} className={actionButtonClass("primary", "justify-center")}>
          Urgent help options
        </Link>
        <Link href={ROUTES.PORTAL.BOOK} className={actionButtonClass("outline", "justify-center border-[#C9DCF8]")}>
          Request a GP appointment
        </Link>
      </div>
    </PageContainer>
  )
}
